CREATE TABLE "improvement_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"topic" text NOT NULL,
	"completed_steps" jsonb DEFAULT '[]'::jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "improvement_plans" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "improvement_plans" ADD CONSTRAINT "improvement_plans_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "improvement_plans_location_topic_idx" ON "improvement_plans" USING btree ("location_id","topic");--> statement-breakpoint
CREATE POLICY "improvement_plans_select_own" ON "improvement_plans" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("improvement_plans"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "improvement_plans_insert_own" ON "improvement_plans" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("improvement_plans"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "improvement_plans_update_own" ON "improvement_plans" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("improvement_plans"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "improvement_plans_delete_own" ON "improvement_plans" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("improvement_plans"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));