-- Saved deliverables of the AI Assistant tab ("reports"): one row per report the owner created
-- for a location, reopenable from the tab's sidebar. The first kind is "schema" (LocalBusiness
-- JSON-LD built from the profile); content is validated on read by lib/assistant/reports/types.ts.
-- Writes go through the server only.
CREATE TABLE IF NOT EXISTS "assistant_reports" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "profiles"("id") ON DELETE CASCADE,
  "location_id" uuid NOT NULL REFERENCES "locations"("id") ON DELETE CASCADE,
  "kind" text NOT NULL,
  "title" text NOT NULL,
  "locale" text NOT NULL,
  "status" text DEFAULT 'ready' NOT NULL,
  "content" jsonb,
  "created_at" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "assistant_reports_location_created_idx"
  ON "assistant_reports" ("location_id", "created_at" DESC);
ALTER TABLE "assistant_reports" ENABLE ROW LEVEL SECURITY;
