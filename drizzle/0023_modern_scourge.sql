CREATE TYPE "public"."competitor_change_type" AS ENUM('rating_change', 'review_count_change', 'new_photos', 'hours_change', 'new_offer', 'price_change', 'new_service', 'closed_temporarily', 'closed_permanently');--> statement-breakpoint
CREATE TYPE "public"."competitor_insight_type" AS ENUM('response_pattern', 'pricing_trend', 'service_gap', 'strength', 'weakness', 'opportunity', 'threat');--> statement-breakpoint
CREATE TYPE "public"."metric_type" AS ENUM('daily_rating', 'daily_reviews', 'sentiment_score', 'response_rate', 'response_time');--> statement-breakpoint
CREATE TYPE "public"."prediction_timeframe" AS ENUM('7d', '14d', '30d', '60d', '90d');--> statement-breakpoint
CREATE TYPE "public"."prediction_type" AS ENUM('rating_drop', 'rating_rise', 'review_surge', 'review_decline', 'negative_trend', 'positive_trend', 'seasonal_pattern');--> statement-breakpoint
CREATE TABLE "competitor_changes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"competitor_id" uuid NOT NULL,
	"location_id" uuid NOT NULL,
	"change_type" "competitor_change_type" NOT NULL,
	"previous_value" jsonb,
	"new_value" jsonb,
	"change_magnitude" real,
	"is_opportunity" boolean DEFAULT false,
	"is_threat" boolean DEFAULT false,
	"suggested_response" text,
	"is_reviewed" boolean DEFAULT false NOT NULL,
	"reviewed_at" timestamp,
	"reviewed_by" uuid,
	"detected_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "competitor_changes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "competitor_insights" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"competitor_id" uuid,
	"insight_type" "competitor_insight_type" NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"suggested_actions" jsonb DEFAULT '[]'::jsonb,
	"supporting_data" jsonb,
	"confidence" real DEFAULT 0.8,
	"is_active" boolean DEFAULT true NOT NULL,
	"is_acted_upon" boolean DEFAULT false,
	"acted_upon_at" timestamp,
	"generated_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "competitor_insights" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "competitors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"name" text NOT NULL,
	"google_place_id" text,
	"address" text,
	"phone" text,
	"website" text,
	"current_rating" real,
	"current_review_count" integer,
	"price_level" integer,
	"business_status" text,
	"last_snapshot" jsonb,
	"is_active" boolean DEFAULT true NOT NULL,
	"tracking_priority" text DEFAULT 'normal',
	"last_sync_at" timestamp,
	"sync_error" text,
	"added_by" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "competitors" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "historical_metrics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"metric_type" "metric_type" NOT NULL,
	"metric_value" real NOT NULL,
	"recorded_date" timestamp NOT NULL,
	"breakdown" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "historical_metrics" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "predictions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"prediction_type" "prediction_type" NOT NULL,
	"predicted_value" real,
	"current_value" real,
	"probability" real NOT NULL,
	"timeframe" "prediction_timeframe" NOT NULL,
	"target_date" timestamp NOT NULL,
	"factors" jsonb DEFAULT '[]'::jsonb,
	"suggested_actions" jsonb DEFAULT '[]'::jsonb,
	"actual_value" real,
	"was_accurate" boolean,
	"accuracy_score" real,
	"evaluated_at" timestamp,
	"is_active" boolean DEFAULT true NOT NULL,
	"dismissed_at" timestamp,
	"dismissed_by" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "predictions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "competitor_changes" ADD CONSTRAINT "competitor_changes_competitor_id_competitors_id_fk" FOREIGN KEY ("competitor_id") REFERENCES "public"."competitors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "competitor_changes" ADD CONSTRAINT "competitor_changes_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "competitor_changes" ADD CONSTRAINT "competitor_changes_reviewed_by_profiles_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "competitor_insights" ADD CONSTRAINT "competitor_insights_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "competitor_insights" ADD CONSTRAINT "competitor_insights_competitor_id_competitors_id_fk" FOREIGN KEY ("competitor_id") REFERENCES "public"."competitors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "competitors" ADD CONSTRAINT "competitors_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "competitors" ADD CONSTRAINT "competitors_added_by_profiles_id_fk" FOREIGN KEY ("added_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "historical_metrics" ADD CONSTRAINT "historical_metrics_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "predictions" ADD CONSTRAINT "predictions_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "predictions" ADD CONSTRAINT "predictions_dismissed_by_profiles_id_fk" FOREIGN KEY ("dismissed_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "competitor_changes_competitor_id_idx" ON "competitor_changes" USING btree ("competitor_id");--> statement-breakpoint
CREATE INDEX "competitor_changes_location_id_idx" ON "competitor_changes" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "competitor_changes_change_type_idx" ON "competitor_changes" USING btree ("change_type");--> statement-breakpoint
CREATE INDEX "competitor_changes_detected_at_idx" ON "competitor_changes" USING btree ("detected_at");--> statement-breakpoint
CREATE INDEX "competitor_changes_is_reviewed_idx" ON "competitor_changes" USING btree ("is_reviewed");--> statement-breakpoint
CREATE INDEX "competitor_insights_location_id_idx" ON "competitor_insights" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "competitor_insights_competitor_id_idx" ON "competitor_insights" USING btree ("competitor_id");--> statement-breakpoint
CREATE INDEX "competitor_insights_insight_type_idx" ON "competitor_insights" USING btree ("insight_type");--> statement-breakpoint
CREATE INDEX "competitor_insights_is_active_idx" ON "competitor_insights" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "competitors_location_id_idx" ON "competitors" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "competitors_google_place_id_idx" ON "competitors" USING btree ("google_place_id");--> statement-breakpoint
CREATE INDEX "competitors_is_active_idx" ON "competitors" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "competitors_location_active_idx" ON "competitors" USING btree ("location_id","is_active");--> statement-breakpoint
CREATE INDEX "historical_metrics_location_id_idx" ON "historical_metrics" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "historical_metrics_metric_type_idx" ON "historical_metrics" USING btree ("metric_type");--> statement-breakpoint
CREATE INDEX "historical_metrics_recorded_date_idx" ON "historical_metrics" USING btree ("recorded_date");--> statement-breakpoint
CREATE INDEX "historical_metrics_location_date_idx" ON "historical_metrics" USING btree ("location_id","recorded_date");--> statement-breakpoint
CREATE INDEX "predictions_location_id_idx" ON "predictions" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "predictions_prediction_type_idx" ON "predictions" USING btree ("prediction_type");--> statement-breakpoint
CREATE INDEX "predictions_target_date_idx" ON "predictions" USING btree ("target_date");--> statement-breakpoint
CREATE INDEX "predictions_is_active_idx" ON "predictions" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "predictions_location_active_idx" ON "predictions" USING btree ("location_id","is_active");--> statement-breakpoint
CREATE POLICY "competitor_changes_select_own" ON "competitor_changes" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("competitor_changes"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "competitor_changes_insert_own" ON "competitor_changes" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("competitor_changes"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "competitor_changes_update_own" ON "competitor_changes" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("competitor_changes"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "competitor_changes_delete_own" ON "competitor_changes" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("competitor_changes"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "competitor_insights_select_own" ON "competitor_insights" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("competitor_insights"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "competitor_insights_insert_own" ON "competitor_insights" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("competitor_insights"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "competitor_insights_update_own" ON "competitor_insights" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("competitor_insights"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "competitor_insights_delete_own" ON "competitor_insights" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("competitor_insights"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "competitors_select_own" ON "competitors" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("competitors"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "competitors_insert_own" ON "competitors" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("competitors"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "competitors_update_own" ON "competitors" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("competitors"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "competitors_delete_own" ON "competitors" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("competitors"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "historical_metrics_select_own" ON "historical_metrics" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("historical_metrics"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "historical_metrics_insert_own" ON "historical_metrics" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("historical_metrics"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "historical_metrics_delete_own" ON "historical_metrics" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("historical_metrics"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "predictions_select_own" ON "predictions" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("predictions"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "predictions_insert_own" ON "predictions" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("predictions"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "predictions_update_own" ON "predictions" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("predictions"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "predictions_delete_own" ON "predictions" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("predictions"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));