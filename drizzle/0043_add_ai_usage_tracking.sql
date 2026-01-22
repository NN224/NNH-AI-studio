CREATE TABLE IF NOT EXISTS "ai_usage_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"location_id" uuid,
	"action_type" text NOT NULL,
	"model_name" text NOT NULL,
	"tokens_input" integer DEFAULT 0 NOT NULL,
	"tokens_output" integer DEFAULT 0 NOT NULL,
	"tokens_total" integer DEFAULT 0 NOT NULL,
	"cost_usd" decimal(10,6) DEFAULT 0 NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ai_usage_log_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
	CONSTRAINT "ai_usage_log_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE NO ACTION
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ai_usage_user_date_idx" ON "ai_usage_log" ("user_id", "created_at" DESC);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ai_usage_location_date_idx" ON "ai_usage_log" ("location_id", "created_at" DESC);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ai_usage_monthly_idx" ON "ai_usage_log" ("user_id", date_trunc('month', "created_at"));--> statement-breakpoint
CREATE POLICY "ai_usage_select_own" ON "ai_usage_log" TO authenticated USING ("user_id" = auth.uid());--> statement-breakpoint
ALTER TABLE "ai_usage_log" ENABLE ROW LEVEL SECURITY;
