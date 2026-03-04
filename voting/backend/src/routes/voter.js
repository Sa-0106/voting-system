const express = require('express');
const multer = require('multer');
const { body } = require('express-validator');
const router = express.Router();
const voter = require('../controllers/voterController');
const { authenticate, authenticateAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// GET /api/voter/profile  (full token)
router.get('/profile', authenticate('full'), voter.getProfile);

// GET /api/voter/eligibility/:electionId  (full token)
router.get('/eligibility/:electionId', authenticate('full'), voter.checkEligibility);

// POST /api/voter/enroll-fingerprint  (step1 token – done right after OTP, before face)
router.post('/enroll-fingerprint',
    authenticate('step1'),
    [body('credentialId').notEmpty(), body('publicKey').notEmpty()],
    validate,
    voter.enrollFingerprint
);

// ── Admin-only routes ──────────────────────────────────────────────

// GET /api/voter (list all voters)
router.get('/', authenticateAdmin, voter.listVoters);

// POST /api/voter/register
router.post('/register',
    authenticateAdmin,
    [
        body('full_name').notEmpty(),
        body('phone').isMobilePhone('en-IN'),
        body('voter_id').notEmpty(),
    ],
    validate,
    voter.register
);

// POST /api/voter/:voterId/enroll-face
router.post('/:voterId/enroll-face',
    authenticateAdmin,
    upload.single('photo'),
    voter.enrollFace
);

module.exports = router;
