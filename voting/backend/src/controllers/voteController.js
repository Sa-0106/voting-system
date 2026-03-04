const pool = require('../config/db');

// ── POST /api/vote/cast ────────────────────────────────────────────
exports.castVote = async (req, res) => {
    const { voterId } = req.user;  // requires "full" step JWT
    const { electionId, candidateId } = req.body;
    try {
        // 1. Validate election is active
        const [[election]] = await pool.query(
            'SELECT id, status, start_time, end_time FROM elections WHERE id = ?', [electionId]
        );
        if (!election) return res.status(404).json({ success: false, message: 'Election not found' });
        if (election.status !== 'active')
            return res.status(403).json({ success: false, message: 'Election is not currently active' });

        const now = new Date();
        if (now < new Date(election.start_time) || now > new Date(election.end_time))
            return res.status(403).json({ success: false, message: 'Voting is outside the allowed time window' });

        // 2. Validate candidate belongs to this election
        const [[candidate]] = await pool.query(
            'SELECT id FROM candidates WHERE id = ? AND election_id = ?', [candidateId, electionId]
        );
        if (!candidate)
            return res.status(404).json({ success: false, message: 'Candidate not found in this election' });

        // 3. Insert vote – DB UNIQUE constraint prevents duplicates
        await pool.query(
            'INSERT INTO votes (voter_id, election_id, candidate_id, ip_address) VALUES (?, ?, ?, ?)',
            [voterId, electionId, candidateId, req.ip]
        );

        // 4. Audit log
        await pool.query(
            `INSERT INTO audit_logs (actor_type, actor_id, action, details, ip_address)
       VALUES ('voter', ?, 'VOTE_CAST', ?, ?)`,
            [voterId, JSON.stringify({ electionId, candidateId }), req.ip]
        );

        return res.status(201).json({ success: true, message: 'Vote cast successfully!' });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY')
            return res.status(409).json({ success: false, message: 'You have already voted in this election' });
        console.error(err);
        return res.status(500).json({ success: false, message: 'Failed to cast vote', error: err.message });
    }
};

// ── GET /api/vote/results/:electionId ─────────────────────────────
exports.getResults = async (req, res) => {
    const { electionId } = req.params;
    try {
        const [[election]] = await pool.query('SELECT id, title, status FROM elections WHERE id = ?', [electionId]);
        if (!election) return res.status(404).json({ success: false, message: 'Election not found' });

        const [results] = await pool.query(
            `SELECT c.id, c.full_name, c.party, c.symbol, c.photo_url,
              COUNT(v.id) AS vote_count
       FROM candidates c
       LEFT JOIN votes v ON v.candidate_id = c.id AND v.election_id = ?
       WHERE c.election_id = ?
       GROUP BY c.id
       ORDER BY vote_count DESC`,
            [electionId, electionId]
        );

        const totalVotes = results.reduce((s, r) => s + Number(r.vote_count), 0);
        const withPercentage = results.map(r => ({
            ...r,
            vote_count: Number(r.vote_count),
            percentage: totalVotes ? ((Number(r.vote_count) / totalVotes) * 100).toFixed(2) : '0.00',
        }));

        return res.json({ success: true, election, totalVotes, results: withPercentage });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Failed to fetch results' });
    }
};

// ── GET /api/vote/my-history ───────────────────────────────────────
exports.myHistory = async (req, res) => {
    const { voterId } = req.user;
    try {
        const [history] = await pool.query(
            `SELECT v.id, v.voted_at, e.title AS election_title, c.full_name AS candidate_name, c.party
       FROM votes v
       JOIN elections e ON e.id = v.election_id
       JOIN candidates c ON c.id = v.candidate_id
       WHERE v.voter_id = ?
       ORDER BY v.voted_at DESC`,
            [voterId]
        );
        return res.json({ success: true, history });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Failed to fetch history' });
    }
};
