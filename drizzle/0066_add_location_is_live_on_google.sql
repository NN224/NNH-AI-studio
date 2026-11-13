ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "is_live_on_google" boolean DEFAULT true NOT NULL;
-- Google's metadata.hasVoiceOfMerchant is true only for a profile that is live for its manager;
-- missing or false means unverified, suspended or disabled. JSON true only, like the sync.
UPDATE "locations"
SET "is_live_on_google" = coalesce("metadata"->'hasVoiceOfMerchant' = 'true'::jsonb, false);
