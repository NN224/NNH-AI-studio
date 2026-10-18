ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "paid_locations" integer DEFAULT 0 NOT NULL;
