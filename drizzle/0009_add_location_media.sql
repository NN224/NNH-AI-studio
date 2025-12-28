-- Add media columns to locations table for storing logo and cover images
ALTER TABLE "locations" ADD COLUMN "logo_url" text;
ALTER TABLE "locations" ADD COLUMN "cover_url" text;
