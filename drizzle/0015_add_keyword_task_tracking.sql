CREATE TYPE "public"."task_status" AS ENUM('pending', 'completed', 'failed');--> statement-breakpoint
ALTER TABLE "keywords" ADD COLUMN "last_task_id" text;--> statement-breakpoint
ALTER TABLE "keywords" ADD COLUMN "task_status" "task_status";