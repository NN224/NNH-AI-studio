-- Add special_hours column to locations table
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "special_hours" jsonb;
