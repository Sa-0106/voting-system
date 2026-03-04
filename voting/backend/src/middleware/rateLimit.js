const rateLimit = require('express-rate-limit');

const otpLimiter = rateLimit({
    windowMs: parseInt(process.env.OTP_RATE_LIMIT_WINDOW_MS || '900000'), // 15 min
    max: parseInt(process.env.OTP_RATE_LIMIT_MAX || '5'),
    message: { success: false, message: 'Too many OTP requests. Please wait 15 minutes.' },
    standardHeaders: true,
    legacyHeaders: false,
});

const voteLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 5,
    message: { success: false, message: 'Too many vote requests. Slow down.' },
});

const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 100,
    message: { success: false, message: 'API rate limit exceeded.' },
});

module.exports = { otpLimiter, voteLimiter, apiLimiter };
