CREATE TYPE "public"."agent_action_status" AS ENUM('pending_approval', 'approved', 'rejected', 'executed', 'failed', 'expired');--> statement-breakpoint
CREATE TYPE "public"."agent_action_type" AS ENUM('reply_to_review', 'create_post', 'update_hours', 'create_ticket', 'send_alert', 'analyze_reviews');--> statement-breakpoint
CREATE TYPE "public"."anomaly_severity" AS ENUM('critical', 'warning', 'info');--> statement-breakpoint
CREATE TYPE "public"."anomaly_type" AS ENUM('rating_drop', 'review_surge', 'negative_trend', 'competitor_change', 'response_delay');--> statement-breakpoint
CREATE TYPE "public"."guardrail_rule_type" AS ENUM('auto_execute', 'require_approval', 'block');--> statement-breakpoint
CREATE TABLE "agent_actions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"action_type" "agent_action_type" NOT NULL,
	"action_data" jsonb NOT NULL,
	"reasoning" text NOT NULL,
	"confidence_score" real NOT NULL,
	"priority" "ticket_priority" DEFAULT 'medium' NOT NULL,
	"status" "agent_action_status" DEFAULT 'pending_approval' NOT NULL,
	"requires_approval" boolean DEFAULT true NOT NULL,
	"user_decision" text,
	"user_feedback" text,
	"decided_at" timestamp,
	"decided_by" uuid,
	"executed_at" timestamp,
	"execution_result" jsonb,
	"outcome_success" boolean,
	"expires_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "agent_actions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "agent_guardrails" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"rule_type" "guardrail_rule_type" NOT NULL,
	"action_type" "agent_action_type" NOT NULL,
	"conditions" jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "agent_guardrails" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "anomaly_detections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"anomaly_type" "anomaly_type" NOT NULL,
	"severity" "anomaly_severity" NOT NULL,
	"description" text NOT NULL,
	"detected_value" real,
	"expected_value" real,
	"deviation_percent" real,
	"related_review_ids" jsonb DEFAULT '[]'::jsonb,
	"suggested_actions" jsonb DEFAULT '[]'::jsonb,
	"is_resolved" boolean DEFAULT false NOT NULL,
	"resolved_at" timestamp,
	"resolution_notes" text,
	"action_id" uuid,
	"detected_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "anomaly_detections" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "autonomous_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "autonomous_settings" jsonb;--> statement-breakpoint
ALTER TABLE "agent_actions" ADD CONSTRAINT "agent_actions_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_actions" ADD CONSTRAINT "agent_actions_decided_by_profiles_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_guardrails" ADD CONSTRAINT "agent_guardrails_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "anomaly_detections" ADD CONSTRAINT "anomaly_detections_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "anomaly_detections" ADD CONSTRAINT "anomaly_detections_action_id_agent_actions_id_fk" FOREIGN KEY ("action_id") REFERENCES "public"."agent_actions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agent_actions_location_id_idx" ON "agent_actions" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "agent_actions_status_idx" ON "agent_actions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "agent_actions_action_type_idx" ON "agent_actions" USING btree ("action_type");--> statement-breakpoint
CREATE INDEX "agent_actions_created_at_idx" ON "agent_actions" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "agent_actions_location_status_idx" ON "agent_actions" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "agent_guardrails_location_id_idx" ON "agent_guardrails" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "agent_guardrails_action_type_idx" ON "agent_guardrails" USING btree ("action_type");--> statement-breakpoint
CREATE INDEX "agent_guardrails_is_active_idx" ON "agent_guardrails" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "anomaly_detections_location_id_idx" ON "anomaly_detections" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "anomaly_detections_anomaly_type_idx" ON "anomaly_detections" USING btree ("anomaly_type");--> statement-breakpoint
CREATE INDEX "anomaly_detections_severity_idx" ON "anomaly_detections" USING btree ("severity");--> statement-breakpoint
CREATE INDEX "anomaly_detections_is_resolved_idx" ON "anomaly_detections" USING btree ("is_resolved");--> statement-breakpoint
CREATE INDEX "anomaly_detections_detected_at_idx" ON "anomaly_detections" USING btree ("detected_at");--> statement-breakpoint
CREATE INDEX "locations_autonomous_enabled_idx" ON "locations" USING btree ("autonomous_enabled");--> statement-breakpoint
CREATE POLICY "agent_actions_select_own" ON "agent_actions" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("agent_actions"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "agent_actions_insert_own" ON "agent_actions" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("agent_actions"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "agent_actions_update_own" ON "agent_actions" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("agent_actions"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "agent_actions_delete_own" ON "agent_actions" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("agent_actions"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "agent_guardrails_select_own" ON "agent_guardrails" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("agent_guardrails"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "agent_guardrails_insert_own" ON "agent_guardrails" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("agent_guardrails"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "agent_guardrails_update_own" ON "agent_guardrails" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("agent_guardrails"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "agent_guardrails_delete_own" ON "agent_guardrails" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("agent_guardrails"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "anomaly_detections_select_own" ON "anomaly_detections" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("anomaly_detections"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "anomaly_detections_insert_own" ON "anomaly_detections" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("anomaly_detections"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "anomaly_detections_update_own" ON "anomaly_detections" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("anomaly_detections"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "anomaly_detections_delete_own" ON "anomaly_detections" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("anomaly_detections"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));