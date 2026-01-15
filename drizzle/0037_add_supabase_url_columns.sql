-- Add supabase_url column to media table for caching images in Supabase Storage
ALTER TABLE media ADD COLUMN IF NOT EXISTS supabase_url TEXT;

-- Add supabase logo and cover columns to locations table
ALTER TABLE locations ADD COLUMN IF NOT EXISTS supabase_logo_url TEXT;
ALTER TABLE locations ADD COLUMN IF NOT EXISTS supabase_cover_url TEXT;

-- Add comment for documentation
COMMENT ON COLUMN media.supabase_url IS 'Cached URL in Supabase Storage (avoids Google CDN rate limits)';
COMMENT ON COLUMN locations.supabase_logo_url IS 'Cached logo in Supabase Storage';
COMMENT ON COLUMN locations.supabase_cover_url IS 'Cached cover in Supabase Storage';
