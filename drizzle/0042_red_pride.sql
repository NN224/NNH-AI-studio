CREATE POLICY "competitor_tracking_update_own" ON "competitor_tracking" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("competitor_tracking"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )) WITH CHECK ("competitor_tracking"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "competitor_snapshots_select_own" ON "competitor_snapshots" TO authenticated USING ("competitor_snapshots"."tracking_id" IN (
        SELECT ct.id FROM competitor_tracking ct
        JOIN locations l ON ct.location_id = l.id
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "competitor_tracking_select_own" ON "competitor_tracking" TO authenticated USING ("competitor_tracking"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "competitor_tracking_insert_own" ON "competitor_tracking" TO authenticated WITH CHECK ("competitor_tracking"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "competitor_tracking_delete_own" ON "competitor_tracking" TO authenticated USING ("competitor_tracking"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "geo_grid_configs_select_own" ON "geo_grid_configs" TO authenticated USING ("geo_grid_configs"."keyword_id" IN (
        SELECT k.id FROM keywords k
        JOIN locations l ON k.location_id = l.id
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "geo_grid_configs_insert_own" ON "geo_grid_configs" TO authenticated WITH CHECK ("geo_grid_configs"."keyword_id" IN (
        SELECT k.id FROM keywords k
        JOIN locations l ON k.location_id = l.id
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "geo_grid_configs_update_own" ON "geo_grid_configs" TO authenticated USING ("geo_grid_configs"."keyword_id" IN (
        SELECT k.id FROM keywords k
        JOIN locations l ON k.location_id = l.id
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "geo_grid_configs_delete_own" ON "geo_grid_configs" TO authenticated USING ("geo_grid_configs"."keyword_id" IN (
        SELECT k.id FROM keywords k
        JOIN locations l ON k.location_id = l.id
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "geo_grid_results_select_own" ON "geo_grid_results" TO authenticated USING ("geo_grid_results"."config_id" IN (
        SELECT gc.id FROM geo_grid_configs gc
        JOIN keywords k ON gc.keyword_id = k.id
        JOIN locations l ON k.location_id = l.id
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "insight_events_select_own" ON "insight_events" TO authenticated USING ("insight_events"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "insight_predictions_select_own" ON "insight_predictions" TO authenticated USING ("insight_predictions"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "perf_cache_select_own" ON "location_performance_cache" TO authenticated USING ("location_performance_cache"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "report_history_select_own" ON "report_history" TO authenticated USING ("report_history"."scheduled_report_id" IN (
        SELECT sr.id FROM scheduled_reports sr
        JOIN locations l ON sr.location_id = l.id
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "scheduled_reports_select_own" ON "scheduled_reports" TO authenticated USING ("scheduled_reports"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "scheduled_reports_insert_own" ON "scheduled_reports" TO authenticated WITH CHECK ("scheduled_reports"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "scheduled_reports_update_own" ON "scheduled_reports" TO authenticated USING ("scheduled_reports"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
ALTER POLICY "scheduled_reports_delete_own" ON "scheduled_reports" TO authenticated USING ("scheduled_reports"."location_id" IN (
        SELECT l.id FROM locations l
        JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));