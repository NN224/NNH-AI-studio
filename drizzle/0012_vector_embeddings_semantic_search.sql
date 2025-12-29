-- Vector Embeddings & Semantic Search Migration
-- Adds support for vector embeddings and semantic search capabilities

-- Enable pgvector extension if not already enabled
CREATE EXTENSION IF NOT EXISTS vector;

-- Add embedding columns to existing tables
ALTER TABLE "reviews"
ADD COLUMN IF NOT EXISTS "embedding" vector(768),
ADD COLUMN IF NOT EXISTS "embedding_updated_at" timestamp;

ALTER TABLE "knowledge_base"
ADD COLUMN IF NOT EXISTS "embedding" vector(768),
ADD COLUMN IF NOT EXISTS "embedding_updated_at" timestamp;

-- Create semantic search results table for caching search results
CREATE TABLE IF NOT EXISTS "semantic_search_cache" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "location_id" uuid NOT NULL,
    "query_hash" text NOT NULL,
    "query_text" text NOT NULL,
    "results" jsonb NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "expires_at" timestamp NOT NULL,
    CONSTRAINT "semantic_search_cache_location_id_query_hash_unique" UNIQUE("location_id", "query_hash")
);

-- Add indexes for vector similarity search
CREATE INDEX IF NOT EXISTS "reviews_embedding_idx" ON "reviews" USING ivfflat ("embedding" vector_cosine_ops) WITH (lists = 100);
CREATE INDEX IF NOT EXISTS "knowledge_base_embedding_idx" ON "knowledge_base" USING ivfflat ("embedding" vector_cosine_ops) WITH (lists = 100);

-- Create indexes for semantic search cache
CREATE INDEX IF NOT EXISTS "semantic_search_cache_location_id_idx" ON "semantic_search_cache" USING btree ("location_id");
CREATE INDEX IF NOT EXISTS "semantic_search_cache_expires_at_idx" ON "semantic_search_cache" USING btree ("expires_at");
CREATE INDEX IF NOT EXISTS "semantic_search_cache_query_hash_idx" ON "semantic_search_cache" USING btree ("query_hash");

-- Enable RLS on semantic search cache
ALTER TABLE "semantic_search_cache" ENABLE ROW LEVEL SECURITY;

-- Add foreign key constraints
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'semantic_search_cache_location_id_locations_id_fk'
    ) THEN
        ALTER TABLE "semantic_search_cache"
        ADD CONSTRAINT "semantic_search_cache_location_id_locations_id_fk"
        FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id")
        ON DELETE cascade ON UPDATE no action;
    END IF;
END $$;

-- Create RLS policies for semantic search cache
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public' AND policyname = 'semantic_search_cache_select_own'
    ) THEN
        CREATE POLICY "semantic_search_cache_select_own" ON "semantic_search_cache"
        AS PERMISSIVE FOR SELECT TO "authenticated"
        USING ("semantic_search_cache"."location_id" IN (
            SELECT l.id FROM locations l
            INNER JOIN google_accounts ga ON l.account_id = ga.id
            WHERE ga.profile_id = auth.uid()
        ));
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public' AND policyname = 'semantic_search_cache_insert_own'
    ) THEN
        CREATE POLICY "semantic_search_cache_insert_own" ON "semantic_search_cache"
        AS PERMISSIVE FOR INSERT TO "authenticated"
        WITH CHECK ("semantic_search_cache"."location_id" IN (
            SELECT l.id FROM locations l
            INNER JOIN google_accounts ga ON l.account_id = ga.id
            WHERE ga.profile_id = auth.uid()
        ));
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public' AND policyname = 'semantic_search_cache_update_own'
    ) THEN
        CREATE POLICY "semantic_search_cache_update_own" ON "semantic_search_cache"
        AS PERMISSIVE FOR UPDATE TO "authenticated"
        USING ("semantic_search_cache"."location_id" IN (
            SELECT l.id FROM locations l
            INNER JOIN google_accounts ga ON l.account_id = ga.id
            WHERE ga.profile_id = auth.uid()
        ));
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public' AND policyname = 'semantic_search_cache_delete_own'
    ) THEN
        CREATE POLICY "semantic_search_cache_delete_own" ON "semantic_search_cache"
        AS PERMISSIVE FOR DELETE TO "authenticated"
        USING ("semantic_search_cache"."location_id" IN (
            SELECT l.id FROM locations l
            INNER JOIN google_accounts ga ON l.account_id = ga.id
            WHERE ga.profile_id = auth.uid()
        ));
    END IF;
END $$;

-- Create function for semantic search
CREATE OR REPLACE FUNCTION semantic_search_reviews(
    p_location_id uuid,
    p_query_embedding vector(768),
    p_limit integer DEFAULT 10,
    p_threshold real DEFAULT 0.7
)
RETURNS TABLE (
    review_id uuid,
    review_text text,
    rating integer,
    reviewer_name text,
    review_date timestamp,
    similarity_score real
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        r.id,
        r.comment,
        r.rating,
        r.reviewer_name,
        r.review_date,
        1 - (r.embedding <=> p_query_embedding) as similarity_score
    FROM reviews r
    WHERE r.location_id = p_location_id
        AND r.embedding IS NOT NULL
        AND (1 - (r.embedding <=> p_query_embedding)) >= p_threshold
    ORDER BY similarity_score DESC
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- Create function for semantic search in knowledge base
CREATE OR REPLACE FUNCTION semantic_search_knowledge_base(
    p_location_id uuid,
    p_query_embedding vector(768),
    p_limit integer DEFAULT 10,
    p_threshold real DEFAULT 0.7
)
RETURNS TABLE (
    kb_id uuid,
    question text,
    answer text,
    category text,
    usage_count integer,
    similarity_score real
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        kb.id,
        kb.question,
        kb.answer,
        kb.category,
        kb.usage_count,
        1 - (kb.embedding <=> p_query_embedding) as similarity_score
    FROM knowledge_base kb
    INNER JOIN business_dna bd ON kb.dna_id = bd.id
    WHERE bd.location_id = p_location_id
        AND kb.embedding IS NOT NULL
        AND (1 - (kb.embedding <=> p_query_embedding)) >= p_threshold
    ORDER BY similarity_score DESC
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- Create function to generate query hash for caching
CREATE OR REPLACE FUNCTION generate_query_hash(p_query text)
RETURNS text AS $$
BEGIN
    RETURN encode(sha256(p_query::bytea), 'hex');
END;
$$ LANGUAGE plpgsql;

-- Create function to clean expired cache entries
CREATE OR REPLACE FUNCTION cleanup_semantic_search_cache()
RETURNS integer AS $$
DECLARE
    deleted_count integer;
BEGIN
    DELETE FROM semantic_search_cache
    WHERE expires_at < now();

    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update embedding_updated_at
CREATE OR REPLACE FUNCTION update_embedding_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.embedding_updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for embedding updates
DROP TRIGGER IF EXISTS update_reviews_embedding_timestamp ON reviews;
CREATE TRIGGER update_reviews_embedding_timestamp
    BEFORE UPDATE OF embedding ON reviews
    FOR EACH ROW
    EXECUTE FUNCTION update_embedding_timestamp();

DROP TRIGGER IF EXISTS update_knowledge_base_embedding_timestamp ON knowledge_base;
CREATE TRIGGER update_knowledge_base_embedding_timestamp
    BEFORE UPDATE OF embedding ON knowledge_base
    FOR EACH ROW
    EXECUTE FUNCTION update_embedding_timestamp();
