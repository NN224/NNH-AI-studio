ALTER TABLE "locations" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "website_url" text;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "regular_hours" jsonb;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "social_profiles" jsonb;