const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/businesses/:businessId/reviews
router.get('/business/:businessId', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, u.email AS reviewer_email FROM reviews r
       JOIN users u ON u.id = r.consumer_id
       WHERE r.business_id = $1 ORDER BY r.created_at DESC`,
      [req.params.businessId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/reviews -- consumer leaves a review, ONLY for a request they
// actually closed with an accepted offer from this business. This is the
// authenticity check: request_id is now required, not optional, and we
// verify it server-side rather than trusting whatever the frontend sends.
router.post('/', requireAuth, async (req, res) => {
  const { business_id, request_id, rating, comment } = req.body;
  if (!business_id || !request_id || !rating) {
    return res.status(400).json({ error: 'business_id, request_id, and rating are required' });
  }
  if (rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'rating must be between 1 and 5' });
  }

  try {
    const eligible = await pool.query(
      `SELECT r.id FROM requests r
       JOIN offers o ON o.id = r.accepted_offer_id
       WHERE r.id = $1 AND r.consumer_id = $2 AND r.status = 'closed' AND o.business_id = $3`,
      [request_id, req.user.id, business_id]
    );
    if (eligible.rows.length === 0) {
      return res.status(403).json({ error: 'You can only review a business after a request with them has been completed' });
    }

    const alreadyReviewed = await pool.query('SELECT id FROM reviews WHERE request_id = $1', [request_id]);
    if (alreadyReviewed.rows.length > 0) {
      return res.status(409).json({ error: 'You already reviewed this request' });
    }

    const result = await pool.query(
      'INSERT INTO reviews (business_id, consumer_id, request_id, rating, comment) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [business_id, req.user.id, request_id, rating, comment]
    );

    // Recalculate the business's average rating + count.
    // Done here (not as a DB trigger) to keep the logic visible and easy to
    // change later -- e.g. if you add review moderation, you'd filter this query.
    await pool.query(
      `UPDATE businesses SET
        avg_rating = (SELECT ROUND(AVG(rating), 2) FROM reviews WHERE business_id = $1),
        review_count = (SELECT COUNT(*) FROM reviews WHERE business_id = $1)
       WHERE id = $1`,
      [business_id]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
