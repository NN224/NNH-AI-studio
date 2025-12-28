-- Migration: Add vector embeddings support for semantic search on reviews
-- Date: 2024-12-28

-- Step 1: Enable the pgvector extension
-- This provides vector storage and similarity search capabilities
CREATE EXTENSION IF NOT EXISTS vector;

-- Step 2: Add the embedding column to the reviews table
-- Using 1536 dimensions for OpenAI's text-embedding-3-small model
ALTER TABLE reviews
ADD COLUMN IF NOT EXISTS embedding vector(1536);

-- Step 3: Create an index for faster similarity searches
-- Using IVFFlat index which is efficient for approximate nearest neighbor search
-- The lists parameter (100) should be sqrt(n) where n is expected row count
CREATE INDEX IF NOT EXISTS reviews_embedding_idx
ON reviews
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- Step 4: Create a function for semantic search
-- This function performs cosine similarity search on review embeddings
CREATE OR REPLACE FUNCTION search_reviews_by_embedding(
  query_embedding vector(1536),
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

-- Step 5: Grant execute permission on the function
GRANT EXECUTE ON FUNCTION search_reviews_by_embedding(vector(1536), uuid, float, int) TO authenticated;

-- Add a comment for documentation
COMMENT ON COLUMN reviews.embedding IS 'Vector embedding (1536 dimensions) generated from review comment using OpenAI text-embedding-3-small model for semantic search';
COMMENT ON FUNCTION search_reviews_by_embedding IS 'Performs semantic similarity search on review embeddings using cosine distance';
