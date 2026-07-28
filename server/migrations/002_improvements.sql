-- Local Market: migration 002
-- Run with: psql -U postgres -d local_market_dev -f migrations/002_improvements.sql

-- Email verification. Existing users are grandfathered in as verified so
-- current test accounts keep working; only NEW signups start unverified.
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_token VARCHAR(64);
ALTER TABLE users ALTER COLUMN is_verified SET DEFAULT false;

-- Reports: businesses or reviews can be flagged for admin moderation.
CREATE TABLE IF NOT EXISTS reports (
  id SERIAL PRIMARY KEY,
  reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type VARCHAR(20) NOT NULL, -- 'business' | 'review'
  target_id INTEGER NOT NULL,
  reason TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open', -- open | resolved | dismissed
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Helpful indexes now that lists will be paginated/filtered more.
CREATE INDEX IF NOT EXISTS idx_businesses_status ON businesses(status);
CREATE INDEX IF NOT EXISTS idx_requests_status ON requests(status);
CREATE INDEX IF NOT EXISTS idx_media_business ON media(business_id);
