CREATE TABLE "competitor_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tracking_id" uuid NOT NULL,
	"rating" numeric(2, 1),
	"review_count" integer,
	"review_count_change" integer,
	"recent_reviews" jsonb,
	"rank_for_keywords" jsonb,
	"captured_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "competitor_snapshots" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "competitor_tracking" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"competitor_place_id" text NOT NULL,
	"competitor_name" text NOT NULL,
	"competitor_address" text,
	"competitor_category" text,
	"current_rating" numeric(2, 1),
	"current_review_count" integer,
	"track_reviews" boolean DEFAULT true,
	"track_rankings" boolean DEFAULT true,
	"is_active" boolean DEFAULT true,
	"added_at" timestamp DEFAULT now(),
	"last_checked_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "competitor_tracking" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "geo_grid_configs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"keyword_id" uuid NOT NULL,
	"grid_size" integer DEFAULT 5 NOT NULL,
	"radius_km" numeric(5, 2) DEFAULT '5.0' NOT NULL,
	"center_lat" numeric(10, 7) NOT NULL,
	"center_lng" numeric(10, 7) NOT NULL,
	"check_frequency" text DEFAULT 'weekly',
	"next_check_at" timestamp,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "geo_grid_configs_keyword_id_unique" UNIQUE("keyword_id")
);
--> statement-breakpoint
ALTER TABLE "geo_grid_configs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "geo_grid_results" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"config_id" uuid NOT NULL,
	"grid_size" integer NOT NULL,
	"total_points" integer NOT NULL,
	"points" jsonb NOT NULL,
	"avg_rank" numeric(5, 2),
	"median_rank" numeric(5, 2),
	"best_rank" integer,
	"worst_rank" integer,
	"top3_count" integer DEFAULT 0,
	"top3_percentage" numeric(5, 2),
	"top10_count" integer DEFAULT 0,
	"top10_percentage" numeric(5, 2),
	"not_ranking_count" integer DEFAULT 0,
	"coverage_score" integer,
	"prev_result_id" uuid,
	"rank_improved_count" integer DEFAULT 0,
	"rank_declined_count" integer DEFAULT 0,
	"coverage_change" numeric(5, 2),
	"checked_at" timestamp DEFAULT now(),
	"check_duration_ms" integer,
	"task_ids" text[],
	"credits_used" numeric(8, 4)
);
--> statement-breakpoint
ALTER TABLE "geo_grid_results" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "insight_conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"user_id" uuid,
	"user_message" text NOT NULL,
	"ai_response" text NOT NULL,
	"data_context" jsonb,
	"functions_called" jsonb,
	"was_helpful" boolean,
	"response_time_ms" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "insight_conversations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "insight_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"event_type" text NOT NULL,
	"event_category" text NOT NULL,
	"event_date" timestamp NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"impact_score" integer,
	"impact_metrics" jsonb,
	"source_type" text,
	"source_id" uuid,
	"metadata" jsonb,
	"is_significant" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "insight_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "insight_predictions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"metric_name" text NOT NULL,
	"target_keyword_id" uuid,
	"prediction_date" date NOT NULL,
	"predicted_value" numeric(10, 2) NOT NULL,
	"confidence_interval_low" numeric(10, 2),
	"confidence_interval_high" numeric(10, 2),
	"confidence_score" numeric(3, 2),
	"model_type" text DEFAULT 'linear_regression',
	"training_data_points" integer,
	"actual_value" numeric(10, 2),
	"prediction_error" numeric(10, 2),
	"is_warning" boolean DEFAULT false,
	"warning_message" text,
	"rescue_plan" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "insight_predictions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "location_performance_cache" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"period_start" timestamp NOT NULL,
	"period_end" timestamp NOT NULL,
	"metrics" jsonb NOT NULL,
	"total_views" integer,
	"total_actions" integer,
	"source" text DEFAULT 'google_api',
	"fetched_at" timestamp DEFAULT now(),
	"expires_at" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "location_performance_cache" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "report_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scheduled_report_id" uuid NOT NULL,
	"report_period_start" date NOT NULL,
	"report_period_end" date NOT NULL,
	"pdf_url" text,
	"pdf_size_bytes" integer,
	"sent_to" text[],
	"sent_at" timestamp,
	"delivery_status" text DEFAULT 'pending',
	"error_message" text,
	"opened_at" timestamp,
	"opened_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "report_history" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "scheduled_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"created_by" uuid,
	"frequency" text NOT NULL,
	"day_of_week" integer,
	"day_of_month" integer,
	"send_time" time DEFAULT '09:00:00',
	"timezone" text DEFAULT 'UTC',
	"recipients" text[] NOT NULL,
	"report_name" text,
	"include_sections" jsonb NOT NULL,
	"branding" jsonb,
	"is_active" boolean DEFAULT true,
	"last_sent_at" timestamp,
	"next_send_at" timestamp,
	"send_count" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "scheduled_reports" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "competitor_snapshots" ADD CONSTRAINT "competitor_snapshots_tracking_id_competitor_tracking_id_fk" FOREIGN KEY ("tracking_id") REFERENCES "public"."competitor_tracking"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "competitor_tracking" ADD CONSTRAINT "competitor_tracking_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geo_grid_configs" ADD CONSTRAINT "geo_grid_configs_keyword_id_keywords_id_fk" FOREIGN KEY ("keyword_id") REFERENCES "public"."keywords"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geo_grid_results" ADD CONSTRAINT "geo_grid_results_config_id_geo_grid_configs_id_fk" FOREIGN KEY ("config_id") REFERENCES "public"."geo_grid_configs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "insight_conversations" ADD CONSTRAINT "insight_conversations_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "insight_conversations" ADD CONSTRAINT "insight_conversations_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "insight_events" ADD CONSTRAINT "insight_events_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "insight_predictions" ADD CONSTRAINT "insight_predictions_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "insight_predictions" ADD CONSTRAINT "insight_predictions_target_keyword_id_keywords_id_fk" FOREIGN KEY ("target_keyword_id") REFERENCES "public"."keywords"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "location_performance_cache" ADD CONSTRAINT "location_performance_cache_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_history" ADD CONSTRAINT "report_history_scheduled_report_id_scheduled_reports_id_fk" FOREIGN KEY ("scheduled_report_id") REFERENCES "public"."scheduled_reports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduled_reports" ADD CONSTRAINT "scheduled_reports_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduled_reports" ADD CONSTRAINT "scheduled_reports_created_by_profiles_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_competitor_snapshots_tracking" ON "competitor_snapshots" USING btree ("tracking_id");--> statement-breakpoint
