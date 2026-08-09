DROP POLICY "competitor_changes_select_own" ON "competitor_changes" CASCADE;--> statement-breakpoint
DROP POLICY "competitor_changes_insert_own" ON "competitor_changes" CASCADE;--> statement-breakpoint
DROP POLICY "competitor_changes_update_own" ON "competitor_changes" CASCADE;--> statement-breakpoint
DROP POLICY "competitor_changes_delete_own" ON "competitor_changes" CASCADE;--> statement-breakpoint
DROP TABLE "competitor_changes" CASCADE;--> statement-breakpoint
DROP POLICY "competitor_insights_select_own" ON "competitor_insights" CASCADE;--> statement-breakpoint
DROP POLICY "competitor_insights_insert_own" ON "competitor_insights" CASCADE;--> statement-breakpoint
DROP POLICY "competitor_insights_update_own" ON "competitor_insights" CASCADE;--> statement-breakpoint
DROP POLICY "competitor_insights_delete_own" ON "competitor_insights" CASCADE;--> statement-breakpoint
DROP TABLE "competitor_insights" CASCADE;--> statement-breakpoint
DROP POLICY "competitor_snapshots_select_own" ON "competitor_snapshots" CASCADE;--> statement-breakpoint
DROP TABLE "competitor_snapshots" CASCADE;--> statement-breakpoint
DROP POLICY "competitor_tracking_select_own" ON "competitor_tracking" CASCADE;--> statement-breakpoint
DROP POLICY "competitor_tracking_insert_own" ON "competitor_tracking" CASCADE;--> statement-breakpoint
DROP POLICY "competitor_tracking_update_own" ON "competitor_tracking" CASCADE;--> statement-breakpoint
DROP POLICY "competitor_tracking_delete_own" ON "competitor_tracking" CASCADE;--> statement-breakpoint
DROP TABLE "competitor_tracking" CASCADE;--> statement-breakpoint
DROP POLICY "competitors_select_own" ON "competitors" CASCADE;--> statement-breakpoint
DROP POLICY "competitors_insert_own" ON "competitors" CASCADE;--> statement-breakpoint
DROP POLICY "competitors_update_own" ON "competitors" CASCADE;--> statement-breakpoint
DROP POLICY "competitors_delete_own" ON "competitors" CASCADE;--> statement-breakpoint
DROP TABLE "competitors" CASCADE;--> statement-breakpoint
DROP TYPE "public"."competitor_change_type";--> statement-breakpoint
DROP TYPE "public"."competitor_insight_type";