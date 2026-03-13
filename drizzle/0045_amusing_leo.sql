CREATE TABLE "review_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"location_id" uuid,
	"name" text NOT NULL,
	"description" text,
	"rating_min" integer DEFAULT 1 NOT NULL,
	"rating_max" integer DEFAULT 5 NOT NULL,
	"content" text NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"usage_count" integer DEFAULT 0 NOT NULL,
	"last_used_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "review_templates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "review_templates" ADD CONSTRAINT "review_templates_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_templates" ADD CONSTRAINT "review_templates_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "review_templates_profile_id_idx" ON "review_templates" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "review_templates_location_id_idx" ON "review_templates" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "review_templates_rating_range_idx" ON "review_templates" USING btree ("rating_min","rating_max");--> statement-breakpoint
CREATE INDEX "review_templates_is_active_idx" ON "review_templates" USING btree ("is_active");--> statement-breakpoint
CREATE POLICY "review_templates_select_own" ON "review_templates" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("review_templates"."profile_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "review_templates_insert_own" ON "review_templates" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("review_templates"."profile_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "review_templates_update_own" ON "review_templates" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("review_templates"."profile_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "review_templates_delete_own" ON "review_templates" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("review_templates"."profile_id" = auth.uid());