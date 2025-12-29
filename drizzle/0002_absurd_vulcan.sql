CREATE TABLE IF NOT EXISTS "google_categories" (
	"name" text PRIMARY KEY NOT NULL,
	"display_name" text NOT NULL,
	"region_code" text NOT NULL,
	"language_code" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint

ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "primary_category_id" text;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "additional_categories" jsonb;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "service_area" jsonb;--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "categories_region_lang_idx" ON "google_categories" USING btree ("region_code","language_code");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "categories_display_name_idx" ON "google_categories" USING btree ("display_name");