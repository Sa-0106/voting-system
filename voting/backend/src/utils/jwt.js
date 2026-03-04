const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET || 'changeme';

/**
 * Sign a JWT token.
 * @param {object} payload  - Data to embed
 * @param {string} expiresIn - e.g. '10m', '1d'
 */
const sign = (payload, expiresIn = process.env.JWT_EXPIRES_IN || '1d') =>
    jwt.sign(payload, SECRET, { expiresIn });

/**
 * Verify a JWT token and return the decoded payload.
 * Throws JsonWebTokenError on failure.
 */
const verify = (token) => jwt.verify(token, SECRET);

module.exports = { sign, verify };