CREATE INDEX "idx_competitor_snapshots_date" ON "competitor_snapshots" USING btree ("captured_at");--> statement-breakpoint
CREATE INDEX "idx_competitor_tracking_location" ON "competitor_tracking" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "unique_competitor_per_location" ON "competitor_tracking" USING btree ("location_id","competitor_place_id");--> statement-breakpoint
CREATE INDEX "idx_competitor_tracking_active_location" ON "competitor_tracking" USING btree ("location_id") WHERE ("is_active" = true);--> statement-breakpoint
CREATE INDEX "idx_geo_grid_configs_keyword" ON "geo_grid_configs" USING btree ("keyword_id");--> statement-breakpoint
CREATE INDEX "idx_geo_grid_configs_active_keyword" ON "geo_grid_configs" USING btree ("keyword_id") WHERE ("is_active" = true);--> statement-breakpoint
CREATE INDEX "idx_grid_results_config" ON "geo_grid_results" USING btree ("config_id");--> statement-breakpoint
CREATE INDEX "idx_grid_results_checked" ON "geo_grid_results" USING btree ("checked_at");--> statement-breakpoint
CREATE INDEX "idx_conversations_location" ON "insight_conversations" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "idx_conversations_user" ON "insight_conversations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_events_location" ON "insight_events" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "idx_events_date" ON "insight_events" USING btree ("event_date");--> statement-breakpoint
CREATE INDEX "idx_events_type" ON "insight_events" USING btree ("event_type");--> statement-breakpoint
CREATE INDEX "idx_events_significant" ON "insight_events" USING btree ("location_id","is_significant");--> statement-breakpoint
CREATE INDEX "idx_predictions_location" ON "insight_predictions" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "idx_predictions_date" ON "insight_predictions" USING btree ("prediction_date");--> statement-breakpoint
CREATE INDEX "idx_predictions_warning" ON "insight_predictions" USING btree ("location_id","is_warning");--> statement-breakpoint
CREATE INDEX "idx_perf_cache_location" ON "location_performance_cache" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "idx_perf_cache_expires" ON "location_performance_cache" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "idx_perf_cache_period" ON "location_performance_cache" USING btree ("period_start","period_end");--> statement-breakpoint
CREATE UNIQUE INDEX "unique_perf_period" ON "location_performance_cache" USING btree ("location_id","period_start","period_end");--> statement-breakpoint
CREATE INDEX "idx_report_history_scheduled" ON "report_history" USING btree ("scheduled_report_id");--> statement-breakpoint
CREATE INDEX "idx_report_history_sent" ON "report_history" USING btree ("sent_at");--> statement-breakpoint
CREATE INDEX "idx_reports_location" ON "scheduled_reports" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "idx_reports_next_send" ON "scheduled_reports" USING btree ("next_send_at");--> statement-breakpoint
CREATE INDEX "idx_reports_active_location" ON "scheduled_reports" USING btree ("location_id") WHERE ("is_active" = true);--> statement-breakpoint
CREATE POLICY "competitor_snapshots_select_own" ON "competitor_snapshots" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("competitor_snapshots"."tracking_id" IN (
        SELECT ct.id FROM competitor_tracking ct
        JOIN locations l ON ct.location_id = l.id
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "competitor_tracking_select_own" ON "competitor_tracking" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("competitor_tracking"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "competitor_tracking_insert_own" ON "competitor_tracking" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("competitor_tracking"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "competitor_tracking_delete_own" ON "competitor_tracking" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("competitor_tracking"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "competitor_tracking_update_own" ON "competitor_tracking" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("competitor_tracking"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )) WITH CHECK ("competitor_tracking"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "geo_grid_configs_select_own" ON "geo_grid_configs" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("geo_grid_configs"."keyword_id" IN (
        SELECT k.id FROM keywords k
        JOIN locations l ON k.location_id = l.id
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "geo_grid_configs_insert_own" ON "geo_grid_configs" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("geo_grid_configs"."keyword_id" IN (
        SELECT k.id FROM keywords k
        JOIN locations l ON k.location_id = l.id
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "geo_grid_configs_update_own" ON "geo_grid_configs" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("geo_grid_configs"."keyword_id" IN (
        SELECT k.id FROM keywords k
        JOIN locations l ON k.location_id = l.id
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "geo_grid_configs_delete_own" ON "geo_grid_configs" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("geo_grid_configs"."keyword_id" IN (
        SELECT k.id FROM keywords k
        JOIN locations l ON k.location_id = l.id
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "geo_grid_results_select_own" ON "geo_grid_results" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("geo_grid_results"."config_id" IN (
        SELECT gc.id FROM geo_grid_configs gc
        JOIN keywords k ON gc.keyword_id = k.id
        JOIN locations l ON k.location_id = l.id
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "insight_conversations_select_own" ON "insight_conversations" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("insight_conversations"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "insight_conversations_insert_own" ON "insight_conversations" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("insight_conversations"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "insight_events_select_own" ON "insight_events" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("insight_events"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "insight_predictions_select_own" ON "insight_predictions" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("insight_predictions"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "perf_cache_select_own" ON "location_performance_cache" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("location_performance_cache"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "report_history_select_own" ON "report_history" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("report_history"."scheduled_report_id" IN (
        SELECT sr.id FROM scheduled_reports sr
        JOIN locations l ON sr.location_id = l.id
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "scheduled_reports_select_own" ON "scheduled_reports" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("scheduled_reports"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "scheduled_reports_insert_own" ON "scheduled_reports" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("scheduled_reports"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "scheduled_reports_update_own" ON "scheduled_reports" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("scheduled_reports"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "scheduled_reports_delete_own" ON "scheduled_reports" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("scheduled_reports"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
