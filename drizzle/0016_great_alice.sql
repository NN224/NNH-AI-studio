CREATE TYPE "public"."keyword_task_status" AS ENUM('pending', 'completed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."post_state" AS ENUM('PROCESSING', 'LIVE', 'SCHEDULED', 'EXPIRED', 'REJECTED');--> statement-breakpoint
CREATE TYPE "public"."post_topic_type" AS ENUM('STANDARD', 'EVENT', 'OFFER', 'ALERT');--> statement-breakpoint
CREATE TABLE "posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"google_post_id" text,
	"summary" text NOT NULL,
	"topic_type" "post_topic_type" DEFAULT 'STANDARD' NOT NULL,
	"call_to_action" jsonb,
	"event" jsonb,
	"offer" jsonb,
	"media_items" jsonb DEFAULT '[]'::jsonb,
	"state" "post_state" DEFAULT 'PROCESSING' NOT NULL,
	"search_url" text,
	"scheduled_at" timestamp,
	"published_at" timestamp,
	"expires_at" timestamp,
	"view_count" integer DEFAULT 0,
	"click_count" integer DEFAULT 0,
	"error_message" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "posts_google_post_id_unique" UNIQUE("google_post_id")
);
--> statement-breakpoint
ALTER TABLE "posts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "keywords" ALTER COLUMN "task_status" SET DATA TYPE "public"."keyword_task_status" USING "task_status"::text::"public"."keyword_task_status";--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "posts_location_id_idx" ON "posts" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "posts_state_idx" ON "posts" USING btree ("state");--> statement-breakpoint
CREATE INDEX "posts_topic_type_idx" ON "posts" USING btree ("topic_type");--> statement-breakpoint
CREATE INDEX "posts_scheduled_at_idx" ON "posts" USING btree ("scheduled_at");--> statement-breakpoint
CREATE INDEX "posts_created_at_idx" ON "posts" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "keywords_last_task_id_idx" ON "keywords" USING btree ("last_task_id");--> statement-breakpoint
CREATE POLICY "posts_select_own" ON "posts" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("posts"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "posts_insert_own" ON "posts" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("posts"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "posts_update_own" ON "posts" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("posts"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "posts_delete_own" ON "posts" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("posts"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
DROP TYPE "public"."task_status";