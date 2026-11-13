-- Profiles Google returned in the account's last full location sync that have no location row for
-- the profile and were not removed by the customer (not chosen, or over the plan cap). Null =
-- unknown until the account's next full sync.
ALTER TABLE "google_accounts" ADD COLUMN IF NOT EXISTS "last_sync_unimported_count" integer;
