ALTER TABLE "google_accounts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "google_categories" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "locations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "reviews" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname = 'google_accounts_select_own'
  ) THEN
    CREATE POLICY "google_accounts_select_own"
    ON "google_accounts"
    AS PERMISSIVE
    FOR SELECT
    TO "authenticated"
    USING ("google_accounts"."profile_id" = auth.uid());
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname = 'google_accounts_insert_own'
  ) THEN
    CREATE POLICY "google_accounts_insert_own"
    ON "google_accounts"
    AS PERMISSIVE
    FOR INSERT
    TO "authenticated"
    WITH CHECK ("google_accounts"."profile_id" = auth.uid());
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname = 'google_accounts_update_own'
  ) THEN
    CREATE POLICY "google_accounts_update_own"
    ON "google_accounts"
    AS PERMISSIVE
    FOR UPDATE
    TO "authenticated"
    USING ("google_accounts"."profile_id" = auth.uid());
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname = 'google_accounts_delete_own'
  ) THEN
    CREATE POLICY "google_accounts_delete_own"
    ON "google_accounts"
    AS PERMISSIVE
    FOR DELETE
    TO "authenticated"
    USING ("google_accounts"."profile_id" = auth.uid());
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname = 'allow_public_read'
  ) THEN
    CREATE POLICY "allow_public_read"
    ON "google_categories"
    AS PERMISSIVE
    FOR SELECT
    TO public
    USING (true);
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname = 'locations_select_own'
  ) THEN
    CREATE POLICY "locations_select_own"
    ON "locations"
    AS PERMISSIVE
    FOR SELECT
    TO "authenticated"
    USING ("locations"."account_id" IN (SELECT id FROM google_accounts WHERE profile_id = auth.uid()));
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname = 'locations_insert_own'
  ) THEN
    CREATE POLICY "locations_insert_own"
    ON "locations"
    AS PERMISSIVE
    FOR INSERT
    TO "authenticated"
    WITH CHECK ("locations"."account_id" IN (SELECT id FROM google_accounts WHERE profile_id = auth.uid()));
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname = 'locations_update_own'
  ) THEN
    CREATE POLICY "locations_update_own"
    ON "locations"
    AS PERMISSIVE
    FOR UPDATE
    TO "authenticated"
    USING ("locations"."account_id" IN (SELECT id FROM google_accounts WHERE profile_id = auth.uid()));
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname = 'locations_delete_own'
  ) THEN
    CREATE POLICY "locations_delete_own"
    ON "locations"
    AS PERMISSIVE
    FOR DELETE
    TO "authenticated"
    USING ("locations"."account_id" IN (SELECT id FROM google_accounts WHERE profile_id = auth.uid()));
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname = 'profiles_select_own'
  ) THEN
    CREATE POLICY "profiles_select_own"
    ON "profiles"
    AS PERMISSIVE
    FOR SELECT
    TO "authenticated"
    USING (auth.uid() = "profiles"."id");
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname = 'profiles_update_own'
  ) THEN
    CREATE POLICY "profiles_update_own"
    ON "profiles"
    AS PERMISSIVE
    FOR UPDATE
    TO "authenticated"
    USING (auth.uid() = "profiles"."id");
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname = 'profiles_insert_own'
  ) THEN
    CREATE POLICY "profiles_insert_own"
    ON "profiles"
    AS PERMISSIVE
    FOR INSERT
    TO "authenticated"
    WITH CHECK (auth.uid() = "profiles"."id");
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname = 'reviews_select_own'
  ) THEN
    CREATE POLICY "reviews_select_own"
    ON "reviews"
    AS PERMISSIVE
    FOR SELECT
    TO "authenticated"
    USING ("reviews"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname = 'reviews_insert_own'
  ) THEN
    CREATE POLICY "reviews_insert_own"
    ON "reviews"
    AS PERMISSIVE
    FOR INSERT
    TO "authenticated"
    WITH CHECK ("reviews"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname = 'reviews_update_own'
  ) THEN
    CREATE POLICY "reviews_update_own"
    ON "reviews"
    AS PERMISSIVE
    FOR UPDATE
    TO "authenticated"
    USING ("reviews"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname = 'reviews_delete_own'
  ) THEN
    CREATE POLICY "reviews_delete_own"
    ON "reviews"
    AS PERMISSIVE
    FOR DELETE
    TO "authenticated"
    USING ("reviews"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END $$;