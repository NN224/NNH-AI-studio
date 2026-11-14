-- Platforms beyond Google (Apple Business, Bing Places, ...) the owner marked as done on the
-- Listings tab, with the optional link to his listing. A row exists only while a platform is
-- done; marking it "not yet" deletes the row. Writes go through the server only.
CREATE TABLE IF NOT EXISTS "location_listings" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "location_id" uuid NOT NULL REFERENCES "locations"("id") ON DELETE CASCADE,
  "platform" text NOT NULL,
  "listing_url" text,
  "done_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "location_listings_location_platform_unique" UNIQUE ("location_id", "platform")
);
ALTER TABLE "location_listings" ENABLE ROW LEVEL SECURITY;
