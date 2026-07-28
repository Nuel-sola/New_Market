const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const pool = require('../db');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/signup
// body: { email, password, role: 'consumer' | 'business' }
router.post('/signup', async (req, res) => {
  const { email, password, role } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  const safeRole = role === 'business' ? 'business' : 'consumer';

  try {
    const existing = await pool.query('SELECT id, is_verified FROM users WHERE email = $1', [email]);

    if (existing.rows.length > 0) {
      if (existing.rows[0].is_verified) {
        return res.status(409).json({ error: 'An account with this email already exists. Try logging in instead.' });
      }
      // Account exists but was never verified -- regenerate and resend the
      // token rather than blocking. This is the fix for "I lost the link
      // and now I'm stuck" -- previously this returned a 409 with no way out.
      const new_token = crypto.randomBytes(24).toString('hex');
      await pool.query('UPDATE users SET verification_token = $1 WHERE id = $2', [new_token, existing.rows[0].id]);

      console.log(`[verification email placeholder] Resending link for ${email}:`);
      console.log(`http://localhost:5173/verify/${new_token}`);

      return res.status(200).json({ needsVerification: true, resent: true });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const verification_token = crypto.randomBytes(24).toString('hex');

    const result = await pool.query(
      `INSERT INTO users (email, password_hash, role, is_verified, verification_token)
       VALUES ($1, $2, $3, false, $4) RETURNING id, email, role, is_verified`,
      [email, password_hash, safeRole, verification_token]
    );
    const user = result.rows[0];

    // No real email service wired up yet -- this is a placeholder so the flow
    // is visible and testable. Swap this console.log for a real email send
    // (e.g. via SendGrid/Postmark) when you're ready.
    console.log(`[verification email placeholder] Send this link to ${email}:`);
    console.log(`http://localhost:5173/verify/${verification_token}`);

    // Deliberately NOT issuing a JWT here. If we did, an unverified account
    // could use that token on every other route right away, bypassing the
    // verification gate entirely -- the gate only matters if it's the only
    // way to get a working token.
    res.status(201).json({ user, needsVerification: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/verify/:token
router.get('/verify/:token', async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE users SET is_verified = true, verification_token = NULL WHERE verification_token = $1 RETURNING id, email',
      [req.params.token]
    );
    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or already-used verification link' });
    }
    res.json({ verified: true, email: result.rows[0].email });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = result.rows[0];
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    if (!user.is_verified) {
      // Password matched, so we know this is really them -- resend a fresh
      // link automatically rather than making them go back to the signup form.
      const new_token = crypto.randomBytes(24).toString('hex');
      await pool.query('UPDATE users SET verification_token = $1 WHERE id = $2', [new_token, user.id]);
      console.log(`[verification email placeholder] Resending link for ${email}:`);
      console.log(`http://localhost:5173/verify/${new_token}`);
      return res.status(403).json({ error: 'Your email isn\'t verified yet. We just sent a fresh link -- check the server terminal (dev mode) or your inbox.' });
    }
    const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
