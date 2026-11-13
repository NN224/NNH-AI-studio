ALTER TABLE "google_accounts" ADD COLUMN IF NOT EXISTS "last_locations_sync_at" timestamp;
-- Accounts that already have locations were synced before: do not show them as pending.
UPDATE "google_accounts" g SET "last_locations_sync_at" = now()
WHERE "last_locations_sync_at" IS NULL
  AND EXISTS (SELECT 1 FROM "locations" l WHERE l."account_id" = g."id");
