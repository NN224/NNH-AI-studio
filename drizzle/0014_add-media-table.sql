CREATE TABLE "media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"google_media_id" text NOT NULL,
	"google_url" text NOT NULL,
	"category" text,
	"media_format" text,
	"description" text,
	"source_url" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "media_google_media_id_unique" UNIQUE("google_media_id")
);
--> statement-breakpoint
ALTER TABLE "media" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP INDEX "semantic_search_cache_location_id_query_hash_unique";--> statement-breakpoint
ALTER TABLE "media" ADD CONSTRAINT "media_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "media_location_id_idx" ON "media" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "media_category_idx" ON "media" USING btree ("category");--> statement-breakpoint
CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "semantic_search_cache_location_query_unique" ON "semantic_search_cache" USING btree ("location_id","query_hash");--> statement-breakpoint
CREATE POLICY "media_select_own" ON "media" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("media"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "media_insert_own" ON "media" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("media"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "media_update_own" ON "media" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("media"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "media_delete_own" ON "media" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("media"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));