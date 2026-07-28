const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/requests?category_id=&area=&page=&limit= -- businesses browse open requests
router.get('/', requireAuth, async (req, res) => {
  const { category_id, area, page = 1, limit = 10 } = req.query;
  const conditions = ["r.status = 'open'"];
  const values = [];

  if (category_id) {
    values.push(category_id);
    conditions.push(`r.category_id = $${values.length}`);
  }
  if (area) {
    values.push(`%${area}%`);
    conditions.push(`r.area ILIKE $${values.length}`);
  }

  const offset = (Math.max(1, Number(page)) - 1) * Number(limit);

  try {
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM requests r WHERE ${conditions.join(' AND ')}`,
      values
    );
    const total = Number(countResult.rows[0].count);

    values.push(limit, offset);
    const result = await pool.query(
      `SELECT r.*, c.name AS category_name FROM requests r
       JOIN categories c ON c.id = r.category_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY r.created_at DESC
       LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    res.json({ data: result.rows, total, page: Number(page), limit: Number(limit), hasMore: offset + result.rows.length < total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/requests/mine -- consumer's own posted requests
router.get('/mine', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, c.name AS category_name FROM requests r
       JOIN categories c ON c.id = r.category_id
       WHERE r.consumer_id = $1 ORDER BY r.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/requests/:id -- a single request with its offers
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const reqResult = await pool.query('SELECT * FROM requests WHERE id = $1', [req.params.id]);
    if (reqResult.rows.length === 0) return res.status(404).json({ error: 'Request not found' });

    const offers = await pool.query(
      `SELECT o.*, b.name AS business_name, b.avg_rating FROM offers o
       JOIN businesses b ON b.id = o.business_id
       WHERE o.request_id = $1 ORDER BY o.created_at ASC`,
      [req.params.id]
    );
    res.json({ ...reqResult.rows[0], offers: offers.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function validateBudget(budget_min, budget_max) {
  if (budget_min && budget_max && Number(budget_min) > Number(budget_max)) {
    return 'Minimum budget cannot be greater than maximum budget';
  }
  return null;
}

// POST /api/requests -- consumer posts a need
router.post('/', requireAuth, async (req, res) => {
  const { category_id, description, budget_min, budget_max, event_date, area } = req.body;
  if (!category_id || !description) {
    return res.status(400).json({ error: 'category_id and description are required' });
  }
  const budgetError = validateBudget(budget_min, budget_max);
  if (budgetError) return res.status(400).json({ error: budgetError });

  try {
    const result = await pool.query(
      `INSERT INTO requests (consumer_id, category_id, description, budget_min, budget_max, event_date, area)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [req.user.id, category_id, description, budget_min || null, budget_max || null, event_date || null, area]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/requests/:id -- consumer edits their own request, only while still open
router.patch('/:id', requireAuth, async (req, res) => {
  const { description, budget_min, budget_max, event_date, area } = req.body;
  const budgetError = validateBudget(budget_min, budget_max);
  if (budgetError) return res.status(400).json({ error: budgetError });

  try {
    const owned = await pool.query('SELECT * FROM requests WHERE id = $1 AND consumer_id = $2', [req.params.id, req.user.id]);
    if (owned.rows.length === 0) return res.status(403).json({ error: 'Not your request' });
    if (owned.rows[0].status !== 'open') {
      return res.status(400).json({ error: 'This request is already closed and can no longer be edited' });
    }

    const result = await pool.query(
      `UPDATE requests SET
        description = COALESCE($1, description), budget_min = COALESCE($2, budget_min),
        budget_max = COALESCE($3, budget_max), event_date = COALESCE($4, event_date),
        area = COALESCE($5, area)
       WHERE id = $6 RETURNING *`,
      [description, budget_min, budget_max, event_date, area, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/requests/:id -- consumer deletes their own request, only while open
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const owned = await pool.query('SELECT status FROM requests WHERE id = $1 AND consumer_id = $2', [req.params.id, req.user.id]);
    if (owned.rows.length === 0) return res.status(403).json({ error: 'Not your request' });
    if (owned.rows[0].status !== 'open') {
      return res.status(400).json({ error: 'Closed requests cannot be deleted (they are part of your review/offer history)' });
    }
    await pool.query('DELETE FROM requests WHERE id = $1', [req.params.id]);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/requests/:id/close -- consumer marks it closed (after picking a winner)
router.patch('/:id/close', requireAuth, async (req, res) => {
  const { accepted_offer_id } = req.body;
  try {
    const owned = await pool.query('SELECT id FROM requests WHERE id = $1 AND consumer_id = $2', [req.params.id, req.user.id]);
    if (owned.rows.length === 0) return res.status(403).json({ error: 'Not your request' });

    const result = await pool.query(
      "UPDATE requests SET status = 'closed', accepted_offer_id = $1 WHERE id = $2 RETURNING *",
      [accepted_offer_id || null, req.params.id]
    );
    if (accepted_offer_id) {
      await pool.query("UPDATE offers SET status = 'accepted' WHERE id = $1", [accepted_offer_id]);
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
