-- Phase 1: Review Templates Upgrade
-- Adds: Multi-lingual Spintax, Sentiment Routing

-- Step 1: Create target_sentiment enum
CREATE TYPE "public"."target_sentiment" AS ENUM('positive', 'negative', 'neutral', 'all');--> statement-breakpoint

-- Step 2: Rename rating columns
ALTER TABLE "review_templates" RENAME COLUMN "rating_min" TO "min_rating";--> statement-breakpoint
ALTER TABLE "review_templates" RENAME COLUMN "rating_max" TO "max_rating";--> statement-breakpoint

-- Step 3: Drop old index (will recreate with new column names)
DROP INDEX IF EXISTS "review_templates_rating_range_idx";--> statement-breakpoint

-- Step 4: Add temporary column for JSONB content
ALTER TABLE "review_templates" ADD COLUMN "content_new" jsonb;--> statement-breakpoint

-- Step 5: Migrate existing text content to JSONB format
-- Each existing text becomes { "en": [original_text] }
UPDATE "review_templates"
SET "content_new" = jsonb_build_object('en', jsonb_build_array("content"))
WHERE "content" IS NOT NULL;--> statement-breakpoint

-- Step 6: Drop old text column
ALTER TABLE "review_templates" DROP COLUMN "content";--> statement-breakpoint

-- Step 7: Rename new column to content
ALTER TABLE "review_templates" RENAME COLUMN "content_new" TO "content";--> statement-breakpoint

-- Step 8: Set NOT NULL constraint
ALTER TABLE "review_templates" ALTER COLUMN "content" SET NOT NULL;--> statement-breakpoint

-- Step 9: Add target_sentiment column
ALTER TABLE "review_templates" ADD COLUMN "target_sentiment" "target_sentiment" DEFAULT 'all' NOT NULL;--> statement-breakpoint

-- Step 10: Create new indexes
CREATE INDEX "review_templates_sentiment_idx" ON "review_templates" USING btree ("target_sentiment");--> statement-breakpoint
CREATE INDEX "review_templates_rating_range_idx" ON "review_templates" USING btree ("min_rating","max_rating");
