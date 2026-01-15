-- ============================================================================
-- Reset User for Onboarding Testing
-- ============================================================================
-- This script safely deletes AI-generated content for a specific user
-- to allow testing the Day 0 Onboarding experience.
--
-- IMPORTANT: This does NOT delete:
--   - User profile (profiles)
--   - Google accounts (google_accounts)
--   - Locations (locations)
--   - Real reviews from Google (reviews)
--   - Business DNA (business_dna) - optional, see below
--
-- Usage:
--   Replace 'wooclubdubai@gmail.com' with the target user email
--   Run this script in Supabase SQL Editor or psql
-- ============================================================================

-- 1. Find user ID and location IDs
WITH user_data AS (
  SELECT id
  FROM profiles
  WHERE email = 'wooclubdubai@gmail.com'
),
user_locations AS (
  SELECT l.id
  FROM locations l
  INNER JOIN google_accounts ga ON l.account_id = ga.id
  INNER JOIN user_data u ON ga.profile_id = u.id
)

-- Show what will be deleted (for safety check)
SELECT
  'review_drafts' as table_name,
  COUNT(*) as records_to_delete
FROM review_drafts
WHERE location_id IN (SELECT id FROM user_locations)

UNION ALL

SELECT
  'suggested_posts' as table_name,
  COUNT(*) as records_to_delete
FROM suggested_posts
WHERE location_id IN (SELECT id FROM user_locations)

UNION ALL

SELECT
  'user_preferences' as table_name,
  COUNT(*) as records_to_delete
FROM user_preferences
WHERE user_id IN (SELECT id FROM user_data)

UNION ALL

SELECT
  'notification_settings' as table_name,
  COUNT(*) as records_to_delete
FROM notification_settings
WHERE user_id IN (SELECT id FROM user_data);

-- ============================================================================
-- UNCOMMENT THE LINES BELOW TO ACTUALLY DELETE THE DATA
-- ============================================================================

/*
-- Delete AI-generated content
WITH user_data AS (
  SELECT id
  FROM profiles
  WHERE email = 'wooclubdubai@gmail.com'
),
user_locations AS (
  SELECT l.id
  FROM locations l
  INNER JOIN google_accounts ga ON l.account_id = ga.id
  INNER JOIN user_data u ON ga.profile_id = u.id
)

-- Delete review drafts
DELETE FROM review_drafts
WHERE location_id IN (SELECT id FROM user_locations);

-- Delete suggested posts
DELETE FROM suggested_posts
WHERE location_id IN (SELECT id FROM user_locations);

-- Delete user preferences (AI learning)
DELETE FROM user_preferences
WHERE user_id IN (SELECT id FROM user_data);

-- Delete notification settings
DELETE FROM notification_settings
WHERE user_id IN (SELECT id FROM user_data);

-- OPTIONAL: Delete Business DNA (uncomment if you want a full reset)
-- DELETE FROM business_dna
-- WHERE location_id IN (SELECT id FROM user_locations);

-- Show results
SELECT 'Data deleted successfully!' as status;
*/
