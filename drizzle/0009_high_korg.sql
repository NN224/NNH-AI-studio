CREATE TABLE IF NOT EXISTS "dna_performance_metrics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dna_id" uuid NOT NULL,
	"metric_type" text NOT NULL,
	"metric_value" real NOT NULL,
	"period" text NOT NULL,
	"recorded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "dna_performance_metrics" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "dna_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dna_id" uuid NOT NULL,
	"changed_by" uuid,
	"changes" jsonb NOT NULL,
	"version" integer NOT NULL,
	"reason" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "dna_versions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "knowledge_base" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dna_id" uuid NOT NULL,
	"question" text NOT NULL,
	"answer" text NOT NULL,
	"category" text,
	"usage_count" integer DEFAULT 0 NOT NULL,
	"confidence_score" real DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "knowledge_base" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "business_dna" ADD COLUMN IF NOT EXISTS "knowledge_base" text;--> statement-breakpoint
ALTER TABLE "business_dna" ADD COLUMN IF NOT EXISTS "is_active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "business_dna" ADD COLUMN IF NOT EXISTS "version" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "business_dna" ADD COLUMN IF NOT EXISTS "last_optimized_at" timestamp;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'dna_performance_metrics_dna_id_business_dna_id_fk'
  ) THEN
    ALTER TABLE "dna_performance_metrics" ADD CONSTRAINT "dna_performance_metrics_dna_id_business_dna_id_fk" FOREIGN KEY ("dna_id") REFERENCES "public"."business_dna"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'dna_versions_dna_id_business_dna_id_fk'
  ) THEN
    ALTER TABLE "dna_versions" ADD CONSTRAINT "dna_versions_dna_id_business_dna_id_fk" FOREIGN KEY ("dna_id") REFERENCES "public"."business_dna"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'dna_versions_changed_by_profiles_id_fk'
  ) THEN
    ALTER TABLE "dna_versions" ADD CONSTRAINT "dna_versions_changed_by_profiles_id_fk" FOREIGN KEY ("changed_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'knowledge_base_dna_id_business_dna_id_fk'
  ) THEN
    ALTER TABLE "knowledge_base" ADD CONSTRAINT "knowledge_base_dna_id_business_dna_id_fk" FOREIGN KEY ("dna_id") REFERENCES "public"."business_dna"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "dna_metrics_dna_id_idx" ON "dna_performance_metrics" USING btree ("dna_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "dna_metrics_type_idx" ON "dna_performance_metrics" USING btree ("metric_type");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "dna_metrics_recorded_at_idx" ON "dna_performance_metrics" USING btree ("recorded_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "dna_versions_dna_id_idx" ON "dna_versions" USING btree ("dna_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "dna_versions_version_idx" ON "dna_versions" USING btree ("version");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "knowledge_base_dna_id_idx" ON "knowledge_base" USING btree ("dna_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "knowledge_base_category_idx" ON "knowledge_base" USING btree ("category");--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'dna_metrics_select_own'
  ) THEN
    CREATE POLICY "dna_metrics_select_own" ON "dna_performance_metrics" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("dna_performance_metrics"."dna_id" IN (
        SELECT bd.id FROM business_dna bd
        INNER JOIN locations l ON bd.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'dna_metrics_insert_own'
  ) THEN
    CREATE POLICY "dna_metrics_insert_own" ON "dna_performance_metrics" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("dna_performance_metrics"."dna_id" IN (
        SELECT bd.id FROM business_dna bd
        INNER JOIN locations l ON bd.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'dna_versions_select_own'
  ) THEN
    CREATE POLICY "dna_versions_select_own" ON "dna_versions" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("dna_versions"."dna_id" IN (
        SELECT bd.id FROM business_dna bd
        INNER JOIN locations l ON bd.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'dna_versions_insert_own'
  ) THEN
    CREATE POLICY "dna_versions_insert_own" ON "dna_versions" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("dna_versions"."dna_id" IN (
        SELECT bd.id FROM business_dna bd
        INNER JOIN locations l ON bd.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'knowledge_base_select_own'
  ) THEN
    CREATE POLICY "knowledge_base_select_own" ON "knowledge_base" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("knowledge_base"."dna_id" IN (
        SELECT bd.id FROM business_dna bd
        INNER JOIN locations l ON bd.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'knowledge_base_insert_own'
  ) THEN
    CREATE POLICY "knowledge_base_insert_own" ON "knowledge_base" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("knowledge_base"."dna_id" IN (
        SELECT bd.id FROM business_dna bd
        INNER JOIN locations l ON bd.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'knowledge_base_update_own'
  ) THEN
    CREATE POLICY "knowledge_base_update_own" ON "knowledge_base" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("knowledge_base"."dna_id" IN (
        SELECT bd.id FROM business_dna bd
        INNER JOIN locations l ON bd.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'knowledge_base_delete_own'
  ) THEN
    CREATE POLICY "knowledge_base_delete_own" ON "knowledge_base" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("knowledge_base"."dna_id" IN (
        SELECT bd.id FROM business_dna bd
        INNER JOIN locations l ON bd.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END $$;