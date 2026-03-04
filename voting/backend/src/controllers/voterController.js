const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const axios = require('axios');

// ── POST /api/voter/register  (admin only) ─────────────────────────
exports.register = async (req, res) => {
    const { full_name, phone, voter_id, aadhaar } = req.body;
    try {
        const crypto = require('crypto');
        const aadhaarHash = aadhaar
            ? crypto.createHash('sha256').update(aadhaar).digest('hex')
            : null;

        await pool.query(
            `INSERT INTO voters (full_name, phone, voter_id, aadhaar_hash)
       VALUES (?, ?, ?, ?)`,
            [full_name, phone, voter_id, aadhaarHash]
        );

        const [[newVoter]] = await pool.query('SELECT id, full_name, phone, voter_id FROM voters WHERE phone = ?', [phone]);
        return res.status(201).json({ success: true, message: 'Voter registered', voter: newVoter });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY')
            return res.status(409).json({ success: false, message: 'Phone or Voter ID already registered' });
        return res.status(500).json({ success: false, message: 'Registration failed', error: err.message });
    }
};

// ── POST /api/voter/enroll-face  (admin only) ──────────────────────
exports.enrollFace = async (req, res) => {
    const { voterId } = req.params;
    try {
        if (!req.file) return res.status(400).json({ success: false, message: 'Photo required' });

        const FormData = require('form-data');
        const form = new FormData();
        form.append('voter_id', voterId);
        form.append('photo', req.file.buffer, { filename: req.file.originalname, contentType: req.file.mimetype });

        const faceRes = await axios.post(`${process.env.FACE_SERVICE_URL}/enroll`, form, {
            headers: form.getHeaders(),
            timeout: 20000,
        });

        if (!faceRes.data.success)
            return res.status(400).json({ success: false, message: 'Face enrollment failed', detail: faceRes.data.message });

        await pool.query(
            'UPDATE voters SET face_encoding_path = ?, is_face_enrolled = 1 WHERE id = ?',
            [faceRes.data.encoding_path, voterId]
        );

        return res.json({ success: true, message: 'Face enrolled successfully' });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Face enrollment failed', error: err.message });
    }
};

// ── POST /api/voter/enroll-fingerprint  (voter, step1 token) ───────
exports.enrollFingerprint = async (req, res) => {
    const { voterId } = req.user;
    const { credentialId, publicKey } = req.body;
    try {
        if (!credentialId || !publicKey)
            return res.status(400).json({ success: false, message: 'credentialId and publicKey are required' });

        await pool.query(
            'UPDATE voters SET fingerprint_credential_id = ?, fingerprint_public_key = ?, is_fingerprint_enrolled = 1 WHERE id = ?',
            [credentialId, publicKey, voterId]
        );
        return res.json({ success: true, message: 'Fingerprint enrolled' });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Fingerprint enrollment failed' });
    }
};

// ── GET /api/voter/profile ─────────────────────────────────────────
exports.getProfile = async (req, res) => {
    const { voterId } = req.user;
    try {
        const [[voter]] = await pool.query(
            `SELECT id, full_name, phone, voter_id, is_face_enrolled, is_fingerprint_enrolled, is_active, created_at
       FROM voters WHERE id = ?`,
            [voterId]
        );
        if (!voter) return res.status(404).json({ success: false, message: 'Voter not found' });
        return res.json({ success: true, voter });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Failed to fetch profile' });
    }
};

// ── GET /api/voter/eligibility/:electionId ─────────────────────────
exports.checkEligibility = async (req, res) => {
    const { voterId } = req.user;
    const { electionId } = req.params;
    try {
        const [[alreadyVoted]] = await pool.query(
            'SELECT id FROM votes WHERE voter_id = ? AND election_id = ?',
            [voterId, electionId]
        );
        const [[election]] = await pool.query('SELECT id, status FROM elections WHERE id = ?', [electionId]);
        return res.json({
            success: true,
            eligible: !alreadyVoted && election?.status === 'active',
            alreadyVoted: !!alreadyVoted,
            electionStatus: election?.status,
        });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Eligibility check failed' });
    }
};

// ── GET /api/admin/voters  (admin) ─────────────────────────────────
exports.listVoters = async (req, res) => {
    try {
        const [voters] = await pool.query(
            `SELECT id, full_name, phone, voter_id, is_face_enrolled, is_fingerprint_enrolled, is_active, created_at
       FROM voters ORDER BY created_at DESC`
        );
        return res.json({ success: true, voters });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Failed to fetch voters' });
    }
};
