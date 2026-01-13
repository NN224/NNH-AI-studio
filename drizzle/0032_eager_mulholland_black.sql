CREATE TABLE "widget_chat_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"feedback" text,
	"kb_entries_used" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "widget_chat_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" text NOT NULL,
	"ip_hash" text,
	"user_id" uuid,
	"locale" text DEFAULT 'en',
	"started_at" timestamp DEFAULT now(),
	"last_activity_at" timestamp DEFAULT now(),
	"message_count" integer DEFAULT 0,
	"handoff_requested" boolean DEFAULT false,
	"metadata" jsonb DEFAULT '{}'::jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "widget_chat_sessions_session_id_unique" UNIQUE("session_id")
);
--> statement-breakpoint
CREATE TABLE "widget_handoff_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid,
	"email" text NOT NULL,
	"name" text,
	"message" text NOT NULL,
	"conversation_summary" text,
	"unresolved_query" text,
	"status" text DEFAULT 'pending',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"resolved_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "widget_chat_messages" ADD CONSTRAINT "widget_chat_messages_session_id_widget_chat_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."widget_chat_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "widget_chat_sessions" ADD CONSTRAINT "widget_chat_sessions_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "widget_handoff_requests" ADD CONSTRAINT "widget_handoff_requests_session_id_widget_chat_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."widget_chat_sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "widget_messages_session_id_idx" ON "widget_chat_messages" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "widget_messages_created_at_idx" ON "widget_chat_messages" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "widget_sessions_session_id_idx" ON "widget_chat_sessions" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "widget_sessions_user_id_idx" ON "widget_chat_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "widget_sessions_created_at_idx" ON "widget_chat_sessions" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "widget_handoff_status_idx" ON "widget_handoff_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "widget_handoff_created_at_idx" ON "widget_handoff_requests" USING btree ("created_at");