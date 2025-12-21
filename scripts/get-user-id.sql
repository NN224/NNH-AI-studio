-- ============================================
-- Get Your User ID from Supabase Auth
-- Run this in Supabase SQL Editor
-- ============================================

-- Method 1: Get all users (if you have admin access)
SELECT 
  id,
  email,
  created_at,
  email_confirmed_at
FROM auth.users
ORDER BY created_at DESC;

-- Method 2: Get your specific user by email
-- Replace 'your-email@example.com' with your actual email
SELECT 
  id,
  email,
  created_at
FROM auth.users
WHERE email = 'your-email@example.com';

-- Method 3: Get the most recent user (usually you)
SELECT 
  id,
  email
FROM auth.users
ORDER BY created_at DESC
LIMIT 1;

-- ============================================
-- After running the query above:
-- 1. Copy the 'id' value (it's a UUID like: 123e4567-e89b-12d3-a456-426614174000)
-- 2. Replace 'YOUR_USER_ID_HERE' in insert-test-data.sql with this ID
-- 3. Make sure to keep the single quotes around it: '123e4567-e89b-12d3-a456-426614174000'
-- ============================================

