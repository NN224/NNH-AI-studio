-- Migration: Update embedding dimensions from 1536 (OpenAI) to 768 (Gemini text-embedding-004)
-- Date: 2024-12-29
-- Reason: Switched AI provider from OpenAI to Google Gemini

-- Step 1: Drop the existing index (required before changing column type)
DROP INDEX IF EXISTS reviews_embedding_idx;

-- Step 2: Drop the existing search function (depends on old vector size)
DROP FUNCTION IF EXISTS search_reviews_by_embedding(vector(1536), uuid, float, int);

-- Step 3: Clear existing embeddings (incompatible dimensions)
-- Old embeddings were 1536 dimensions, new ones will be 768
UPDATE reviews SET embedding = NULL WHERE embedding IS NOT NULL;

-- Step 4: Alter the column to new dimensions
-- Gemini text-embedding-004 produces 768-dimensional vectors
ALTER TABLE reviews
ALTER COLUMN embedding TYPE vector(768);

-- Step 5: Recreate the index with new dimensions
CREATE INDEX IF NOT EXISTS reviews_embedding_idx
ON reviews
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- Step 6: Recreate the search function with updated vector size
CREATE OR REPLACE FUNCTION search_reviews_by_embedding(
  query_embedding vector(768),
  target_location_id uuid,
  match_threshold float DEFAULT 0.5,
  match_count int DEFAULT 10
)
RETURNS TABLE (
  id uuid,
  location_id uuid,
  reviewer_name text,
  star_rating integer,
  comment text,
  review_date timestamp,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    r.id,
    r.location_id,
    r.reviewer_name,
    r.star_rating,
    r.comment,
    r.review_date,
    1 - (r.embedding <=> query_embedding) AS similarity
  FROM reviews r
  WHERE r.location_id = target_location_id
    AND r.embedding IS NOT NULL
    AND r.comment IS NOT NULL
    AND 1 - (r.embedding <=> query_embedding) > match_threshold
  ORDER BY r.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- Step 7: Grant execute permission on the new function
GRANT EXECUTE ON FUNCTION search_reviews_by_embedding(vector(768), uuid, float, int) TO authenticated;

-- Step 8: Update documentation
COMMENT ON COLUMN reviews.embedding IS 'Vector embedding (768 dimensions) generated from review comment using Gemini text-embedding-004 model for semantic search';
COMMENT ON FUNCTION search_reviews_by_embedding IS 'Performs semantic similarity search on review embeddings using cosine distance (768-dim Gemini embeddings)';
