-- ============================================
-- Enable Row Level Security (RLS) on all tables
-- Run this script in Supabase SQL Editor or via psql
-- ============================================

-- Enable RLS on profiles table
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "profiles_select_own" ON "profiles";
DROP POLICY IF EXISTS "profiles_update_own" ON "profiles";
DROP POLICY IF EXISTS "profiles_insert_own" ON "profiles";

-- Policy: Users can read their own profile
CREATE POLICY "profiles_select_own"
  ON "profiles"
  FOR SELECT
  USING (auth.uid()::text = id::text);

-- Policy: Users can update their own profile
CREATE POLICY "profiles_update_own"
  ON "profiles"
  FOR UPDATE
  USING (auth.uid()::text = id::text);

-- Policy: Users can insert their own profile (for initial signup)
CREATE POLICY "profiles_insert_own"
  ON "profiles"
  FOR INSERT
  WITH CHECK (auth.uid()::text = id::text);

-- ============================================
-- Enable RLS on gmb_accounts table
-- ============================================

ALTER TABLE "gmb_accounts" ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "gmb_accounts_select_own" ON "gmb_accounts";
DROP POLICY IF EXISTS "gmb_accounts_insert_own" ON "gmb_accounts";
DROP POLICY IF EXISTS "gmb_accounts_update_own" ON "gmb_accounts";
DROP POLICY IF EXISTS "gmb_accounts_delete_own" ON "gmb_accounts";

-- Policy: Users can read their own accounts
CREATE POLICY "gmb_accounts_select_own"
  ON "gmb_accounts"
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM "profiles"
      WHERE "profiles".id = "gmb_accounts".profile_id
      AND "profiles".id::text = auth.uid()::text
    )
  );

-- Policy: Users can insert accounts for their profile
CREATE POLICY "gmb_accounts_insert_own"
  ON "gmb_accounts"
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "profiles"
      WHERE "profiles".id = "gmb_accounts".profile_id
      AND "profiles".id::text = auth.uid()::text
    )
  );

-- Policy: Users can update their own accounts
CREATE POLICY "gmb_accounts_update_own"
  ON "gmb_accounts"
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM "profiles"
      WHERE "profiles".id = "gmb_accounts".profile_id
      AND "profiles".id::text = auth.uid()::text
    )
  );

-- Policy: Users can delete their own accounts
CREATE POLICY "gmb_accounts_delete_own"
  ON "gmb_accounts"
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM "profiles"
      WHERE "profiles".id = "gmb_accounts".profile_id
      AND "profiles".id::text = auth.uid()::text
    )
  );

-- ============================================
-- Enable RLS on gmb_locations table
-- ============================================

ALTER TABLE "gmb_locations" ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "gmb_locations_select_own" ON "gmb_locations";
DROP POLICY IF EXISTS "gmb_locations_insert_own" ON "gmb_locations";
DROP POLICY IF EXISTS "gmb_locations_update_own" ON "gmb_locations";
DROP POLICY IF EXISTS "gmb_locations_delete_own" ON "gmb_locations";

-- Policy: Users can read locations of their accounts
CREATE POLICY "gmb_locations_select_own"
  ON "gmb_locations"
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM "gmb_accounts"
      INNER JOIN "profiles" ON "profiles".id = "gmb_accounts".profile_id
      WHERE "gmb_accounts".id = "gmb_locations".account_id
      AND "profiles".id::text = auth.uid()::text
    )
  );

-- Policy: Users can insert locations for their accounts
CREATE POLICY "gmb_locations_insert_own"
  ON "gmb_locations"
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "gmb_accounts"
      INNER JOIN "profiles" ON "profiles".id = "gmb_accounts".profile_id
      WHERE "gmb_accounts".id = "gmb_locations".account_id
      AND "profiles".id::text = auth.uid()::text
    )
  );

-- Policy: Users can update locations of their accounts
CREATE POLICY "gmb_locations_update_own"
  ON "gmb_locations"
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM "gmb_accounts"
      INNER JOIN "profiles" ON "profiles".id = "gmb_accounts".profile_id
      WHERE "gmb_accounts".id = "gmb_locations".account_id
      AND "profiles".id::text = auth.uid()::text
    )
  );

-- Policy: Users can delete locations of their accounts
CREATE POLICY "gmb_locations_delete_own"
  ON "gmb_locations"
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM "gmb_accounts"
      INNER JOIN "profiles" ON "profiles".id = "gmb_accounts".profile_id
      WHERE "gmb_accounts".id = "gmb_locations".account_id
      AND "profiles".id::text = auth.uid()::text
    )
  );

-- ============================================
-- Enable RLS on gmb_reviews table
-- ============================================

