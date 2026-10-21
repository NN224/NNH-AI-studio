ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "stripe_cancel_at_period_end" boolean DEFAULT false NOT NULL;
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "paused_at" timestamp;
CREATE INDEX IF NOT EXISTS locations_paused_at_idx ON locations (paused_at) WHERE paused_at IS NOT NULL;
