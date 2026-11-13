ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "last_seen_on_google_at" timestamp;
ALTER TABLE "google_accounts" ADD COLUMN IF NOT EXISTS "last_sync_location_count" integer;
-- Existing rows count as seen now, so no location is taken over by another account of the
-- same profile until its owner really finishes a full sync without it. The count stays null
-- (unknown) until each account's next full sync. UTC like the values the app writes.
UPDATE "locations" SET "last_seen_on_google_at" = (now() AT TIME ZONE 'UTC') WHERE "last_seen_on_google_at" IS NULL;
