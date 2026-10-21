CREATE TABLE IF NOT EXISTS "removed_locations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "profile_id" uuid NOT NULL REFERENCES "profiles"("id") ON DELETE CASCADE,
  "google_location_id" text NOT NULL,
  "location_name" text,
  "removed_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "removed_locations_profile_google_location_unique" UNIQUE ("profile_id", "google_location_id")
);
ALTER TABLE "removed_locations" ENABLE ROW LEVEL SECURITY;
