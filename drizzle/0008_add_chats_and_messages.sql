-- Migration: Add chats and messages tables
-- Reason: Store AI Co-Pilot chat conversations and messages for memory/context

-- Create chats table
CREATE TABLE IF NOT EXISTS "chats" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "profiles"("id") ON DELETE CASCADE,
  "location_id" uuid REFERENCES "locations"("id") ON DELETE SET NULL,
  "title" text NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

-- Create messages table
CREATE TABLE IF NOT EXISTS "messages" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "chat_id" uuid NOT NULL REFERENCES "chats"("id") ON DELETE CASCADE,
  "role" text NOT NULL CHECK ("role" IN ('user', 'assistant', 'system', 'data')),
  "content" text,
  "tool_calls" jsonb,
  "created_at" timestamp DEFAULT now() NOT NULL
);

-- Create indexes
CREATE INDEX IF NOT EXISTS "chats_user_id_idx" ON "chats"("user_id");
CREATE INDEX IF NOT EXISTS "chats_location_id_idx" ON "chats"("location_id");
CREATE INDEX IF NOT EXISTS "chats_created_at_idx" ON "chats"("created_at");
CREATE INDEX IF NOT EXISTS "messages_chat_id_idx" ON "messages"("chat_id");
CREATE INDEX IF NOT EXISTS "messages_created_at_idx" ON "messages"("created_at");
CREATE INDEX IF NOT EXISTS "messages_role_idx" ON "messages"("role");

-- Enable RLS
ALTER TABLE "chats" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "messages" ENABLE ROW LEVEL SECURITY;

-- RLS Policies for chats
CREATE POLICY "chats_select_own" ON "chats"
  FOR SELECT
  TO authenticated
  USING ("user_id" = auth.uid());

CREATE POLICY "chats_insert_own" ON "chats"
  FOR INSERT
  TO authenticated
  WITH CHECK ("user_id" = auth.uid());

CREATE POLICY "chats_update_own" ON "chats"
  FOR UPDATE
  TO authenticated
  USING ("user_id" = auth.uid());

CREATE POLICY "chats_delete_own" ON "chats"
  FOR DELETE
  TO authenticated
  USING ("user_id" = auth.uid());

-- RLS Policies for messages
CREATE POLICY "messages_select_own" ON "messages"
  FOR SELECT
  TO authenticated
  USING ("chat_id" IN (
    SELECT "id" FROM "chats" WHERE "user_id" = auth.uid()
  ));

CREATE POLICY "messages_insert_own" ON "messages"
  FOR INSERT
  TO authenticated
  WITH CHECK ("chat_id" IN (
    SELECT "id" FROM "chats" WHERE "user_id" = auth.uid()
  ));

CREATE POLICY "messages_update_own" ON "messages"
  FOR UPDATE
  TO authenticated
  USING ("chat_id" IN (
    SELECT "id" FROM "chats" WHERE "user_id" = auth.uid()
  ));

CREATE POLICY "messages_delete_own" ON "messages"
  FOR DELETE
  TO authenticated
  USING ("chat_id" IN (
    SELECT "id" FROM "chats" WHERE "user_id" = auth.uid()
  ));

