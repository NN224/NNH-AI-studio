ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "attributes" jsonb;
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "attributes_synced_at" timestamp;
