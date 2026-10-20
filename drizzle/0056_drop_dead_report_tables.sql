-- Scheduled reports, predictions and insight events were removed as features
-- (21 Oct 2026); all four tables were empty and unreferenced by code.
DROP TABLE IF EXISTS "report_history";
DROP TABLE IF EXISTS "scheduled_reports";
DROP TABLE IF EXISTS "insight_predictions";
DROP TABLE IF EXISTS "insight_events";
