require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const pool = require('./db');
const { authLimiter } = require('./middleware/rateLimiter');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Serves uploaded business photos/videos. When you move to DO Spaces,
// remove this line -- media.js will serve full URLs from Spaces instead.
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is alive' });
});

app.get('/db-check', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ dbConnected: true, time: result.rows[0] });
  } catch (err) {
    res.status(500).json({ dbConnected: false, error: err.message });
  }
});

// Route mounting -- each file owns one resource, per the pattern we built up
app.use('/api/auth', authLimiter, require('./routes/auth')); // rate-limited: 10 attempts / 15 min per IP
app.use('/api/categories', require('./routes/categories'));
app.use('/api/regions', require('./routes/regions'));
app.use('/api/businesses', require('./routes/businesses'));
app.use('/api/businesses', require('./routes/media'));      // adds /:id/media under the same prefix
app.use('/api/requests', require('./routes/requests'));
app.use('/api', require('./routes/offers'));                // exposes /api/requests/:id/offers and /api/offers/:id
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/occasions', require('./routes/occasions'));
app.use('/api', require('./routes/reports'));      // exposes /api/support (public) and /api/reports (admin)

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
