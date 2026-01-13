CREATE TABLE "briefing_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"briefing_type" text DEFAULT 'daily_overview' NOT NULL,
	"summary" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "briefing_history" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "briefing_history" ADD CONSTRAINT "briefing_history_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "briefing_history" ADD CONSTRAINT "briefing_history_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "briefing_history_location_user_idx" ON "briefing_history" USING btree ("location_id","user_id","created_at");--> statement-breakpoint
CREATE INDEX "briefing_history_user_idx" ON "briefing_history" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE POLICY "briefing_history_select_own" ON "briefing_history" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("briefing_history"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "briefing_history_insert_own" ON "briefing_history" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("briefing_history"."user_id" = auth.uid());