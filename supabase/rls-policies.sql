-- ============================================
-- NNH AI Studio - Row Level Security (RLS)
-- ============================================

-- 1. Enable RLS on all tables
-- ============================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.google_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;


-- 2. PROFILES Policies
-- ============================================
-- Users can view their own profile
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT
  USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id);

-- Users can insert their own profile (on signup)
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id);


-- 3. GOOGLE_ACCOUNTS Policies
-- ============================================
-- Users can view their own Google accounts
CREATE POLICY "google_accounts_select_own" ON public.google_accounts
  FOR SELECT
  USING (profile_id = auth.uid());

-- Users can insert their own Google accounts
CREATE POLICY "google_accounts_insert_own" ON public.google_accounts
  FOR INSERT
  WITH CHECK (profile_id = auth.uid());

-- Users can update their own Google accounts
CREATE POLICY "google_accounts_update_own" ON public.google_accounts
  FOR UPDATE
  USING (profile_id = auth.uid());

-- Users can delete their own Google accounts
CREATE POLICY "google_accounts_delete_own" ON public.google_accounts
  FOR DELETE
  USING (profile_id = auth.uid());


-- 4. LOCATIONS Policies
-- ============================================
-- Users can view locations that belong to their Google accounts
CREATE POLICY "locations_select_own" ON public.locations
  FOR SELECT
  USING (
    account_id IN (
      SELECT id FROM public.google_accounts 
      WHERE profile_id = auth.uid()
    )
  );

-- Users can insert locations for their Google accounts
CREATE POLICY "locations_insert_own" ON public.locations
  FOR INSERT
  WITH CHECK (
    account_id IN (
      SELECT id FROM public.google_accounts 
      WHERE profile_id = auth.uid()
    )
  );

-- Users can update their own locations
CREATE POLICY "locations_update_own" ON public.locations
  FOR UPDATE
  USING (
    account_id IN (
      SELECT id FROM public.google_accounts 
      WHERE profile_id = auth.uid()
    )
  );

-- Users can delete their own locations
CREATE POLICY "locations_delete_own" ON public.locations
  FOR DELETE
  USING (
    account_id IN (
      SELECT id FROM public.google_accounts 
      WHERE profile_id = auth.uid()
    )
  );


-- 5. REVIEWS Policies
-- ============================================
-- Users can view reviews for their locations
CREATE POLICY "reviews_select_own" ON public.reviews
  FOR SELECT
  USING (
    location_id IN (
      SELECT l.id FROM public.locations l
      INNER JOIN public.google_accounts ga ON l.account_id = ga.id
      WHERE ga.profile_id = auth.uid()
    )
  );

-- Users can insert reviews for their locations
CREATE POLICY "reviews_insert_own" ON public.reviews
  FOR INSERT
  WITH CHECK (
    location_id IN (
      SELECT l.id FROM public.locations l
      INNER JOIN public.google_accounts ga ON l.account_id = ga.id
      WHERE ga.profile_id = auth.uid()
    )
  );

-- Users can update reviews for their locations (for replies)
CREATE POLICY "reviews_update_own" ON public.reviews
  FOR UPDATE
  USING (
    location_id IN (
      SELECT l.id FROM public.locations l
      INNER JOIN public.google_accounts ga ON l.account_id = ga.id
      WHERE ga.profile_id = auth.uid()
    )
  );

-- Users can delete reviews for their locations
CREATE POLICY "reviews_delete_own" ON public.reviews
  FOR DELETE
  USING (
    location_id IN (
      SELECT l.id FROM public.locations l
      INNER JOIN public.google_accounts ga ON l.account_id = ga.id
      WHERE ga.profile_id = auth.uid()
    )
  );


-- ============================================
-- VERIFICATION: Check RLS is enabled
-- ============================================
-- Run this to verify:
-- SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public';
