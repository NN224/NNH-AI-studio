CREATE TABLE "post_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid,
	"profile_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"icon" text DEFAULT '📝',
	"topic_type" "post_topic_type" DEFAULT 'STANDARD' NOT NULL,
	"summary" text,
	"cta_type" text,
	"cta_url" text,
	"event_title" text,
	"event_duration" integer,
	"offer_coupon_code" text,
	"offer_terms" text,
	"offer_redeem_url" text,
	"ai_tone" text,
	"usage_count" integer DEFAULT 0,
	"last_used_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "post_templates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "post_templates" ADD CONSTRAINT "post_templates_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_templates" ADD CONSTRAINT "post_templates_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "post_templates_profile_id_idx" ON "post_templates" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "post_templates_location_id_idx" ON "post_templates" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "post_templates_topic_type_idx" ON "post_templates" USING btree ("topic_type");--> statement-breakpoint
CREATE POLICY "post_templates_select_own" ON "post_templates" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("post_templates"."profile_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "post_templates_insert_own" ON "post_templates" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("post_templates"."profile_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "post_templates_update_own" ON "post_templates" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("post_templates"."profile_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "post_templates_delete_own" ON "post_templates" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("post_templates"."profile_id" = auth.uid());