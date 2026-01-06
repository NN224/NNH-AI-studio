CREATE TYPE "public"."review_pattern_type" AS ENUM('complaint', 'praise', 'question', 'suggestion');--> statement-breakpoint
CREATE TYPE "public"."review_priority" AS ENUM('urgent', 'high', 'normal', 'low');--> statement-breakpoint
CREATE TYPE "public"."ticket_category" AS ENUM('service', 'product', 'staff', 'facility', 'pricing', 'other');--> statement-breakpoint
CREATE TYPE "public"."ticket_priority" AS ENUM('urgent', 'high', 'medium', 'low');--> statement-breakpoint
CREATE TYPE "public"."ticket_status" AS ENUM('open', 'in_progress', 'resolved', 'closed');--> statement-breakpoint
CREATE TABLE "internal_tickets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"review_id" uuid,
	"pattern_id" uuid,
	"title" text NOT NULL,
	"description" text,
	"category" "ticket_category",
	"priority" "ticket_priority" DEFAULT 'medium' NOT NULL,
	"status" "ticket_status" DEFAULT 'open' NOT NULL,
	"suggested_action" text,
	"root_cause" text,
	"assigned_to" text,
	"resolved_at" timestamp,
	"resolution_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "internal_tickets" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "review_patterns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"pattern_type" "review_pattern_type" NOT NULL,
	"topic" text NOT NULL,
	"occurrence_count" integer DEFAULT 1 NOT NULL,
	"review_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"sample_quotes" jsonb DEFAULT '[]'::jsonb,
	"embedding" vector(768),
	"severity" text,
	"is_addressed" boolean DEFAULT false NOT NULL,
	"addressed_at" timestamp,
	"resolution_notes" text,
	"first_seen_at" timestamp DEFAULT now() NOT NULL,
	"last_seen_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "review_patterns" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "sentiment_analysis" jsonb;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "issue_categories" text[];--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "priority" "review_priority" DEFAULT 'normal';--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "analyzed_at" timestamp;--> statement-breakpoint
ALTER TABLE "internal_tickets" ADD CONSTRAINT "internal_tickets_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "internal_tickets" ADD CONSTRAINT "internal_tickets_review_id_reviews_id_fk" FOREIGN KEY ("review_id") REFERENCES "public"."reviews"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "internal_tickets" ADD CONSTRAINT "internal_tickets_pattern_id_review_patterns_id_fk" FOREIGN KEY ("pattern_id") REFERENCES "public"."review_patterns"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_patterns" ADD CONSTRAINT "review_patterns_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "internal_tickets_location_id_idx" ON "internal_tickets" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "internal_tickets_review_id_idx" ON "internal_tickets" USING btree ("review_id");--> statement-breakpoint
CREATE INDEX "internal_tickets_priority_idx" ON "internal_tickets" USING btree ("priority");--> statement-breakpoint
CREATE INDEX "internal_tickets_status_idx" ON "internal_tickets" USING btree ("status");--> statement-breakpoint
CREATE INDEX "internal_tickets_location_status_priority_idx" ON "internal_tickets" USING btree ("location_id","status","priority");--> statement-breakpoint
CREATE INDEX "review_patterns_location_id_idx" ON "review_patterns" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "review_patterns_pattern_type_idx" ON "review_patterns" USING btree ("pattern_type");--> statement-breakpoint
CREATE INDEX "review_patterns_topic_idx" ON "review_patterns" USING btree ("topic");--> statement-breakpoint
CREATE INDEX "review_patterns_is_addressed_idx" ON "review_patterns" USING btree ("is_addressed");--> statement-breakpoint
CREATE INDEX "review_patterns_location_type_addressed_idx" ON "review_patterns" USING btree ("location_id","pattern_type","is_addressed");--> statement-breakpoint
CREATE INDEX "reviews_priority_idx" ON "reviews" USING btree ("priority");--> statement-breakpoint
CREATE POLICY "internal_tickets_select_own" ON "internal_tickets" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("internal_tickets"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "internal_tickets_insert_own" ON "internal_tickets" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("internal_tickets"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "internal_tickets_update_own" ON "internal_tickets" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("internal_tickets"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "internal_tickets_delete_own" ON "internal_tickets" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("internal_tickets"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "review_patterns_select_own" ON "review_patterns" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("review_patterns"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "review_patterns_insert_own" ON "review_patterns" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("review_patterns"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "review_patterns_update_own" ON "review_patterns" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("review_patterns"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "review_patterns_delete_own" ON "review_patterns" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("review_patterns"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));