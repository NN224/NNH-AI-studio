CREATE TABLE IF NOT EXISTS "keyword_preferences" (
  "location_id" uuid PRIMARY KEY REFERENCES "locations"("id") ON DELETE CASCADE,
  "hidden_keywords" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "tag_overrides" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
ALTER TABLE "keyword_preferences" ENABLE ROW LEVEL SECURITY;
