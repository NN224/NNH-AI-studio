-- Two long-standing defects, both silent.
--
-- 1. app/actions/embeddings.ts calls cluster_reviews_by_topic(), which has
--    never existed in the database. The "cluster reviews by topic" assistant
--    tool has been throwing at runtime.
--
-- 2. The fts columns on reviews, knowledge_base and posts were created as
--    plain tsvector by an earlier migration, so nothing ever populates them.
--    scripts/db-advanced.sql (since deleted) defined them as generated
--    columns, but used ADD COLUMN IF NOT EXISTS and so silently skipped.
--    Only rows written before that ordering diverged carry a value, which is
--    why hybrid search degrades to semantic-only without erroring.

-- ---------------------------------------------------------------------------
-- 1. cluster_reviews_by_topic
-- ---------------------------------------------------------------------------
-- Greedy single-pass clustering over the review embeddings: walk reviews
-- newest first, and start a cluster at any review not already absorbed by an
-- earlier one. Cheaper and more predictable than k-means, and it needs no
-- guess at a cluster count. The seed's own comment names the cluster, which
-- is what the caller renders as the topic label.

CREATE OR REPLACE FUNCTION cluster_reviews_by_topic(
  location_id_filter UUID,
  similarity_threshold FLOAT DEFAULT 0.80,
  min_cluster_size INT DEFAULT 2
)
RETURNS TABLE (
  cluster_id INT,
  cluster_topic TEXT,
  review_id UUID,
  review_text TEXT,
  star_rating INT,
  similarity_to_center FLOAT
)
LANGUAGE plpgsql STABLE
AS $$
DECLARE
  seed RECORD;
  next_cluster INT := 0;
  assigned UUID[] := ARRAY[]::UUID[];
  members UUID[];
BEGIN
  FOR seed IN
    SELECT r.id, r.comment, r.embedding
    FROM reviews r
    WHERE r.location_id = location_id_filter
      AND r.embedding IS NOT NULL
      AND r.comment IS NOT NULL
      AND r.comment <> ''
    ORDER BY r.review_date DESC NULLS LAST
  LOOP
    CONTINUE WHEN seed.id = ANY (assigned);

    SELECT array_agg(r.id) INTO members
    FROM reviews r
    WHERE r.location_id = location_id_filter
      AND r.embedding IS NOT NULL
      AND r.comment IS NOT NULL
      AND r.comment <> ''
      AND NOT (r.id = ANY (assigned))
      AND 1 - (r.embedding <=> seed.embedding) >= similarity_threshold;

    CONTINUE WHEN members IS NULL
                  OR array_length(members, 1) < min_cluster_size;

    next_cluster := next_cluster + 1;
    assigned := assigned || members;

    RETURN QUERY
    SELECT
      next_cluster,
      left(seed.comment, 100),
      r.id,
      r.comment,
      r.star_rating,
      (1 - (r.embedding <=> seed.embedding))::FLOAT
    FROM reviews r
    WHERE r.id = ANY (members)
    ORDER BY 6 DESC;
  END LOOP;
END;
$$;

COMMENT ON FUNCTION cluster_reviews_by_topic IS
  'Groups a location''s reviews into topics by embedding similarity. Called by clusterReviewsAction in app/actions/embeddings.ts.';

-- ---------------------------------------------------------------------------
-- 2. fts as generated columns
-- ---------------------------------------------------------------------------
-- Dropping and re-adding is the only way to convert a plain column to a
-- generated one. The data is derived, so nothing is lost.

DROP INDEX IF EXISTS idx_reviews_fts;
ALTER TABLE reviews DROP COLUMN IF EXISTS fts;
ALTER TABLE reviews ADD COLUMN fts tsvector
GENERATED ALWAYS AS (
  setweight(to_tsvector('simple', coalesce(reviewer_name, '')), 'B') ||
  setweight(to_tsvector('simple', coalesce(comment, '')), 'A')
) STORED;
CREATE INDEX idx_reviews_fts ON reviews USING GIN (fts);

DROP INDEX IF EXISTS idx_knowledge_base_fts;
ALTER TABLE knowledge_base DROP COLUMN IF EXISTS fts;
ALTER TABLE knowledge_base ADD COLUMN fts tsvector
GENERATED ALWAYS AS (
  setweight(to_tsvector('simple', coalesce(question, '')), 'A') ||
  setweight(to_tsvector('simple', coalesce(answer, '')), 'B') ||
  setweight(to_tsvector('simple', coalesce(category, '')), 'C')
) STORED;
CREATE INDEX idx_knowledge_base_fts ON knowledge_base USING GIN (fts);

DROP INDEX IF EXISTS idx_posts_fts;
ALTER TABLE posts DROP COLUMN IF EXISTS fts;
ALTER TABLE posts ADD COLUMN fts tsvector
GENERATED ALWAYS AS (
  to_tsvector('simple', coalesce(summary, ''))
) STORED;
CREATE INDEX idx_posts_fts ON posts USING GIN (fts);
