ALTER TABLE "business_dna" ADD COLUMN IF NOT EXISTS "customized_at" timestamp;
ALTER TABLE "knowledge_base" ADD COLUMN IF NOT EXISTS "source" text NOT NULL DEFAULT 'auto';
UPDATE "knowledge_base" SET "source" = 'manual';
-- Owners who saved Brand DNA before this column existed: every owner save
-- writes a dna_versions row (background jobs never do).
UPDATE "business_dna" SET "customized_at" = "updated_at" WHERE "customized_at" IS NULL AND "id" IN (SELECT DISTINCT "dna_id" FROM "dna_versions");
