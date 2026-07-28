-- Local Market: full schema
-- Run with: psql -U postgres -d local_market_dev -f migrations/001_init.sql

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'consumer', -- consumer | business | admin
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  icon VARCHAR(50) DEFAULT '🛠️',
  status VARCHAR(20) NOT NULL DEFAULT 'active', -- active | inactive
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS regions (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS businesses (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  region_id INTEGER REFERENCES regions(id),
  name VARCHAR(150) NOT NULL,
  description TEXT,
  area VARCHAR(150),
  phone VARCHAR(30),
  whatsapp VARCHAR(30),
  logo_url TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending | approved | rejected
  subscription_tier VARCHAR(20) NOT NULL DEFAULT 'free', -- free | featured | verified
  featured_until TIMESTAMP,
  avg_rating NUMERIC(3,2) DEFAULT 0,
  review_count INTEGER DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media (
  id SERIAL PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  type VARCHAR(10) NOT NULL DEFAULT 'image', -- image | video
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS requests (
  id SERIAL PRIMARY KEY,
  consumer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  description TEXT NOT NULL,
  budget_min NUMERIC(10,2),
  budget_max NUMERIC(10,2),
  event_date DATE,
  area VARCHAR(150),
  status VARCHAR(20) NOT NULL DEFAULT 'open', -- open | closed
  accepted_offer_id INTEGER,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS offers (
  id SERIAL PRIMARY KEY,
  request_id INTEGER NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  price NUMERIC(10,2) NOT NULL,
  message TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending | accepted | declined
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  consumer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request_id INTEGER REFERENCES requests(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS occasions (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  slug VARCHAR(150) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS occasion_categories (
  occasion_id INTEGER NOT NULL REFERENCES occasions(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  required BOOLEAN DEFAULT true,
  PRIMARY KEY (occasion_id, category_id)
);

-- Seed data: categories (African-first launch list)
INSERT INTO categories (name, slug, icon) VALUES
  ('Mascot Dancers', 'mascot-dancers', '🎭'),
  ('MC / Event Host', 'mc-event-host', '🎤'),
  ('Saxophonist', 'saxophonist', '🎷'),
  ('Singers', 'singers', '🎶'),
  ('Tailors', 'tailors', '🧵'),
  ('Hair Dresser', 'hair-dresser', '✂️'),
  ('Gele & Makeup', 'gele-makeup', '💄'),
  ('Traditional Cook', 'traditional-cook', '🍲')
ON CONFLICT (slug) DO NOTHING;

-- Seed data: regions (African sub-regions)
INSERT INTO regions (name, slug) VALUES
  ('West Africa', 'west-africa'),
  ('East Africa', 'east-africa'),
  ('Central Africa', 'central-africa'),
  ('Southern Africa', 'southern-africa'),
  ('North Africa', 'north-africa'),
  ('Pan-African / General', 'general')
ON CONFLICT (slug) DO NOTHING;

-- Seed data: occasions
INSERT INTO occasions (name, slug) VALUES
  ('Traditional Wedding', 'traditional-wedding'),
  ('Naming Ceremony / Outdooring', 'naming-ceremony'),
  ('Birthday Party', 'birthday-party'),
  ('Church / Anniversary Event', 'church-anniversary')
ON CONFLICT (slug) DO NOTHING;

-- Map occasions to categories (example: a traditional wedding typically needs these)
INSERT INTO occasion_categories (occasion_id, category_id, required)
SELECT o.id, c.id, true FROM occasions o, categories c
WHERE o.slug = 'traditional-wedding' AND c.slug IN ('tailors', 'traditional-cook', 'mc-event-host')
ON CONFLICT DO NOTHING;

INSERT INTO occasion_categories (occasion_id, category_id, required)
SELECT o.id, c.id, true FROM occasions o, categories c
WHERE o.slug = 'naming-ceremony' AND c.slug IN ('traditional-cook', 'mc-event-host', 'gele-makeup')
ON CONFLICT DO NOTHING;

INSERT INTO occasion_categories (occasion_id, category_id, required)
SELECT o.id, c.id, true FROM occasions o, categories c
WHERE o.slug = 'birthday-party' AND c.slug IN ('mascot-dancers', 'mc-event-host', 'traditional-cook')
ON CONFLICT DO NOTHING;
