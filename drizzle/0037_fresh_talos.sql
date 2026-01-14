ALTER TABLE "knowledge_base" ADD COLUMN "fts" "tsvector";--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "supabase_logo_url" text;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "supabase_cover_url" text;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "supabase_url" text;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "fts" "tsvector";--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "fts" "tsvector";