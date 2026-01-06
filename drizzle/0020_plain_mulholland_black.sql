CREATE TYPE "public"."memory_source" AS ENUM('explicit', 'inferred', 'observed');--> statement-breakpoint
CREATE TYPE "public"."memory_type" AS ENUM('preference', 'decision', 'pattern', 'insight');--> statement-breakpoint
CREATE TABLE "business_memory" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"memory_type" "memory_type" NOT NULL,
	"key" text NOT NULL,
	"value" jsonb NOT NULL,
	"confidence" real DEFAULT 0.8 NOT NULL,
	"source_type" "memory_source" DEFAULT 'observed' NOT NULL,
	"source_interaction_id" uuid,
	"usage_count" integer DEFAULT 0 NOT NULL,
	"last_used_at" timestamp,
	"embedding" vector(768),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "business_memory" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "business_memory" ADD CONSTRAINT "business_memory_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_memory" ADD CONSTRAINT "business_memory_source_interaction_id_agent_interactions_id_fk" FOREIGN KEY ("source_interaction_id") REFERENCES "public"."agent_interactions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "business_memory_location_key_unique" ON "business_memory" USING btree ("location_id","key");--> statement-breakpoint
CREATE INDEX "business_memory_location_type_idx" ON "business_memory" USING btree ("location_id","memory_type");--> statement-breakpoint
CREATE INDEX "business_memory_usage_count_idx" ON "business_memory" USING btree ("usage_count");--> statement-breakpoint
CREATE INDEX "business_memory_last_used_at_idx" ON "business_memory" USING btree ("last_used_at");--> statement-breakpoint
CREATE POLICY "business_memory_select_own" ON "business_memory" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("business_memory"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "business_memory_insert_own" ON "business_memory" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("business_memory"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "business_memory_update_own" ON "business_memory" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("business_memory"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "business_memory_delete_own" ON "business_memory" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("business_memory"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));