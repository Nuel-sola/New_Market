-- Local Market: migration 003
-- Run with: psql -U postgres -d local_market_dev -f migrations/003_support_contact.sql

-- A visitor with a problem shouldn't need an account first to reach support.
ALTER TABLE reports ALTER COLUMN reporter_id DROP NOT NULL;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS reporter_email VARCHAR(255);
