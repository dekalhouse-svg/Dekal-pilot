-- DEKAL PILOT opportunity engine migration 002
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS details JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS last_verified_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_opportunities_country_category ON opportunities(country_code,category);
