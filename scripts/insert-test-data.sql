-- ============================================
-- Insert Test Data for NNH AI Studio
-- Run this in Supabase SQL Editor
-- ============================================

-- Step 1: Get your user ID from Supabase Auth
-- 
-- طريقة 1: من Supabase Dashboard
-- 1. اذهب إلى SQL Editor
-- 2. شغّل: SELECT id, email FROM auth.users;
-- 3. انسخ الـ ID الذي يظهر
--
-- طريقة 2: شغّل الملف get-user-id.sql أولاً
-- 
-- طريقة 3: إذا لم يكن لديك حساب، أنشئ واحد من:
-- Authentication → Users → Add User
--
-- بعد الحصول على الـ ID، استبدل 'YOUR_USER_ID_HERE' أدناه

-- Step 2: Replace 'YOUR_USER_ID_HERE' with your actual user ID
-- Then run the INSERT statements below

-- ============================================
-- Insert Test Profile
-- ============================================
-- Note: Replace 'YOUR_USER_ID_HERE' with your auth.users.id
-- Note: Replace 'your-email@example.com' with your email
INSERT INTO profiles (id, email, full_name, avatar_url)
VALUES (
  '0e5bd052-e874-4903-ac56-2f329f0ea920',  -- Must match auth.users.id
  'test@example.com',
  'Test User',
  NULL
)
ON CONFLICT (id) DO UPDATE
SET full_name = EXCLUDED.full_name;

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
  'true'
)
RETURNING id;  -- Save this ID for next insert

-- ============================================
-- Insert Test Location
-- ============================================
-- Note: Replace 'ACCOUNT_ID_FROM_ABOVE' with the ID returned from gmb_accounts insert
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
  'true'
)
RETURNING id;  -- Save this ID for next inserts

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
  'false'
);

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
  'true'
);

-- ============================================
-- Verify Data
-- ============================================
-- Run these queries to verify the test data:

-- SELECT * FROM profiles WHERE id = '0e5bd052-e874-4903-ac56-2f329f0ea920';
-- SELECT * FROM gmb_accounts WHERE profile_id = '0e5bd052-e874-4903-ac56-2f329f0ea920';
-- SELECT * FROM gmb_locations WHERE account_id IN (SELECT id FROM gmb_accounts WHERE profile_id = '0e5bd052-e874-4903-ac56-2f329f0ea920');
-- SELECT * FROM gmb_reviews WHERE location_id IN (SELECT id FROM gmb_locations WHERE account_id IN (SELECT id FROM gmb_accounts WHERE profile_id = '0e5bd052-e874-4903-ac56-2f329f0ea920'));
-- SELECT * FROM gmb_questions WHERE location_id IN (SELECT id FROM gmb_locations WHERE account_id IN (SELECT id FROM gmb_accounts WHERE profile_id = '0e5bd052-e874-4903-ac56-2f329f0ea920'));

