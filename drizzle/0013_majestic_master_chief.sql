CREATE TABLE "learned_patterns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"question_pattern" text NOT NULL,
	"question_embedding" vector(768),
	"good_answer" text NOT NULL,
	"tools_used" jsonb DEFAULT '[]'::jsonb,
	"success_count" integer DEFAULT 1 NOT NULL,
	"last_used_at" timestamp DEFAULT now() NOT NULL,
	"source_type" text DEFAULT 'thumbs_up' NOT NULL,
	"source_chat_id" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "learned_patterns" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "learned_patterns" ADD CONSTRAINT "learned_patterns_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learned_patterns" ADD CONSTRAINT "learned_patterns_source_chat_id_chats_id_fk" FOREIGN KEY ("source_chat_id") REFERENCES "public"."chats"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "learned_patterns_location_id_idx" ON "learned_patterns" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "learned_patterns_last_used_at_idx" ON "learned_patterns" USING btree ("last_used_at");--> statement-breakpoint
CREATE INDEX "learned_patterns_success_count_idx" ON "learned_patterns" USING btree ("success_count");--> statement-breakpoint
CREATE POLICY "learned_patterns_select_own" ON "learned_patterns" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("learned_patterns"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "learned_patterns_insert_own" ON "learned_patterns" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("learned_patterns"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "learned_patterns_update_own" ON "learned_patterns" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("learned_patterns"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "learned_patterns_delete_own" ON "learned_patterns" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("learned_patterns"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));