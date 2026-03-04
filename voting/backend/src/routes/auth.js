const express = require('express');
const multer = require('multer');
const { body } = require('express-validator');
const router = express.Router();
const auth = require('../controllers/authController');
const { authenticate, authenticateAdmin } = require('../middleware/auth');
const { otpLimiter } = require('../middleware/rateLimit');
const { validate } = require('../middleware/validate');

// In-memory storage for photo uploads (forwarded to Python service)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// POST /api/auth/send-otp
router.post('/send-otp',
    otpLimiter,
    [body('phone').isMobilePhone('en-IN').withMessage('Enter a valid 10-digit Indian mobile number')],
    validate,
    auth.sendOTP
);

// POST /api/auth/verify-otp
router.post('/verify-otp',
    [
        body('phone').isMobilePhone('en-IN'),
        body('otp').isLength({ min: 6, max: 6 }).isNumeric().withMessage('OTP must be 6 digits'),
    ],
    validate,
    auth.verifyOTP
);

// POST /api/auth/verify-face  (requires step1 token)
router.post('/verify-face',
    authenticate('step1'),
    upload.single('photo'),
    auth.verifyFace
);

// POST /api/auth/webauthn/register-options
router.post('/webauthn/register-options',
    authenticate('step1'),
    auth.webAuthnRegisterOptions
);

// POST /api/auth/webauthn/verify-fingerprint  (requires step2 token)
router.post('/webauthn/verify-fingerprint',
    authenticate('step2'),
    [body('credentialId').notEmpty().withMessage('credentialId is required')],
    validate,
    auth.verifyFingerprint
);

// POST /api/auth/admin/login
router.post('/admin/login',
    [
        body('username').notEmpty(),
        body('password').notEmpty(),
    ],
    validate,
    auth.adminLogin
);

module.exports = router;
