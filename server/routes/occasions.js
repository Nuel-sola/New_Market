const express = require('express');
const pool = require('../db');

const router = express.Router();

// GET /api/occasions -- list of occasions (Wedding, Naming Ceremony, etc.)
router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM occasions ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/occasions/:id/bundle?area=Brampton
// Returns the top-rated business per category linked to this occasion,
// falling back to featured/newest when there aren't enough ratings yet
// (the cold-start problem we discussed -- bundling shouldn't show nothing
// on day one just because no reviews exist).
router.get('/:id/bundle', async (req, res) => {
  const { area } = req.query;
  const MIN_REVIEWS_FOR_RATING_RANK = 3;

  try {
    const catLinks = await pool.query(
      `SELECT c.id, c.name, c.icon FROM occasion_categories oc
       JOIN categories c ON c.id = oc.category_id
       WHERE oc.occasion_id = $1`,
      [req.params.id]
    );

    const bundle = [];
    for (const cat of catLinks.rows) {
      const values = [cat.id];
      let areaClause = '';
      if (area) {
        values.push(`%${area}%`);
        areaClause = `AND area ILIKE $${values.length}`;
      }

      // Rank: businesses with enough reviews first (by rating), then
      // fall back to manually-featured businesses, then newest approved.
      const result = await pool.query(
        `SELECT *,
          (review_count >= ${MIN_REVIEWS_FOR_RATING_RANK}) AS has_enough_reviews,
          (featured_until IS NOT NULL AND featured_until > NOW()) AS is_featured
         FROM businesses
         WHERE category_id = $1 AND status = 'approved' ${areaClause}
         ORDER BY
           has_enough_reviews DESC,
           avg_rating DESC,
           is_featured DESC,
           created_at DESC
         LIMIT 4`,
        values
      );

      bundle.push({
        category: cat,
        top_pick: result.rows[0] || null,
        alternatives: result.rows.slice(1),
      });
    }

    res.json({ occasion_id: req.params.id, area: area || null, bundle });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
