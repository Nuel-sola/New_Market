const rateLimit = require('express-rate-limit');

// Applies to /api/auth/* only. 10 attempts per 15 minutes per IP is generous
// enough for a real user who mistypes a password a few times, but blocks
// automated brute-force attempts. Tune this later once you see real traffic.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many attempts. Please wait a few minutes and try again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { authLimiter };