ALTER TABLE "gmb_reviews" ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "gmb_reviews_select_own" ON "gmb_reviews";
DROP POLICY IF EXISTS "gmb_reviews_insert_own" ON "gmb_reviews";
DROP POLICY IF EXISTS "gmb_reviews_update_own" ON "gmb_reviews";
DROP POLICY IF EXISTS "gmb_reviews_delete_own" ON "gmb_reviews";

-- Policy: Users can read reviews of their locations
CREATE POLICY "gmb_reviews_select_own"
  ON "gmb_reviews"
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM "gmb_locations"
      INNER JOIN "gmb_accounts" ON "gmb_accounts".id = "gmb_locations".account_id
      INNER JOIN "profiles" ON "profiles".id = "gmb_accounts".profile_id
      WHERE "gmb_locations".id = "gmb_reviews".location_id
      AND "profiles".id::text = auth.uid()::text
    )
  );

-- Policy: Users can insert reviews for their locations (sync from GMB)
CREATE POLICY "gmb_reviews_insert_own"
  ON "gmb_reviews"
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "gmb_locations"
      INNER JOIN "gmb_accounts" ON "gmb_accounts".id = "gmb_locations".account_id
      INNER JOIN "profiles" ON "profiles".id = "gmb_accounts".profile_id
      WHERE "gmb_locations".id = "gmb_reviews".location_id
      AND "profiles".id::text = auth.uid()::text
    )
  );

-- Policy: Users can update reviews of their locations (e.g., reply to review)
CREATE POLICY "gmb_reviews_update_own"
  ON "gmb_reviews"
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM "gmb_locations"
      INNER JOIN "gmb_accounts" ON "gmb_accounts".id = "gmb_locations".account_id
      INNER JOIN "profiles" ON "profiles".id = "gmb_accounts".profile_id
      WHERE "gmb_locations".id = "gmb_reviews".location_id
      AND "profiles".id::text = auth.uid()::text
    )
  );

-- Policy: Users can delete reviews of their locations
CREATE POLICY "gmb_reviews_delete_own"
  ON "gmb_reviews"
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM "gmb_locations"
      INNER JOIN "gmb_accounts" ON "gmb_accounts".id = "gmb_locations".account_id
      INNER JOIN "profiles" ON "profiles".id = "gmb_accounts".profile_id
      WHERE "gmb_locations".id = "gmb_reviews".location_id
      AND "profiles".id::text = auth.uid()::text
    )
  );

-- ============================================
-- Enable RLS on gmb_questions table
-- ============================================

ALTER TABLE "gmb_questions" ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "gmb_questions_select_own" ON "gmb_questions";
DROP POLICY IF EXISTS "gmb_questions_insert_own" ON "gmb_questions";
DROP POLICY IF EXISTS "gmb_questions_update_own" ON "gmb_questions";
DROP POLICY IF EXISTS "gmb_questions_delete_own" ON "gmb_questions";

-- Policy: Users can read questions of their locations
CREATE POLICY "gmb_questions_select_own"
  ON "gmb_questions"
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM "gmb_locations"
      INNER JOIN "gmb_accounts" ON "gmb_accounts".id = "gmb_locations".account_id
      INNER JOIN "profiles" ON "profiles".id = "gmb_accounts".profile_id
      WHERE "gmb_locations".id = "gmb_questions".location_id
      AND "profiles".id::text = auth.uid()::text
    )
  );

-- Policy: Users can insert questions for their locations (sync from GMB)
CREATE POLICY "gmb_questions_insert_own"
  ON "gmb_questions"
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "gmb_locations"
      INNER JOIN "gmb_accounts" ON "gmb_accounts".id = "gmb_locations".account_id
      INNER JOIN "profiles" ON "profiles".id = "gmb_accounts".profile_id
      WHERE "gmb_locations".id = "gmb_questions".location_id
      AND "profiles".id::text = auth.uid()::text
    )
  );

-- Policy: Users can update questions of their locations (e.g., answer question)
CREATE POLICY "gmb_questions_update_own"
  ON "gmb_questions"
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM "gmb_locations"
      INNER JOIN "gmb_accounts" ON "gmb_accounts".id = "gmb_locations".account_id
      INNER JOIN "profiles" ON "profiles".id = "gmb_accounts".profile_id
      WHERE "gmb_locations".id = "gmb_questions".location_id
      AND "profiles".id::text = auth.uid()::text
    )
  );

-- Policy: Users can delete questions of their locations
CREATE POLICY "gmb_questions_delete_own"
  ON "gmb_questions"
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM "gmb_locations"
      INNER JOIN "gmb_accounts" ON "gmb_accounts".id = "gmb_locations".account_id
      INNER JOIN "profiles" ON "profiles".id = "gmb_accounts".profile_id
      WHERE "gmb_locations".id = "gmb_questions".location_id
      AND "profiles".id::text = auth.uid()::text
    )
  );

