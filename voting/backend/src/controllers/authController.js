const pool = require('../config/db');
const { generateOTP, hashOTP, sendOTP } = require('../utils/otp');
const { sign } = require('../utils/jwt');
const axios = require('axios');

const OTP_EXPIRY = parseInt(process.env.OTP_EXPIRY_MINUTES || '10');

// ── POST /api/auth/send-otp ─────────────────────────────────────────
exports.sendOTP = async (req, res) => {
    const { phone } = req.body;
    try {
        // Verify voter exists
        const [[voter]] = await pool.query('SELECT id FROM voters WHERE phone = ? AND is_active = 1', [phone]);
        if (!voter) return res.status(404).json({ success: false, message: 'Phone number not registered' });

        const { otp, hash } = generateOTP();
        const expiresAt = new Date(Date.now() + OTP_EXPIRY * 60000);

        await pool.query(
            'INSERT INTO otp_logs (phone, otp_hash, purpose, expires_at, ip_address) VALUES (?, ?, "login", ?, ?)',
            [phone, hash, expiresAt, req.ip]
        );

        await sendOTP(phone, otp);
        return res.json({ success: true, message: `OTP sent to ${phone}` });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: 'Failed to send OTP', error: err.message });
    }
};

// ── POST /api/auth/verify-otp ───────────────────────────────────────
exports.verifyOTP = async (req, res) => {
    const { phone, otp } = req.body;
    try {
        const otpHash = hashOTP(otp);
        const now = new Date();

        const [[log]] = await pool.query(
            `SELECT * FROM otp_logs
       WHERE phone = ? AND otp_hash = ? AND is_used = 0 AND expires_at > ?
       ORDER BY created_at DESC LIMIT 1`,
            [phone, otpHash, now]
        );
        if (!log) return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });

        // Check max attempts
        if (log.attempts >= 3) {
            await pool.query('UPDATE otp_logs SET is_used = 1 WHERE id = ?', [log.id]);
            return res.status(429).json({ success: false, message: 'Too many failed attempts. Request a new OTP.' });
        }

        await pool.query('UPDATE otp_logs SET is_used = 1 WHERE id = ?', [log.id]);

        const [[voter]] = await pool.query('SELECT id, full_name, is_face_enrolled, is_fingerprint_enrolled FROM voters WHERE phone = ?', [phone]);

        // Issue a step-1 token (OTP verified, pending face + fingerprint)
        const token = sign({ voterId: voter.id, name: voter.full_name, phone, step: 'step1' }, '15m');
        return res.json({
            success: true,
            message: 'OTP verified',
            token,
            nextStep: 'face',
            voter: { id: voter.id, name: voter.full_name, isFaceEnrolled: !!voter.is_face_enrolled },
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: 'OTP verification failed', error: err.message });
    }
};

// ── POST /api/auth/verify-face ──────────────────────────────────────
// Accepts multipart/form-data with field "photo" (image file)
exports.verifyFace = async (req, res) => {
    const { voterId } = req.user; // from step1 JWT
    try {
        if (!req.file) return res.status(400).json({ success: false, message: 'Photo file is required' });

        // Forward the image to the Python face-recognition service
        const FormData = require('form-data');
        const form = new FormData();
        form.append('voter_id', voterId.toString());
        form.append('photo', req.file.buffer, { filename: req.file.originalname, contentType: req.file.mimetype });

        const faceRes = await axios.post(`${process.env.FACE_SERVICE_URL}/verify`, form, {
            headers: form.getHeaders(),
            timeout: 15000,
        });

        if (!faceRes.data.match)
            return res.status(401).json({ success: false, message: 'Face not recognized', confidence: faceRes.data.confidence });

        // Issue step-2 token
        const token = sign({ voterId, step: 'step2' }, '15m');
        return res.json({ success: true, message: 'Face verified', token, confidence: faceRes.data.confidence });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: 'Face verification failed', error: err.message });
    }
};

// ── POST /api/auth/webauthn/register-options ────────────────────────
exports.webAuthnRegisterOptions = async (req, res) => {
    res.json({
        success: true,
        message: 'WebAuthn registration options. Implement with @simplewebauthn/server for production.',
        challenge: require('crypto').randomBytes(32).toString('base64url'),
        rp: { name: process.env.RP_NAME, id: process.env.RP_ID },
        user: { id: req.user.voterId.toString(), name: req.body.phone, displayName: req.user.name },
        pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }],
        timeout: 60000,
        attestation: 'none',
    });
};

// ── POST /api/auth/webauthn/verify-fingerprint ──────────────────────
// After a REAL WebAuthn assertion this would cryptographically verify
// the signature. Here we validate the credential ID against the stored one.
exports.verifyFingerprint = async (req, res) => {
    const { voterId } = req.user; // step2 JWT
    const { credentialId } = req.body;
    try {
        if (!credentialId)
            return res.status(400).json({ success: false, message: 'credentialId is required' });

        const [[voter]] = await pool.query(
            'SELECT fingerprint_credential_id FROM voters WHERE id = ?', [voterId]
        );
        if (!voter) return res.status(404).json({ success: false, message: 'Voter not found' });

        if (voter.fingerprint_credential_id !== credentialId)
            return res.status(401).json({ success: false, message: 'Fingerprint credential does not match' });

        // Issue full-access token
        const fullToken = sign({ voterId, step: 'full' }, process.env.JWT_EXPIRES_IN || '1d');
        return res.json({ success: true, message: 'Fingerprint verified. Full access granted.', token: fullToken });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: 'Fingerprint verification failed' });
    }
};

// ── POST /api/auth/admin/login ──────────────────────────────────────
exports.adminLogin = async (req, res) => {
    const { username, password } = req.body;
    const bcrypt = require('bcryptjs');
    try {
        const [[admin]] = await pool.query('SELECT * FROM admins WHERE username = ?', [username]);
        if (!admin) return res.status(404).json({ success: false, message: 'Admin not found' });

        const match = await bcrypt.compare(password, admin.password_hash);
        if (!match) return res.status(401).json({ success: false, message: 'Invalid credentials' });

        const token = sign({ adminId: admin.id, username: admin.username, role: admin.role }, '8h');
        return res.json({ success: true, message: 'Admin login successful', token, role: admin.role });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Login failed' });
    }
};
