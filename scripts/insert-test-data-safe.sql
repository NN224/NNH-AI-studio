-- ============================================
-- Insert Test Data for NNH AI Studio (Safe Transaction)
-- Run this in Supabase SQL Editor
-- ============================================
-- This script wraps all inserts in a transaction for safety
-- If any insert fails, all changes will be rolled back

BEGIN;

-- ============================================
-- Insert Test Profile
-- ============================================
-- Note: Replace '0e5bd052-e874-4903-ac56-2f329f0ea920' with your actual auth.users.id
-- Note: Replace 'test@example.com' with your actual email
INSERT INTO profiles (id, email, full_name, avatar_url)
VALUES (
  '0e5bd052-e874-4903-ac56-2f329f0ea920',  -- Must match auth.users.id
  'test@example.com',
  'Test User',
  NULL
)
ON CONFLICT (id) DO UPDATE
SET 
  full_name = EXCLUDED.full_name,
  email = EXCLUDED.email;

-- ============================================
-- Insert Test GMB Account
-- ============================================
INSERT INTO gmb_accounts (
  profile_id,
  account_name,
  account_number,
  is_active
)
VALUES (
  '0e5bd052-e874-4903-ac56-2f329f0ea920',  -- Must match profiles.id
  'Test Business Account',
  'test-account-123',
  'true'  -- TEXT column, use string 'true'
)
ON CONFLICT (account_number) DO UPDATE
SET 
  account_name = EXCLUDED.account_name,
  is_active = EXCLUDED.is_active;

-- ============================================
-- Insert Test Location
-- ============================================
INSERT INTO gmb_locations (
  account_id,
  location_name,
  location_id,
  address,
  city,
  state,
  country,
  postal_code,
  phone,
  rating,
  total_reviews,
  is_active
)
VALUES (
  (SELECT id FROM gmb_accounts WHERE account_number = 'test-account-123' LIMIT 1),
  'Test Restaurant',
  'test-location-456',
  '123 Main Street',
  'Dubai',
  'Dubai',
  'United Arab Emirates',
  '12345',
  '+971501234567',
  4.5,
  10,
  'true'  -- TEXT column, use string 'true'
)
ON CONFLICT (location_id) DO UPDATE
SET 
  location_name = EXCLUDED.location_name,
  rating = EXCLUDED.rating,
  total_reviews = EXCLUDED.total_reviews;

-- ============================================
-- Insert Test Review
-- ============================================
INSERT INTO gmb_reviews (
  location_id,
  review_id,
  reviewer_name,
  rating,
  comment,
  review_time,
  is_hidden
)
VALUES (
  (SELECT id FROM gmb_locations WHERE location_id = 'test-location-456' LIMIT 1),
  'test-review-789',
  'John Doe',
  5,
  'Great food and excellent service! Highly recommended.',
  NOW() - INTERVAL '2 days',
  'false'  -- TEXT column, use string 'false'
)
ON CONFLICT (review_id) DO UPDATE
SET 
  comment = EXCLUDED.comment,
  rating = EXCLUDED.rating;

-- ============================================
-- Insert Test Question
-- ============================================
INSERT INTO gmb_questions (
  location_id,
  question_id,
  question,
  questioner_name,
  question_time,
  is_active
)
VALUES (
  (SELECT id FROM gmb_locations WHERE location_id = 'test-location-456' LIMIT 1),
  'test-question-101',
  'What are your opening hours?',
  'Jane Smith',
  NOW() - INTERVAL '5 days',
  'true'  -- TEXT column, use string 'true'
)
ON CONFLICT (question_id) DO UPDATE
SET 
  question = EXCLUDED.question,
  is_active = EXCLUDED.is_active;

-- ============================================
-- Commit Transaction (only if all inserts succeeded)
-- ============================================
COMMIT;

-- ============================================
-- Verify Data (run these after successful insert)
-- ============================================
-- SELECT * FROM profiles WHERE id = '0e5bd052-e874-4903-ac56-2f329f0ea920';
-- SELECT * FROM gmb_accounts WHERE profile_id = '0e5bd052-e874-4903-ac56-2f329f0ea920';
-- SELECT * FROM gmb_locations WHERE account_id IN (SELECT id FROM gmb_accounts WHERE profile_id = '0e5bd052-e874-4903-ac56-2f329f0ea920');
-- SELECT * FROM gmb_reviews WHERE location_id IN (SELECT id FROM gmb_locations WHERE account_id IN (SELECT id FROM gmb_accounts WHERE profile_id = '0e5bd052-e874-4903-ac56-2f329f0ea920'));
-- SELECT * FROM gmb_questions WHERE location_id IN (SELECT id FROM gmb_locations WHERE account_id IN (SELECT id FROM gmb_accounts WHERE profile_id = '0e5bd052-e874-4903-ac56-2f329f0ea920'));

