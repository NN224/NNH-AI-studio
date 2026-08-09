DROP POLICY "geo_grid_configs_select_own" ON "geo_grid_configs" CASCADE;--> statement-breakpoint
DROP POLICY "geo_grid_configs_insert_own" ON "geo_grid_configs" CASCADE;--> statement-breakpoint
DROP POLICY "geo_grid_configs_update_own" ON "geo_grid_configs" CASCADE;--> statement-breakpoint
DROP POLICY "geo_grid_configs_delete_own" ON "geo_grid_configs" CASCADE;--> statement-breakpoint
DROP TABLE "geo_grid_configs" CASCADE;--> statement-breakpoint
DROP POLICY "geo_grid_results_select_own" ON "geo_grid_results" CASCADE;--> statement-breakpoint
DROP TABLE "geo_grid_results" CASCADE;--> statement-breakpoint
DROP POLICY "rank_history_select_own" ON "rank_history" CASCADE;--> statement-breakpoint
DROP POLICY "rank_history_insert_own" ON "rank_history" CASCADE;--> statement-breakpoint
DROP POLICY "rank_history_update_own" ON "rank_history" CASCADE;--> statement-breakpoint
DROP POLICY "rank_history_delete_own" ON "rank_history" CASCADE;--> statement-breakpoint
DROP TABLE "rank_history" CASCADE;