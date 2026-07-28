const express = require('express');
const multer = require('multer');
const path = require('path');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Local disk storage for now. When you're ready to move to DigitalOcean Spaces,
// this is the ONLY file that changes -- swap this storage engine for an
// S3-compatible upload (Spaces is S3-compatible) and everything else
// (the media table, the routes below) stays exactly the same.
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'uploads')),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage, limits: { fileSize: 25 * 1024 * 1024 } }); // 25MB cap

// POST /api/businesses/:id/media -- business owner uploads a photo or video
router.post('/:id/media', requireAuth, requireRole('business'), upload.single('file'), async (req, res) => {
  try {
    const owned = await pool.query('SELECT id FROM businesses WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    if (owned.rows.length === 0) return res.status(403).json({ error: 'Not your business profile' });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const type = req.file.mimetype.startsWith('video') ? 'video' : 'image';
    const url = `/uploads/${req.file.filename}`; // served statically -- see index.js

    const result = await pool.query(
      'INSERT INTO media (business_id, url, type) VALUES ($1, $2, $3) RETURNING *',
      [req.params.id, url, type]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/businesses/:id/media/:mediaId
router.delete('/:id/media/:mediaId', requireAuth, requireRole('business'), async (req, res) => {
  try {
    const owned = await pool.query('SELECT id FROM businesses WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    if (owned.rows.length === 0) return res.status(403).json({ error: 'Not your business profile' });

    await pool.query('DELETE FROM media WHERE id = $1 AND business_id = $2', [req.params.mediaId, req.params.id]);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/businesses/:id/media/:mediaId -- update sort_order (for reordering)
router.patch('/:id/media/:mediaId', requireAuth, requireRole('business'), async (req, res) => {
  const { sort_order } = req.body;
  try {
    const owned = await pool.query('SELECT id FROM businesses WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    if (owned.rows.length === 0) return res.status(403).json({ error: 'Not your business profile' });

    const result = await pool.query(
      'UPDATE media SET sort_order = $1 WHERE id = $2 AND business_id = $3 RETURNING *',
      [sort_order, req.params.mediaId, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Media not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
