const express = require('express');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// POST /api/support -- PUBLIC, no login required. A visitor with a problem
// shouldn't need an account first. Stored in the same reports table with
// target_type = 'support' so admins see it alongside business/review flags.
router.post('/support', async (req, res) => {
  const { name, email, message } = req.body;
  if (!email || !message) {
    return res.status(400).json({ error: 'email and message are required' });
  }
  try {
    const result = await pool.query(
      `INSERT INTO reports (reporter_id, reporter_email, target_type, target_id, reason)
       VALUES (NULL, $1, 'support', 0, $2) RETURNING *`,
      [email, `From: ${name || 'unknown'} <${email}>\n\n${message}`]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/reports -- logged-in user flags a business or review
router.post('/reports', requireAuth, async (req, res) => {
  const { target_type, target_id, reason } = req.body;
  if (!['business', 'review'].includes(target_type) || !target_id || !reason) {
    return res.status(400).json({ error: 'target_type (business|review), target_id, and reason are required' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO reports (reporter_id, target_type, target_id, reason) VALUES ($1,$2,$3,$4) RETURNING *',
      [req.user.id, target_type, target_id, reason]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reports -- admin views all reports (business/review flags + support messages)
router.get('/reports', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, COALESCE(u.email, r.reporter_email, 'anonymous') AS reporter_email
       FROM reports r
       LEFT JOIN users u ON u.id = r.reporter_id
       ORDER BY (r.status = 'open') DESC, r.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/reports/:id -- admin resolves or dismisses a report
router.patch('/reports/:id', requireAuth, requireRole('admin'), async (req, res) => {
  const { status } = req.body; // 'resolved' | 'dismissed'
  if (!['resolved', 'dismissed'].includes(status)) {
    return res.status(400).json({ error: "status must be 'resolved' or 'dismissed'" });
  }
  try {
    const result = await pool.query('UPDATE reports SET status = $1 WHERE id = $2 RETURNING *', [status, req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Report not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
