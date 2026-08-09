DROP INDEX "keywords_last_task_id_idx";--> statement-breakpoint
ALTER TABLE "keywords" DROP COLUMN "current_rank";--> statement-breakpoint
ALTER TABLE "keywords" DROP COLUMN "previous_rank";--> statement-breakpoint
ALTER TABLE "keywords" DROP COLUMN "last_check";--> statement-breakpoint
ALTER TABLE "keywords" DROP COLUMN "last_task_id";--> statement-breakpoint
ALTER TABLE "keywords" DROP COLUMN "task_status";--> statement-breakpoint
DROP TYPE "public"."keyword_task_status";