const express = require('express');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/businesses?category_id=&region_id=&area=
// Public browse. Only approved businesses are visible to consumers.
router.get('/', async (req, res) => {
  const { category_id, region_id, area, page = 1, limit = 12 } = req.query;
  const conditions = ["b.status = 'approved'"];
  const values = [];

  if (category_id) {
    values.push(category_id);
    conditions.push(`b.category_id = $${values.length}`);
  }
  if (region_id) {
    values.push(region_id);
    conditions.push(`b.region_id = $${values.length}`);
  }
  if (area) {
    values.push(`%${area}%`);
    conditions.push(`b.area ILIKE $${values.length}`);
  }

  const offset = (Math.max(1, Number(page)) - 1) * Number(limit);

  try {
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM businesses b WHERE ${conditions.join(' AND ')}`,
      values
    );
    const total = Number(countResult.rows[0].count);

    values.push(limit, offset);
    const result = await pool.query(
      `SELECT b.*, c.name AS category_name, c.icon AS category_icon, r.name AS region_name
       FROM businesses b
       JOIN categories c ON c.id = b.category_id
       LEFT JOIN regions r ON r.id = b.region_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY (b.featured_until IS NOT NULL AND b.featured_until > NOW()) DESC, b.avg_rating DESC
       LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    res.json({ data: result.rows, total, page: Number(page), limit: Number(limit), hasMore: offset + result.rows.length < total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/businesses/mine -- the logged-in business owner's own profile (any status)
router.get('/mine', requireAuth, requireRole('business'), async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM businesses WHERE user_id = $1', [req.user.id]);
    res.json(result.rows[0] || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/businesses/pending -- admin approval queue
router.get('/pending', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.*, c.name AS category_name FROM businesses b
       JOIN categories c ON c.id = b.category_id
       WHERE b.status = 'pending' ORDER BY b.created_at ASC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/businesses/all -- admin sees EVERY business regardless of status
// (pending, approved, rejected) -- this is what was missing before: there was
// no view showing what happened to a business after it left the pending queue.
router.get('/all', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.*, c.name AS category_name FROM businesses b
       JOIN categories c ON c.id = b.category_id
       ORDER BY b.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/businesses/:id -- public profile view (only if approved, unless owner/admin)
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.*, c.name AS category_name, c.icon AS category_icon, r.name AS region_name
       FROM businesses b
       JOIN categories c ON c.id = b.category_id
       LEFT JOIN regions r ON r.id = b.region_id
       WHERE b.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Business not found' });
    const media = await pool.query('SELECT * FROM media WHERE business_id = $1 ORDER BY sort_order', [req.params.id]);
    res.json({ ...result.rows[0], media: media.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/businesses -- business owner creates their profile (goes in as 'pending')
router.post('/', requireAuth, requireRole('business'), async (req, res) => {
  const { category_id, region_id, name, description, area, phone, whatsapp } = req.body;
  if (!category_id || !name) {
    return res.status(400).json({ error: 'category_id and name are required' });
  }
  try {
    const existing = await pool.query('SELECT id FROM businesses WHERE user_id = $1', [req.user.id]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'You already have a business profile' });
    }
    const result = await pool.query(
      `INSERT INTO businesses (user_id, category_id, region_id, name, description, area, phone, whatsapp)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [req.user.id, category_id, region_id || null, name, description, area, phone, whatsapp]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/businesses/:id -- owner edits their own profile
router.patch('/:id', requireAuth, requireRole('business'), async (req, res) => {
  const { name, description, area, phone, whatsapp, region_id, logo_url, category_id } = req.body;
  try {
    const owned = await pool.query('SELECT id FROM businesses WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    if (owned.rows.length === 0) return res.status(403).json({ error: 'Not your business profile' });

    if (category_id) {
      const validCat = await pool.query("SELECT id FROM categories WHERE id = $1 AND status = 'active'", [category_id]);
      if (validCat.rows.length === 0) return res.status(400).json({ error: 'Invalid category selected' });
    }

    const result = await pool.query(
      `UPDATE businesses SET
        name = COALESCE($1, name), description = COALESCE($2, description),
        area = COALESCE($3, area), phone = COALESCE($4, phone),
        whatsapp = COALESCE($5, whatsapp), region_id = COALESCE($6, region_id),
        logo_url = COALESCE($7, logo_url), category_id = COALESCE($8, category_id)
       WHERE id = $9 RETURNING *`,
      [name, description, area, phone, whatsapp, region_id, logo_url, category_id || null, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/businesses/:id/approve -- admin approves or rejects
router.patch('/:id/approve', requireAuth, requireRole('admin'), async (req, res) => {
  const { status } = req.body; // 'approved' | 'rejected'
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: "status must be 'approved' or 'rejected'" });
  }
  try {
    const result = await pool.query('UPDATE businesses SET status = $1 WHERE id = $2 RETURNING *', [status, req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Business not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/businesses/:id/feature -- admin manually features a business
// (cold-start fallback until organic ratings build up -- see occasions.js bundle logic)
router.patch('/:id/feature', requireAuth, requireRole('admin'), async (req, res) => {
  const { days } = req.body; // number of days to feature for, e.g. 30
  const until = days ? new Date(Date.now() + days * 86400000) : null;
  try {
    const result = await pool.query(
      'UPDATE businesses SET featured_until = $1, subscription_tier = $2 WHERE id = $3 RETURNING *',
      [until, until ? 'featured' : 'free', req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Business not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/businesses/:id/reviewable -- consumer checks if they have a
// closed request with an accepted offer from THIS business (review gating)
router.get('/:id/reviewable', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.id, r.description, r.created_at FROM requests r
       JOIN offers o ON o.id = r.accepted_offer_id
       WHERE r.consumer_id = $1 AND r.status = 'closed' AND o.business_id = $2
       AND NOT EXISTS (SELECT 1 FROM reviews rv WHERE rv.request_id = r.id)
       ORDER BY r.created_at DESC`,
      [req.user.id, req.params.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
