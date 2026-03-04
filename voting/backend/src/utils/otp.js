const crypto = require('crypto');
const axios = require('axios');

/**
 * Generate a 6-digit numeric OTP and its SHA-256 hash.
 */
const generateOTP = () => {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const hash = crypto.createHash('sha256').update(otp).digest('hex');
    return { otp, hash };
};

/**
 * Hash a raw OTP for comparison.
 */
const hashOTP = (otp) =>
    crypto.createHash('sha256').update(otp).digest('hex');

/**
 * Send OTP via Fast2SMS (DLT route for India).
 */
const sendViaFast2SMS = async (phone, otp) => {
    const res = await axios.get('https://www.fast2sms.com/dev/bulkV2', {
        params: {
            authorization: process.env.FAST2SMS_API_KEY,
            route: 'otp',
            variables_values: otp,
            flash: 0,
            numbers: phone,
        },
        headers: { 'cache-control': 'no-cache' },
    });
    if (!res.data.return) throw new Error('Fast2SMS rejected the request: ' + res.data.message);
    return res.data;
};

/**
 * Send OTP via Twilio Programmable SMS.
 */
const sendViaTwilio = async (phone, otp) => {
    const { Twilio } = require('twilio');
    const client = new Twilio(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
    );
    return client.messages.create({
        body: `Your Voting System OTP is: ${otp}. Valid for ${process.env.OTP_EXPIRY_MINUTES || 10} minutes. Do not share.`,
        from: process.env.TWILIO_PHONE,
        to: `+91${phone}`,
    });
};

/**
 * Dispatches OTP via the configured provider.
 * Falls back to console log in development if no API key is set.
 */
const sendOTP = async (phone, otp) => {
    const provider = (process.env.OTP_PROVIDER || 'fast2sms').toLowerCase();

    if (process.env.NODE_ENV === 'development' && !process.env.FAST2SMS_API_KEY && !process.env.TWILIO_AUTH_TOKEN) {
        console.log(`📱  [DEV] OTP for ${phone}: ${otp}`);
        return { dev: true };
    }

    if (provider === 'twilio') return sendViaTwilio(phone, otp);
    return sendViaFast2SMS(phone, otp);
};

module.exports = { generateOTP, hashOTP, sendOTP };
