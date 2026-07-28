const express = require('express');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// POST /requests/:requestId/offers -- a business submits an offer
router.post('/requests/:requestId/offers', requireAuth, requireRole('business'), async (req, res) => {
  const { price, message } = req.body;
  if (!price) return res.status(400).json({ error: 'price is required' });

  try {
    const biz = await pool.query('SELECT id FROM businesses WHERE user_id = $1', [req.user.id]);
    if (biz.rows.length === 0) return res.status(400).json({ error: 'You need a business profile first' });

    const result = await pool.query(
      'INSERT INTO offers (request_id, business_id, price, message) VALUES ($1,$2,$3,$4) RETURNING *',
      [req.params.requestId, biz.rows[0].id, price, message]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /offers/:id -- decline an offer (accept happens via requests/:id/close)
router.patch('/offers/:id', requireAuth, async (req, res) => {
  const { status } = req.body; // 'declined'
  if (status !== 'declined') return res.status(400).json({ error: "Only 'declined' is allowed here" });
  try {
    const result = await pool.query('UPDATE offers SET status = $1 WHERE id = $2 RETURNING *', [status, req.params.id]);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
