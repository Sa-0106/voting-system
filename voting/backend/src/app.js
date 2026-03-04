const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const { apiLimiter } = require('./middleware/rateLimit');
const authRoutes = require('./routes/auth');
const voterRoutes = require('./routes/voter');
const electionRoutes = require('./routes/election');
const voteRoutes = require('./routes/vote');

const app = express();

// ── Security headers ───────────────────────────────────────────────
app.use(helmet());

// ── CORS ───────────────────────────────────────────────────────────
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ── Body parsers ───────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Global rate limit ──────────────────────────────────────────────
app.use('/api', apiLimiter);

// ── Health check ───────────────────────────────────────────────────
app.get('/health', (req, res) =>
    res.json({ success: true, service: 'Voting System API', timestamp: new Date().toISOString() })
);

// ── Routes ─────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/voter', voterRoutes);
app.use('/api/election', electionRoutes);
app.use('/api/vote', voteRoutes);

// ── 404 ────────────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found` }));

// ── Global error handler ───────────────────────────────────────────
app.use((err, req, res, _next) => {
    console.error(err);
    res.status(err.status || 500).json({ success: false, message: err.message || 'Internal server error' });
});

module.exports = app;
