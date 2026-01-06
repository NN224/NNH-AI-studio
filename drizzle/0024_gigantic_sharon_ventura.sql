CREATE TYPE "public"."notification_category" AS ENUM('negative_review', 'positive_review', 'rating_change', 'review_surge', 'competitor_action', 'prediction_alert', 'anomaly_detected', 'action_required', 'system');--> statement-breakpoint
CREATE TYPE "public"."notification_priority" AS ENUM('urgent', 'important', 'opportunity', 'info');--> statement-breakpoint
CREATE TABLE "notification_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"location_id" uuid,
	"in_app_enabled" boolean DEFAULT true NOT NULL,
	"email_enabled" boolean DEFAULT true NOT NULL,
	"urgent_enabled" boolean DEFAULT true NOT NULL,
	"important_enabled" boolean DEFAULT true NOT NULL,
	"opportunity_enabled" boolean DEFAULT true NOT NULL,
	"info_enabled" boolean DEFAULT false NOT NULL,
	"quiet_hours_enabled" boolean DEFAULT false NOT NULL,
	"quiet_hours_start" text DEFAULT '22:00',
	"quiet_hours_end" text DEFAULT '08:00',
	"daily_digest_enabled" boolean DEFAULT true NOT NULL,
	"daily_digest_time" text DEFAULT '09:00',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notification_preferences" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"location_id" uuid,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"priority" "notification_priority" NOT NULL,
	"category" "notification_category" NOT NULL,
	"action_url" text,
	"related_review_id" uuid,
	"related_action_id" uuid,
	"sent_via_in_app" boolean DEFAULT false NOT NULL,
	"sent_via_email" boolean DEFAULT false NOT NULL,
	"email_sent_at" timestamp,
	"is_read" boolean DEFAULT false NOT NULL,
	"read_at" timestamp,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notifications" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_related_review_id_reviews_id_fk" FOREIGN KEY ("related_review_id") REFERENCES "public"."reviews"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_related_action_id_agent_actions_id_fk" FOREIGN KEY ("related_action_id") REFERENCES "public"."agent_actions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notification_preferences_profile_location_idx" ON "notification_preferences" USING btree ("profile_id","location_id");--> statement-breakpoint
CREATE INDEX "notification_preferences_profile_id_idx" ON "notification_preferences" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "notifications_profile_id_idx" ON "notifications" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "notifications_location_id_idx" ON "notifications" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "notifications_is_read_idx" ON "notifications" USING btree ("is_read");--> statement-breakpoint
CREATE INDEX "notifications_priority_idx" ON "notifications" USING btree ("priority");--> statement-breakpoint
CREATE INDEX "notifications_created_at_idx" ON "notifications" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "notifications_profile_unread_idx" ON "notifications" USING btree ("profile_id","is_read");--> statement-breakpoint
CREATE POLICY "notification_preferences_select_own" ON "notification_preferences" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("notification_preferences"."profile_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "notification_preferences_insert_own" ON "notification_preferences" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("notification_preferences"."profile_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "notification_preferences_update_own" ON "notification_preferences" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("notification_preferences"."profile_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "notification_preferences_delete_own" ON "notification_preferences" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("notification_preferences"."profile_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "notifications_select_own" ON "notifications" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("notifications"."profile_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "notifications_insert_own" ON "notifications" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("notifications"."profile_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "notifications_update_own" ON "notifications" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("notifications"."profile_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "notifications_delete_own" ON "notifications" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("notifications"."profile_id" = auth.uid());