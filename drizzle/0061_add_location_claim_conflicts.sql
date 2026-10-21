CREATE TABLE IF NOT EXISTS "location_claim_conflicts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "profile_id" uuid NOT NULL REFERENCES "profiles"("id") ON DELETE CASCADE,
  "google_location_id" text NOT NULL,
  "location_name" text,
  "detected_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "location_claim_conflicts_profile_google_location_unique" UNIQUE ("profile_id", "google_location_id")
);
ALTER TABLE "location_claim_conflicts" ENABLE ROW LEVEL SECURITY;
