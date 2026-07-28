const express = require('express');
const pool = require('../db');

const router = express.Router();

// GET /api/regions -- public, used for filter chips and business profile setup
router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name, slug FROM regions ORDER BY id');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
