const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const election = require('../controllers/electionController');
const { authenticate, authenticateAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

// Public / voter routes
router.get('/', authenticate('full'), election.list);
router.get('/:id', authenticate('full'), election.getOne);

// Admin routes
router.post('/',
    authenticateAdmin,
    [
        body('title').notEmpty(),
        body('start_time').isISO8601(),
        body('end_time').isISO8601(),
    ],
    validate,
    election.create
);

router.put('/:id', authenticateAdmin, election.update);
router.delete('/:id', authenticateAdmin, election.remove);

// Candidates (admin)
router.post('/:id/candidate',
    authenticateAdmin,
    [body('full_name').notEmpty()],
    validate,
    election.addCandidate
);

router.delete('/candidate/:id', authenticateAdmin, election.removeCandidate);

module.exports = router;
