CREATE TABLE "notification_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"urgent_reviews" jsonb DEFAULT '["push", "email"]'::jsonb NOT NULL,
	"new_reviews" jsonb DEFAULT '["in-app"]'::jsonb NOT NULL,
	"daily_digest" boolean DEFAULT true NOT NULL,
	"digest_time" text DEFAULT '08:00' NOT NULL,
	"weekly_report" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "notification_settings_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "notification_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "review_drafts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"review_id" uuid NOT NULL,
	"location_id" uuid NOT NULL,
	"draft_reply" text NOT NULL,
	"confidence" numeric(5, 4),
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "review_drafts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "suggested_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"content" text NOT NULL,
	"image_url" text,
	"image_prompt" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"scheduled_for" date,
	"topic_type" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "suggested_posts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "user_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"preference_key" text NOT NULL,
	"preference_value" text NOT NULL,
	"confidence" numeric(5, 4),
	"learned_from_edits" integer DEFAULT 0 NOT NULL,
	"context" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_preferences" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "notification_settings" ADD CONSTRAINT "notification_settings_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_drafts" ADD CONSTRAINT "review_drafts_review_id_reviews_id_fk" FOREIGN KEY ("review_id") REFERENCES "public"."reviews"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_drafts" ADD CONSTRAINT "review_drafts_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suggested_posts" ADD CONSTRAINT "suggested_posts_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notification_settings_user_id_idx" ON "notification_settings" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "review_drafts_location_status_idx" ON "review_drafts" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "review_drafts_review_id_idx" ON "review_drafts" USING btree ("review_id");--> statement-breakpoint
CREATE INDEX "suggested_posts_location_status_idx" ON "suggested_posts" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "suggested_posts_scheduled_for_idx" ON "suggested_posts" USING btree ("scheduled_for");--> statement-breakpoint
CREATE INDEX "user_preferences_user_id_idx" ON "user_preferences" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_preferences_user_id_key_idx" ON "user_preferences" USING btree ("user_id","preference_key");--> statement-breakpoint
CREATE INDEX "user_preferences_confidence_idx" ON "user_preferences" USING btree ("confidence");--> statement-breakpoint
CREATE POLICY "notification_settings_select_own" ON "notification_settings" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("notification_settings"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "notification_settings_insert_own" ON "notification_settings" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("notification_settings"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "notification_settings_update_own" ON "notification_settings" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("notification_settings"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "notification_settings_delete_own" ON "notification_settings" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("notification_settings"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "review_drafts_select_own" ON "review_drafts" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("review_drafts"."location_id" IN (
          SELECT l.id FROM locations l
          INNER JOIN google_accounts ga ON l.account_id = ga.id
          WHERE ga.profile_id = auth.uid()
        ));--> statement-breakpoint
CREATE POLICY "review_drafts_insert_own" ON "review_drafts" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("review_drafts"."location_id" IN (
          SELECT l.id FROM locations l
          INNER JOIN google_accounts ga ON l.account_id = ga.id
          WHERE ga.profile_id = auth.uid()
        ));--> statement-breakpoint
CREATE POLICY "review_drafts_update_own" ON "review_drafts" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("review_drafts"."location_id" IN (
          SELECT l.id FROM locations l
          INNER JOIN google_accounts ga ON l.account_id = ga.id
          WHERE ga.profile_id = auth.uid()
        ));--> statement-breakpoint
CREATE POLICY "review_drafts_delete_own" ON "review_drafts" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("review_drafts"."location_id" IN (
          SELECT l.id FROM locations l
          INNER JOIN google_accounts ga ON l.account_id = ga.id
          WHERE ga.profile_id = auth.uid()
        ));--> statement-breakpoint
CREATE POLICY "suggested_posts_select_own" ON "suggested_posts" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("suggested_posts"."location_id" IN (
          SELECT l.id FROM locations l
          INNER JOIN google_accounts ga ON l.account_id = ga.id
          WHERE ga.profile_id = auth.uid()
        ));--> statement-breakpoint
CREATE POLICY "suggested_posts_insert_own" ON "suggested_posts" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("suggested_posts"."location_id" IN (
          SELECT l.id FROM locations l
          INNER JOIN google_accounts ga ON l.account_id = ga.id
          WHERE ga.profile_id = auth.uid()
        ));--> statement-breakpoint
CREATE POLICY "suggested_posts_update_own" ON "suggested_posts" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("suggested_posts"."location_id" IN (
          SELECT l.id FROM locations l
          INNER JOIN google_accounts ga ON l.account_id = ga.id
          WHERE ga.profile_id = auth.uid()
        ));--> statement-breakpoint
CREATE POLICY "suggested_posts_delete_own" ON "suggested_posts" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("suggested_posts"."location_id" IN (
          SELECT l.id FROM locations l
          INNER JOIN google_accounts ga ON l.account_id = ga.id
          WHERE ga.profile_id = auth.uid()
        ));--> statement-breakpoint
CREATE POLICY "user_preferences_select_own" ON "user_preferences" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("user_preferences"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "user_preferences_insert_own" ON "user_preferences" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("user_preferences"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "user_preferences_update_own" ON "user_preferences" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("user_preferences"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "user_preferences_delete_own" ON "user_preferences" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("user_preferences"."user_id" = auth.uid());