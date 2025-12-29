CREATE TABLE "semantic_search_cache" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"query_hash" text NOT NULL,
	"query_text" text NOT NULL,
	"results" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "knowledge_base" ADD COLUMN "embedding" vector(768);--> statement-breakpoint
ALTER TABLE "knowledge_base" ADD COLUMN "embedding_updated_at" timestamp;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "embedding_updated_at" timestamp;--> statement-breakpoint
CREATE INDEX "semantic_search_cache_location_id_query_hash_unique" ON "semantic_search_cache" USING btree ("location_id","query_hash");--> statement-breakpoint
CREATE INDEX "semantic_search_cache_location_id_idx" ON "semantic_search_cache" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "semantic_search_cache_expires_at_idx" ON "semantic_search_cache" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "semantic_search_cache_query_hash_idx" ON "semantic_search_cache" USING btree ("query_hash");