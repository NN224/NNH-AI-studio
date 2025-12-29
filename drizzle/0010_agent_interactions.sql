-- Create agent_interactions table for analytics
CREATE TABLE IF NOT EXISTS "agent_interactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"chat_id" uuid NOT NULL,
	"location_id" uuid NOT NULL,
	"session_id" text NOT NULL,
	"interaction_type" text NOT NULL,
	"response_time" integer,
	"tool_calls_used" jsonb,
	"knowledge_base_entries" jsonb,
	"user_feedback" text,
	"feedback_comment" text,
	"approvals_requested" integer DEFAULT 0 NOT NULL,
	"approvals_granted" integer DEFAULT 0 NOT NULL,
	"approvals_rejected" integer DEFAULT 0 NOT NULL,
	"satisfaction_score" integer,
	"engagement_level" text,
	"conversion_action" text,
	"conversion_value" real,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agent_interactions_interaction_type_check" CHECK ((interaction_type IN ('chat', 'tool_execution', 'approval'))),
	CONSTRAINT "agent_interactions_user_feedback_check" CHECK ((user_feedback IN ('thumbs_up', 'thumbs_down') OR user_feedback IS NULL)),
	CONSTRAINT "agent_interactions_engagement_level_check" CHECK ((engagement_level IN ('low', 'medium', 'high') OR engagement_level IS NULL))
);
--> Creating indexes
CREATE INDEX IF NOT EXISTS "agent_interactions_chat_id_idx" ON "agent_interactions" ("chat_id");
CREATE INDEX IF NOT EXISTS "agent_interactions_location_id_idx" ON "agent_interactions" ("location_id");
CREATE INDEX IF NOT EXISTS "agent_interactions_session_id_idx" ON "agent_interactions" ("session_id");
CREATE INDEX IF NOT EXISTS "agent_interactions_type_idx" ON "agent_interactions" ("interaction_type");
CREATE INDEX IF NOT EXISTS "agent_interactions_created_at_idx" ON "agent_interactions" ("created_at");

--> Adding foreign key constraints
DO $$ BEGIN
	ALTER TABLE "agent_interactions" ADD CONSTRAINT "agent_interactions_chat_id_chats_id_fk"
		FOREIGN KEY ("chat_id") REFERENCES "chats"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
EXCEPTION
	WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
	ALTER TABLE "agent_interactions" ADD CONSTRAINT "agent_interactions_location_id_locations_id_fk"
		FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE cascade ON UPDATE NO ACTION;
EXCEPTION
	WHEN duplicate_object THEN null;
END $$;
