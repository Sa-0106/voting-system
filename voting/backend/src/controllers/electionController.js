const pool = require('../config/db');

// ── GET /api/election  ─────────────────────────────────────────────
exports.list = async (req, res) => {
    try {
        const { status } = req.query;
        const where = status ? 'WHERE e.status = ?' : '';
        const params = status ? [status] : [];
        const [elections] = await pool.query(
            `SELECT e.*, a.username AS created_by_username,
              (SELECT COUNT(*) FROM votes v WHERE v.election_id = e.id) AS total_votes
       FROM elections e
       LEFT JOIN admins a ON a.id = e.created_by
       ${where}
       ORDER BY e.start_time DESC`,
            params
        );
        return res.json({ success: true, elections });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};

// ── GET /api/election/:id ──────────────────────────────────────────
exports.getOne = async (req, res) => {
    try {
        const [[election]] = await pool.query('SELECT * FROM elections WHERE id = ?', [req.params.id]);
        if (!election) return res.status(404).json({ success: false, message: 'Election not found' });
        const [candidates] = await pool.query('SELECT * FROM candidates WHERE election_id = ?', [req.params.id]);
        return res.json({ success: true, election: { ...election, candidates } });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};

// ── POST /api/admin/election  (admin) ─────────────────────────────
exports.create = async (req, res) => {
    const { title, description, start_time, end_time } = req.body;
    const adminId = req.admin.adminId;
    try {
        const [result] = await pool.query(
            'INSERT INTO elections (title, description, start_time, end_time, created_by) VALUES (?, ?, ?, ?, ?)',
            [title, description, start_time, end_time, adminId]
        );
        return res.status(201).json({ success: true, electionId: result.insertId });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};

// ── PUT /api/admin/election/:id  (admin) ───────────────────────────
exports.update = async (req, res) => {
    const { title, description, start_time, end_time, status } = req.body;
    try {
        await pool.query(
            'UPDATE elections SET title=?, description=?, start_time=?, end_time=?, status=? WHERE id=?',
            [title, description, start_time, end_time, status, req.params.id]
        );
        return res.json({ success: true, message: 'Election updated' });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};

// ── DELETE /api/admin/election/:id  (admin) ────────────────────────
exports.remove = async (req, res) => {
    try {
        await pool.query('DELETE FROM elections WHERE id = ?', [req.params.id]);
        return res.json({ success: true, message: 'Election deleted' });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};

// ── POST /api/admin/election/:id/candidate  (admin) ────────────────
exports.addCandidate = async (req, res) => {
    const { full_name, party, symbol, photo_url, bio } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO candidates (election_id, full_name, party, symbol, photo_url, bio) VALUES (?, ?, ?, ?, ?, ?)',
            [req.params.id, full_name, party, symbol, photo_url, bio]
        );
        return res.status(201).json({ success: true, candidateId: result.insertId });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};

// ── DELETE /api/admin/candidate/:id  (admin) ───────────────────────
exports.removeCandidate = async (req, res) => {
    try {
        await pool.query('DELETE FROM candidates WHERE id = ?', [req.params.id]);
        return res.json({ success: true, message: 'Candidate removed' });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};
