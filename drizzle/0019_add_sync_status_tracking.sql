CREATE TYPE "public"."sync_status" AS ENUM('success', 'failed', 'partial', 'in_progress');--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "last_sync_status" "sync_status";--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "last_sync_error" text;--> statement-breakpoint
CREATE INDEX "locations_last_sync_status_idx" ON "locations" USING btree ("last_sync_status");