const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const vote = require('../controllers/voteController');
const { authenticate } = require('../middleware/auth');
const { voteLimiter } = require('../middleware/rateLimit');
const { validate } = require('../middleware/validate');

// POST /api/vote/cast  (requires full auth)
router.post('/cast',
    authenticate('full'),
    voteLimiter,
    [
        body('electionId').isInt({ gt: 0 }),
        body('candidateId').isInt({ gt: 0 }),
    ],
    validate,
    vote.castVote
);

// GET /api/vote/results/:electionId  (full auth to see results)
router.get('/results/:electionId', authenticate('full'), vote.getResults);

// GET /api/vote/my-history
router.get('/my-history', authenticate('full'), vote.myHistory);

module.exports = router;
