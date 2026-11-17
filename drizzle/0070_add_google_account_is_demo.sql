-- A fictional Google account for filming marketing videos (scripts/seed-demo-account.ts).
-- Background jobs skip it, and its token is a sentinel that safeGoogleFetch answers locally,
-- so it never calls Google. Every existing and new row defaults to false (a real account).
ALTER TABLE "google_accounts" ADD COLUMN IF NOT EXISTS "is_demo" boolean DEFAULT false NOT NULL;
