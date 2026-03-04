const { verify } = require('../utils/jwt');

/**
 * Middleware: verify JWT and attach decoded payload to req.user.
 * Accepts optional `requiredStep` to enforce multi-step auth flow.
 *
 * Steps:
 *  step1  -> OTP verified (can access face scan)
 *  step2  -> Face verified (can access fingerprint)
 *  full   -> All three factors done (can vote)
 */
const authenticate = (requiredStep = null) => (req, res, next) => {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer '))
        return res.status(401).json({ success: false, message: 'Missing authorization header' });

    const token = authHeader.split(' ')[1];
    try {
        const decoded = verify(token);

        if (requiredStep && decoded.step !== requiredStep)
            return res.status(403).json({
                success: false,
                message: `Access denied. Required auth step: "${requiredStep}", current: "${decoded.step}"`,
            });

        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }
};

/**
 * Middleware: verify admin JWT.
 */
const authenticateAdmin = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer '))
        return res.status(401).json({ success: false, message: 'Missing authorization header' });

    const token = authHeader.split(' ')[1];
    try {
        const decoded = verify(token);
        if (!decoded.adminId)
            return res.status(403).json({ success: false, message: 'Admin access required' });
        req.admin = decoded;
        next();
    } catch {
        return res.status(401).json({ success: false, message: 'Invalid or expired admin token' });
    }
};

module.exports = { authenticate, authenticateAdmin };
