-- Add media columns to locations table for storing logo and cover images
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "logo_url" text;
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "cover_url" text;
