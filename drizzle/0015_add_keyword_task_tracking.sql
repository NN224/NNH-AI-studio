CREATE TYPE "public"."keyword_task_status" AS ENUM('pending', 'completed', 'failed');--> statement-breakpoint
ALTER TABLE "keywords" ADD COLUMN "last_task_id" text;--> statement-breakpoint
ALTER TABLE "keywords" ADD COLUMN "task_status" "keyword_task_status";--> statement-breakpoint
CREATE INDEX "keywords_last_task_id_idx" ON "keywords" USING btree ("last_task_id");

