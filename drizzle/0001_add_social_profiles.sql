-- Add social_profiles column to locations table
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "social_profiles" jsonb;
