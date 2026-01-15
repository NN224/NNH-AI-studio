-- ============================================================================
-- NNH AI Studio - Advanced Database Features
-- ============================================================================
-- هذا الملف يحتوي على ميزات متقدمة لا يدعمها Drizzle مباشرة:
-- - HNSW Indexes للبحث السريع
-- - Full-Text Search columns
-- - Hybrid Search functions
-- - Duplicate Detection functions
-- - Auto-embedding triggers
--
-- طريقة التشغيل:
-- 1. من Supabase Dashboard → SQL Editor → لصق وتشغيل
-- 2. أو: pnpm db:advanced
-- ============================================================================

-- ============================================================================
-- DROP ALL EXISTING FUNCTIONS (handle return type changes)
-- ============================================================================
-- Use CASCADE to drop all overloads
DROP FUNCTION IF EXISTS hybrid_search_reviews CASCADE;
DROP FUNCTION IF EXISTS hybrid_search_knowledge_base CASCADE;
DROP FUNCTION IF EXISTS keyword_search_reviews CASCADE;
DROP FUNCTION IF EXISTS find_similar_reviews CASCADE;
DROP FUNCTION IF EXISTS find_duplicate_reviews CASCADE;
DROP FUNCTION IF EXISTS find_similar_kb_entries CASCADE;
DROP FUNCTION IF EXISTS mark_embedding_stale CASCADE;
DROP FUNCTION IF EXISTS get_sentiment_summary CASCADE;
DROP FUNCTION IF EXISTS get_sentiment_timeline CASCADE;
DROP FUNCTION IF EXISTS get_top_issues CASCADE;
DROP FUNCTION IF EXISTS get_rating_trend CASCADE;
DROP FUNCTION IF EXISTS get_weekly_comparison CASCADE;
DROP FUNCTION IF EXISTS detect_rating_anomalies CASCADE;
DROP FUNCTION IF EXISTS detect_volume_anomalies CASCADE;
DROP FUNCTION IF EXISTS detect_negative_clusters CASCADE;
DROP FUNCTION IF EXISTS get_learned_patterns_stats CASCADE;
DROP FUNCTION IF EXISTS get_memory_stats CASCADE;
DROP FUNCTION IF EXISTS get_similar_responses CASCADE;
DROP FUNCTION IF EXISTS get_response_suggestions CASCADE;
DROP FUNCTION IF EXISTS get_category_distribution CASCADE;
DROP FUNCTION IF EXISTS get_rating_factors CASCADE;

-- ============================================================================
-- PART 1: HNSW Vector Indexes
-- ============================================================================
-- تسريع البحث الدلالي من O(n) إلى O(log n)
-- تحسين 10x-100x في سرعة البحث

-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Index on reviews.embedding
CREATE INDEX IF NOT EXISTS idx_reviews_embedding_hnsw
ON reviews USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- Index on knowledge_base.embedding
CREATE INDEX IF NOT EXISTS idx_knowledge_base_embedding_hnsw
ON knowledge_base USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- Index on learned_patterns.question_embedding
CREATE INDEX IF NOT EXISTS idx_learned_patterns_embedding_hnsw
ON learned_patterns USING hnsw (question_embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- Index on review_patterns.embedding
CREATE INDEX IF NOT EXISTS idx_review_patterns_embedding_hnsw
ON review_patterns USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- Index on business_memory.embedding
CREATE INDEX IF NOT EXISTS idx_business_memory_embedding_hnsw
ON business_memory USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- ============================================================================
-- PART 2: Full-Text Search Columns
-- ============================================================================
-- أعمدة tsvector للبحث بالكلمات المفتاحية

-- Reviews FTS column
ALTER TABLE reviews
ADD COLUMN IF NOT EXISTS fts tsvector
GENERATED ALWAYS AS (
  setweight(to_tsvector('simple', coalesce(reviewer_name, '')), 'B') ||
  setweight(to_tsvector('simple', coalesce(comment, '')), 'A')
) STORED;

CREATE INDEX IF NOT EXISTS idx_reviews_fts ON reviews USING GIN (fts);

-- Knowledge Base FTS column
ALTER TABLE knowledge_base
ADD COLUMN IF NOT EXISTS fts tsvector
GENERATED ALWAYS AS (
  setweight(to_tsvector('simple', coalesce(question, '')), 'A') ||
  setweight(to_tsvector('simple', coalesce(answer, '')), 'B') ||
  setweight(to_tsvector('simple', coalesce(category, '')), 'C')
) STORED;

CREATE INDEX IF NOT EXISTS idx_knowledge_base_fts ON knowledge_base USING GIN (fts);

-- Posts FTS column
ALTER TABLE posts
ADD COLUMN IF NOT EXISTS fts tsvector
GENERATED ALWAYS AS (
  to_tsvector('simple', coalesce(summary, ''))
) STORED;

CREATE INDEX IF NOT EXISTS idx_posts_fts ON posts USING GIN (fts);

-- ============================================================================
-- PART 3: Hybrid Search Functions
-- ============================================================================
-- دمج Full-Text Search مع Semantic Search باستخدام RRF

-- Hybrid Search for Reviews
CREATE OR REPLACE FUNCTION hybrid_search_reviews(
  query_text TEXT,
  query_embedding vector(768),
  location_id_filter UUID,
  match_count INT DEFAULT 10,
  full_text_weight FLOAT DEFAULT 1.0,
  semantic_weight FLOAT DEFAULT 1.0,
  rrf_k INT DEFAULT 60
)
RETURNS TABLE (
  id UUID,
  reviewer_name TEXT,
  comment TEXT,
  star_rating INT,
  review_date TIMESTAMP,
  is_replied BOOLEAN,
  score FLOAT
)
LANGUAGE sql STABLE
AS $$
WITH full_text AS (
  SELECT
    r.id,
    ROW_NUMBER() OVER (ORDER BY ts_rank_cd(r.fts, websearch_to_tsquery('simple', query_text)) DESC) AS rank_ix
  FROM reviews r
  WHERE r.location_id = location_id_filter
    AND r.comment IS NOT NULL
    AND r.fts @@ websearch_to_tsquery('simple', query_text)
  ORDER BY ts_rank_cd(r.fts, websearch_to_tsquery('simple', query_text)) DESC
  LIMIT LEAST(match_count, 30) * 2
),
semantic AS (
  SELECT
    r.id,
    ROW_NUMBER() OVER (ORDER BY r.embedding <=> query_embedding) AS rank_ix
  FROM reviews r
  WHERE r.location_id = location_id_filter
    AND r.embedding IS NOT NULL
    AND r.comment IS NOT NULL
  ORDER BY r.embedding <=> query_embedding
  LIMIT LEAST(match_count, 30) * 2
)
SELECT
  r.id,
  r.reviewer_name,
  r.comment,
  r.star_rating,
  r.review_date,
  r.is_replied,
  (
    COALESCE(1.0 / (rrf_k + ft.rank_ix), 0.0) * full_text_weight +
    COALESCE(1.0 / (rrf_k + sem.rank_ix), 0.0) * semantic_weight
  ) AS score
FROM reviews r
LEFT JOIN full_text ft ON r.id = ft.id
LEFT JOIN semantic sem ON r.id = sem.id
WHERE r.location_id = location_id_filter
  AND (ft.id IS NOT NULL OR sem.id IS NOT NULL)
ORDER BY score DESC
LIMIT match_count;
$$;

-- Hybrid Search for Knowledge Base
CREATE OR REPLACE FUNCTION hybrid_search_knowledge_base(
  query_text TEXT,
  query_embedding vector(768),
  dna_id_filter UUID,
  match_count INT DEFAULT 5,
  full_text_weight FLOAT DEFAULT 1.0,
  semantic_weight FLOAT DEFAULT 1.0,
  rrf_k INT DEFAULT 60
)
RETURNS TABLE (
  id UUID,
  question TEXT,
  answer TEXT,
  category TEXT,
  confidence_score FLOAT,
  score FLOAT
)
LANGUAGE sql STABLE
AS $$
WITH full_text AS (
  SELECT
    kb.id,
    ROW_NUMBER() OVER (ORDER BY ts_rank_cd(kb.fts, websearch_to_tsquery('simple', query_text)) DESC) AS rank_ix
  FROM knowledge_base kb
  WHERE kb.dna_id = dna_id_filter
    AND kb.fts @@ websearch_to_tsquery('simple', query_text)
  ORDER BY ts_rank_cd(kb.fts, websearch_to_tsquery('simple', query_text)) DESC
  LIMIT LEAST(match_count, 30) * 2
),
semantic AS (
  SELECT
    kb.id,
    ROW_NUMBER() OVER (ORDER BY kb.embedding <=> query_embedding) AS rank_ix
  FROM knowledge_base kb
  WHERE kb.dna_id = dna_id_filter
    AND kb.embedding IS NOT NULL
  ORDER BY kb.embedding <=> query_embedding
  LIMIT LEAST(match_count, 30) * 2
)
SELECT
  kb.id,
  kb.question,
  kb.answer,
  kb.category,
  kb.confidence_score,
  (
    COALESCE(1.0 / (rrf_k + ft.rank_ix), 0.0) * full_text_weight +
    COALESCE(1.0 / (rrf_k + sem.rank_ix), 0.0) * semantic_weight
  ) AS score
FROM knowledge_base kb
LEFT JOIN full_text ft ON kb.id = ft.id
LEFT JOIN semantic sem ON kb.id = sem.id
WHERE kb.dna_id = dna_id_filter
  AND (ft.id IS NOT NULL OR sem.id IS NOT NULL)
ORDER BY score DESC
LIMIT match_count;
$$;

-- Simple Keyword Search (fallback)
CREATE OR REPLACE FUNCTION keyword_search_reviews(
  query_text TEXT,
  location_id_filter UUID,
  match_count INT DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  reviewer_name TEXT,
  comment TEXT,
  star_rating INT,
  review_date TIMESTAMP,
  is_replied BOOLEAN,
  rank FLOAT
)
LANGUAGE sql STABLE
AS $$
SELECT
  r.id,
  r.reviewer_name,
  r.comment,
  r.star_rating,
  r.review_date,
  r.is_replied,
  ts_rank_cd(r.fts, websearch_to_tsquery('simple', query_text)) AS rank
FROM reviews r
WHERE r.location_id = location_id_filter
  AND r.comment IS NOT NULL
  AND r.fts @@ websearch_to_tsquery('simple', query_text)
ORDER BY rank DESC
LIMIT match_count;
$$;

-- ============================================================================
-- PART 4: Duplicate Detection Functions
-- ============================================================================

-- Find Similar Reviews
CREATE OR REPLACE FUNCTION find_similar_reviews(
  source_review_id UUID,
  similarity_threshold FLOAT DEFAULT 0.85,
  max_results INT DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  reviewer_name TEXT,
  comment TEXT,
  star_rating INT,
  review_date TIMESTAMP,
  similarity FLOAT
)
LANGUAGE sql STABLE
AS $$
WITH source AS (
  SELECT embedding, location_id, comment
  FROM reviews
  WHERE reviews.id = source_review_id
    AND embedding IS NOT NULL
)
SELECT
  r.id,
  r.reviewer_name,
  r.comment,
  r.star_rating,
  r.review_date,
  1 - (r.embedding <=> source.embedding) AS similarity
FROM reviews r, source
WHERE r.id != source_review_id
  AND r.location_id = source.location_id
  AND r.embedding IS NOT NULL
  AND r.comment IS NOT NULL
  AND 1 - (r.embedding <=> source.embedding) >= similarity_threshold
ORDER BY similarity DESC
LIMIT max_results;
$$;

-- Find Duplicate Reviews in Location
CREATE OR REPLACE FUNCTION find_duplicate_reviews(
  location_id_filter UUID,
  similarity_threshold FLOAT DEFAULT 0.90,
  max_pairs INT DEFAULT 50
)
RETURNS TABLE (
  review1_id UUID,
  review1_text TEXT,
  review1_date TIMESTAMP,
  review2_id UUID,
  review2_text TEXT,
  review2_date TIMESTAMP,
  similarity FLOAT
)
LANGUAGE sql STABLE
AS $$
SELECT
  r1.id AS review1_id,
  r1.comment AS review1_text,
  r1.review_date AS review1_date,
  r2.id AS review2_id,
  r2.comment AS review2_text,
  r2.review_date AS review2_date,
  1 - (r1.embedding <=> r2.embedding) AS similarity
FROM reviews r1
CROSS JOIN reviews r2
WHERE r1.location_id = location_id_filter
  AND r2.location_id = location_id_filter
  AND r1.id < r2.id
  AND r1.embedding IS NOT NULL
  AND r2.embedding IS NOT NULL
  AND r1.comment IS NOT NULL
  AND r2.comment IS NOT NULL
  AND 1 - (r1.embedding <=> r2.embedding) >= similarity_threshold
ORDER BY similarity DESC
LIMIT max_pairs;
$$;

-- Find Similar Knowledge Base Entries
CREATE OR REPLACE FUNCTION find_similar_kb_entries(
  dna_id_filter UUID,
  similarity_threshold FLOAT DEFAULT 0.85,
  max_pairs INT DEFAULT 20
)
RETURNS TABLE (
  kb1_id UUID,
  kb1_question TEXT,
  kb2_id UUID,
  kb2_question TEXT,
  similarity FLOAT
)
LANGUAGE sql STABLE
AS $$
SELECT
  k1.id AS kb1_id,
  k1.question AS kb1_question,
  k2.id AS kb2_id,
  k2.question AS kb2_question,
  1 - (k1.embedding <=> k2.embedding) AS similarity
FROM knowledge_base k1
CROSS JOIN knowledge_base k2
WHERE k1.dna_id = dna_id_filter
  AND k2.dna_id = dna_id_filter
  AND k1.id < k2.id
  AND k1.embedding IS NOT NULL
  AND k2.embedding IS NOT NULL
  AND 1 - (k1.embedding <=> k2.embedding) >= similarity_threshold
ORDER BY similarity DESC
LIMIT max_pairs;
$$;

-- ============================================================================
-- PART 5: Auto-Embedding Staleness Trigger
-- ============================================================================
-- يحدد الـ embedding كـ null عند تغيير المحتوى

CREATE OR REPLACE FUNCTION mark_embedding_stale()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    -- Reviews: check if comment changed
    IF TG_TABLE_NAME = 'reviews' AND OLD.comment IS DISTINCT FROM NEW.comment THEN
      NEW.embedding := NULL;
      NEW.embedding_updated_at := NULL;
    END IF;

    -- Knowledge Base: check if question or answer changed
    IF TG_TABLE_NAME = 'knowledge_base' AND
       (OLD.question IS DISTINCT FROM NEW.question OR OLD.answer IS DISTINCT FROM NEW.answer) THEN
      NEW.embedding := NULL;
      NEW.embedding_updated_at := NULL;
    END IF;

    -- Learned Patterns: check if content changed
    IF TG_TABLE_NAME = 'learned_patterns' AND
       (OLD.question_pattern IS DISTINCT FROM NEW.question_pattern OR OLD.good_answer IS DISTINCT FROM NEW.good_answer) THEN
      NEW.question_embedding := NULL;
    END IF;

    -- Review Patterns: check if topic changed
    IF TG_TABLE_NAME = 'review_patterns' AND OLD.topic IS DISTINCT FROM NEW.topic THEN
      NEW.embedding := NULL;
    END IF;

    -- Business Memory: check if content changed
    IF TG_TABLE_NAME = 'business_memory' AND
       (OLD.key IS DISTINCT FROM NEW.key OR OLD.value IS DISTINCT FROM NEW.value) THEN
      NEW.embedding := NULL;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers (drop first for idempotency)
DROP TRIGGER IF EXISTS reviews_mark_embedding_stale ON reviews;
DROP TRIGGER IF EXISTS knowledge_base_mark_embedding_stale ON knowledge_base;
DROP TRIGGER IF EXISTS learned_patterns_mark_embedding_stale ON learned_patterns;
DROP TRIGGER IF EXISTS review_patterns_mark_embedding_stale ON review_patterns;
DROP TRIGGER IF EXISTS business_memory_mark_embedding_stale ON business_memory;

CREATE TRIGGER reviews_mark_embedding_stale
  BEFORE UPDATE ON reviews
  FOR EACH ROW EXECUTE FUNCTION mark_embedding_stale();

CREATE TRIGGER knowledge_base_mark_embedding_stale
  BEFORE UPDATE ON knowledge_base
  FOR EACH ROW EXECUTE FUNCTION mark_embedding_stale();

CREATE TRIGGER learned_patterns_mark_embedding_stale
  BEFORE UPDATE ON learned_patterns
  FOR EACH ROW EXECUTE FUNCTION mark_embedding_stale();

CREATE TRIGGER review_patterns_mark_embedding_stale
  BEFORE UPDATE ON review_patterns
  FOR EACH ROW EXECUTE FUNCTION mark_embedding_stale();

CREATE TRIGGER business_memory_mark_embedding_stale
  BEFORE UPDATE ON business_memory
  FOR EACH ROW EXECUTE FUNCTION mark_embedding_stale();

-- ============================================================================
-- PART 6: Stats View
-- ============================================================================

CREATE OR REPLACE VIEW pending_embeddings_stats AS
SELECT
  'reviews' as table_name,
  COUNT(*) FILTER (WHERE embedding IS NULL AND comment IS NOT NULL) as pending_count,
  COUNT(*) as total_count
FROM reviews
UNION ALL
SELECT
  'knowledge_base' as table_name,
  COUNT(*) FILTER (WHERE embedding IS NULL) as pending_count,
  COUNT(*) as total_count
FROM knowledge_base
UNION ALL
SELECT
  'learned_patterns' as table_name,
  COUNT(*) FILTER (WHERE question_embedding IS NULL) as pending_count,
  COUNT(*) as total_count
FROM learned_patterns
UNION ALL
SELECT
  'review_patterns' as table_name,
  COUNT(*) FILTER (WHERE embedding IS NULL) as pending_count,
  COUNT(*) as total_count
FROM review_patterns
UNION ALL
SELECT
  'business_memory' as table_name,
  COUNT(*) FILTER (WHERE embedding IS NULL) as pending_count,
  COUNT(*) as total_count
FROM business_memory;

-- ============================================================================
-- PART 7: Sentiment Tracking Functions
-- ============================================================================
-- تتبع وتحليل المشاعر عبر الوقت

-- Get Sentiment Summary for a Location
CREATE OR REPLACE FUNCTION get_sentiment_summary(
  location_id_filter UUID,
  days_back INT DEFAULT 30
)
RETURNS TABLE (
  total_reviews BIGINT,
  positive_count BIGINT,
  neutral_count BIGINT,
  negative_count BIGINT,
  avg_sentiment NUMERIC,
  sentiment_trend NUMERIC
)
LANGUAGE sql STABLE
AS $$
WITH recent_reviews AS (
  SELECT
    id,
    (sentiment_analysis->>'score')::numeric AS score,
    review_date
  FROM reviews
  WHERE location_id = location_id_filter
    AND sentiment_analysis IS NOT NULL
    AND review_date >= NOW() - (days_back || ' days')::interval
),
older_reviews AS (
  SELECT
    (sentiment_analysis->>'score')::numeric AS score
  FROM reviews
  WHERE location_id = location_id_filter
    AND sentiment_analysis IS NOT NULL
    AND review_date >= NOW() - ((days_back * 2) || ' days')::interval
    AND review_date < NOW() - (days_back || ' days')::interval
)
SELECT
  COUNT(*) AS total_reviews,
  COUNT(*) FILTER (WHERE score > 0.3) AS positive_count,
  COUNT(*) FILTER (WHERE score BETWEEN -0.3 AND 0.3) AS neutral_count,
  COUNT(*) FILTER (WHERE score < -0.3) AS negative_count,
  ROUND(AVG(score)::numeric, 3) AS avg_sentiment,
  ROUND(AVG(score) - COALESCE((SELECT AVG(score) FROM older_reviews), AVG(score)), 3) AS sentiment_trend
FROM recent_reviews;
$$;

-- Get Sentiment Timeline for Charts
CREATE OR REPLACE FUNCTION get_sentiment_timeline(
  location_id_filter UUID,
  days_back INT DEFAULT 30,
  granularity TEXT DEFAULT 'day'  -- 'day', 'week', 'month'
)
RETURNS TABLE (
  period_start DATE,
  avg_sentiment NUMERIC,
  review_count BIGINT,
  positive_ratio NUMERIC
)
LANGUAGE sql STABLE
AS $$
SELECT
  DATE_TRUNC(granularity, review_date)::date AS period_start,
  ROUND(AVG((sentiment_analysis->>'score')::numeric)::numeric, 3) AS avg_sentiment,
  COUNT(*) AS review_count,
  ROUND(
    COUNT(*) FILTER (WHERE (sentiment_analysis->>'score')::numeric > 0.3)::numeric /
    NULLIF(COUNT(*)::numeric, 0),
    3
  ) AS positive_ratio
FROM reviews
WHERE location_id = location_id_filter
  AND sentiment_analysis IS NOT NULL
  AND review_date >= NOW() - (days_back || ' days')::interval
GROUP BY DATE_TRUNC(granularity, review_date)
ORDER BY period_start;
$$;

-- Get Top Issues from Negative Reviews
CREATE OR REPLACE FUNCTION get_top_issues(
  location_id_filter UUID,
  days_back INT DEFAULT 30,
  max_issues INT DEFAULT 10
)
RETURNS TABLE (
  issue_category TEXT,
  occurrence_count BIGINT,
  avg_star_rating NUMERIC,
  sample_review_id UUID
)
LANGUAGE sql STABLE
AS $$
SELECT
  unnest(issue_categories) AS issue_category,
  COUNT(*) AS occurrence_count,
  ROUND(AVG(star_rating)::numeric, 2) AS avg_star_rating,
  (ARRAY_AGG(id ORDER BY review_date DESC))[1] AS sample_review_id
FROM reviews
WHERE location_id = location_id_filter
  AND issue_categories IS NOT NULL
  AND array_length(issue_categories, 1) > 0
  AND review_date >= NOW() - (days_back || ' days')::interval
GROUP BY unnest(issue_categories)
ORDER BY occurrence_count DESC
LIMIT max_issues;
$$;

-- ============================================================================
-- PART 8: Trend Analysis Functions
-- ============================================================================
-- تحليل الاتجاهات والأنماط

-- Get Rating Trend with Moving Average
CREATE OR REPLACE FUNCTION get_rating_trend(
  location_id_filter UUID,
  days_back INT DEFAULT 90,
  window_size INT DEFAULT 7
)
RETURNS TABLE (
  period_date DATE,
  daily_rating NUMERIC,
  moving_avg NUMERIC,
  review_count BIGINT,
  trend_direction TEXT
)
LANGUAGE sql STABLE
AS $$
WITH daily_stats AS (
  SELECT
    DATE(review_date) AS period_date,
    ROUND(AVG(star_rating)::numeric, 2) AS daily_rating,
    COUNT(*) AS review_count
  FROM reviews
  WHERE location_id = location_id_filter
    AND review_date >= NOW() - (days_back || ' days')::interval
  GROUP BY DATE(review_date)
),
with_moving_avg AS (
  SELECT
    period_date,
    daily_rating,
    review_count,
    ROUND(AVG(daily_rating) OVER (
      ORDER BY period_date
      ROWS BETWEEN (window_size - 1) PRECEDING AND CURRENT ROW
    )::numeric, 2) AS moving_avg,
    LAG(daily_rating, window_size) OVER (ORDER BY period_date) AS prev_rating
  FROM daily_stats
)
SELECT
  period_date,
  daily_rating,
  moving_avg,
  review_count,
  CASE
    WHEN prev_rating IS NULL THEN 'stable'
    WHEN moving_avg > prev_rating + 0.1 THEN 'up'
    WHEN moving_avg < prev_rating - 0.1 THEN 'down'
    ELSE 'stable'
  END AS trend_direction
FROM with_moving_avg
ORDER BY period_date;
$$;

-- Get Weekly Comparison
CREATE OR REPLACE FUNCTION get_weekly_comparison(
  location_id_filter UUID
)
RETURNS TABLE (
  metric_name TEXT,
  this_week NUMERIC,
  last_week NUMERIC,
  change_percent NUMERIC,
  change_direction TEXT
)
LANGUAGE sql STABLE
AS $$
WITH this_week AS (
  SELECT
    ROUND(AVG(star_rating)::numeric, 2) AS avg_rating,
    COUNT(*) AS review_count,
    COUNT(*) FILTER (WHERE is_replied) AS replied_count,
    ROUND(AVG((sentiment_analysis->>'score')::numeric)::numeric, 3) AS avg_sentiment
  FROM reviews
  WHERE location_id = location_id_filter
    AND review_date >= NOW() - INTERVAL '7 days'
),
last_week AS (
  SELECT
    ROUND(AVG(star_rating)::numeric, 2) AS avg_rating,
    COUNT(*) AS review_count,
    COUNT(*) FILTER (WHERE is_replied) AS replied_count,
    ROUND(AVG((sentiment_analysis->>'score')::numeric)::numeric, 3) AS avg_sentiment
  FROM reviews
  WHERE location_id = location_id_filter
    AND review_date >= NOW() - INTERVAL '14 days'
    AND review_date < NOW() - INTERVAL '7 days'
)
SELECT 'Average Rating' AS metric_name,
  tw.avg_rating AS this_week,
  lw.avg_rating AS last_week,
  CASE WHEN lw.avg_rating > 0
    THEN ROUND(((tw.avg_rating - lw.avg_rating) / lw.avg_rating * 100)::numeric, 1)
    ELSE 0 END AS change_percent,
  CASE WHEN tw.avg_rating > lw.avg_rating THEN 'up'
       WHEN tw.avg_rating < lw.avg_rating THEN 'down'
       ELSE 'stable' END AS change_direction
FROM this_week tw, last_week lw
UNION ALL
SELECT 'Review Count',
  tw.review_count::numeric,
  lw.review_count::numeric,
  CASE WHEN lw.review_count > 0
    THEN ROUND(((tw.review_count - lw.review_count)::numeric / lw.review_count * 100)::numeric, 1)
    ELSE 0 END,
  CASE WHEN tw.review_count > lw.review_count THEN 'up'
       WHEN tw.review_count < lw.review_count THEN 'down'
       ELSE 'stable' END
FROM this_week tw, last_week lw
UNION ALL
SELECT 'Average Sentiment',
  tw.avg_sentiment,
  lw.avg_sentiment,
  CASE WHEN lw.avg_sentiment IS NOT NULL AND lw.avg_sentiment != 0
    THEN ROUND(((tw.avg_sentiment - lw.avg_sentiment) / ABS(lw.avg_sentiment) * 100)::numeric, 1)
    ELSE 0 END,
  CASE WHEN tw.avg_sentiment > lw.avg_sentiment THEN 'up'
       WHEN tw.avg_sentiment < lw.avg_sentiment THEN 'down'
       ELSE 'stable' END
FROM this_week tw, last_week lw;
$$;

-- ============================================================================
-- PART 9: Anomaly Detection Functions
-- ============================================================================
-- اكتشاف الشذوذ والمشاكل

-- Detect Rating Anomalies
CREATE OR REPLACE FUNCTION detect_rating_anomalies(
  location_id_filter UUID,
  sensitivity NUMERIC DEFAULT 2.0  -- Standard deviations
)
RETURNS TABLE (
  anomaly_date DATE,
  daily_rating NUMERIC,
  expected_rating NUMERIC,
  deviation NUMERIC,
  anomaly_type TEXT,
  severity TEXT
)
LANGUAGE sql STABLE
AS $$
WITH daily_stats AS (
  SELECT
    DATE(review_date) AS day,
    AVG(star_rating) AS daily_avg,
    COUNT(*) AS review_count
  FROM reviews
  WHERE location_id = location_id_filter
    AND review_date >= NOW() - INTERVAL '90 days'
  GROUP BY DATE(review_date)
),
overall_stats AS (
  SELECT
    AVG(daily_avg) AS mean_rating,
    STDDEV(daily_avg) AS stddev_rating
  FROM daily_stats
)
SELECT
  ds.day AS anomaly_date,
  ROUND(ds.daily_avg::numeric, 2) AS daily_rating,
  ROUND(os.mean_rating::numeric, 2) AS expected_rating,
  ROUND(ABS(ds.daily_avg - os.mean_rating)::numeric, 2) AS deviation,
  CASE
    WHEN ds.daily_avg < os.mean_rating THEN 'rating_drop'
    ELSE 'rating_spike'
  END AS anomaly_type,
  CASE
    WHEN ABS(ds.daily_avg - os.mean_rating) > os.stddev_rating * 3 THEN 'critical'
    WHEN ABS(ds.daily_avg - os.mean_rating) > os.stddev_rating * 2 THEN 'warning'
    ELSE 'info'
  END AS severity
FROM daily_stats ds, overall_stats os
WHERE os.stddev_rating > 0
  AND ABS(ds.daily_avg - os.mean_rating) > os.stddev_rating * sensitivity
  AND ds.review_count >= 3  -- At least 3 reviews to be significant
ORDER BY ds.day DESC
LIMIT 20;
$$;

-- Detect Review Volume Anomalies
CREATE OR REPLACE FUNCTION detect_volume_anomalies(
  location_id_filter UUID,
  sensitivity NUMERIC DEFAULT 2.0
)
RETURNS TABLE (
  anomaly_date DATE,
  review_count BIGINT,
  expected_count NUMERIC,
  deviation_percent NUMERIC,
  anomaly_type TEXT,
  severity TEXT
)
LANGUAGE sql STABLE
AS $$
WITH daily_counts AS (
  SELECT
    DATE(review_date) AS day,
    COUNT(*) AS daily_count
  FROM reviews
  WHERE location_id = location_id_filter
    AND review_date >= NOW() - INTERVAL '90 days'
  GROUP BY DATE(review_date)
),
overall_stats AS (
  SELECT
    AVG(daily_count) AS mean_count,
    STDDEV(daily_count) AS stddev_count
  FROM daily_counts
)
SELECT
  dc.day AS anomaly_date,
  dc.daily_count AS review_count,
  ROUND(os.mean_count::numeric, 1) AS expected_count,
  ROUND(((dc.daily_count - os.mean_count) / NULLIF(os.mean_count, 0) * 100)::numeric, 1) AS deviation_percent,
  CASE
    WHEN dc.daily_count > os.mean_count THEN 'review_surge'
    ELSE 'review_drop'
  END AS anomaly_type,
  CASE
    WHEN ABS(dc.daily_count - os.mean_count) > os.stddev_count * 3 THEN 'critical'
    WHEN ABS(dc.daily_count - os.mean_count) > os.stddev_count * 2 THEN 'warning'
    ELSE 'info'
  END AS severity
FROM daily_counts dc, overall_stats os
WHERE os.stddev_count > 0
  AND ABS(dc.daily_count - os.mean_count) > os.stddev_count * sensitivity
ORDER BY dc.day DESC
LIMIT 20;
$$;

-- Detect Negative Sentiment Clusters
CREATE OR REPLACE FUNCTION detect_negative_clusters(
  location_id_filter UUID,
  window_hours INT DEFAULT 48,
  threshold INT DEFAULT 3
)
RETURNS TABLE (
  cluster_start TIMESTAMP,
  cluster_end TIMESTAMP,
  negative_count BIGINT,
  avg_sentiment NUMERIC,
  review_ids UUID[]
)
LANGUAGE sql STABLE
AS $$
WITH negative_reviews AS (
  SELECT
    id,
    review_date,
    (sentiment_analysis->>'score')::numeric AS sentiment_score
  FROM reviews
  WHERE location_id = location_id_filter
    AND sentiment_analysis IS NOT NULL
    AND (sentiment_analysis->>'score')::numeric < -0.3
    AND review_date >= NOW() - INTERVAL '30 days'
),
clustered AS (
  SELECT
    id,
    review_date,
    sentiment_score,
    COUNT(*) OVER (
      ORDER BY review_date
      RANGE BETWEEN (window_hours || ' hours')::interval PRECEDING AND CURRENT ROW
    ) AS cluster_count
  FROM negative_reviews
)
SELECT
  MIN(review_date) AS cluster_start,
  MAX(review_date) AS cluster_end,
  COUNT(*) AS negative_count,
  ROUND(AVG(sentiment_score)::numeric, 3) AS avg_sentiment,
  ARRAY_AGG(id ORDER BY review_date) AS review_ids
FROM clustered
WHERE cluster_count >= threshold
GROUP BY DATE_TRUNC('day', review_date)
ORDER BY cluster_start DESC
LIMIT 10;
$$;

-- ============================================================================
-- PART 10: Smart Recommendations Functions
-- ============================================================================
-- توصيات ذكية بناءً على الأنماط والتاريخ

-- Get Learned Patterns for Recommendations
CREATE OR REPLACE FUNCTION get_learned_patterns_stats(
  location_id_filter UUID
)
RETURNS TABLE (
  pattern_type TEXT,
  total_patterns BIGINT,
  avg_success_count NUMERIC,
  most_used_tools TEXT[],
  last_learned_at TIMESTAMP
)
LANGUAGE sql STABLE
AS $$
SELECT
  source_type AS pattern_type,
  COUNT(DISTINCT lp.id) AS total_patterns,
  ROUND(AVG(lp.success_count)::numeric, 1) AS avg_success_count,
  COALESCE(
    ARRAY_AGG(DISTINCT tool_item) FILTER (WHERE tool_item IS NOT NULL),
    '{}'::TEXT[]
  ) AS most_used_tools,
  MAX(lp.last_used_at) AS last_learned_at
FROM learned_patterns lp
LEFT JOIN LATERAL (
  SELECT jsonb_array_elements_text(lp.tools_used) AS tool_item
  WHERE lp.tools_used IS NOT NULL AND jsonb_array_length(lp.tools_used) > 0
) AS tools_expanded ON true
WHERE lp.location_id = location_id_filter
GROUP BY lp.source_type;
$$;

-- Get Business Memory Stats
CREATE OR REPLACE FUNCTION get_memory_stats(
  location_id_filter UUID
)
RETURNS TABLE (
  memory_type TEXT,
  total_memories BIGINT,
  avg_confidence NUMERIC,
  avg_usage_count NUMERIC,
  most_recent TIMESTAMP
)
LANGUAGE sql STABLE
AS $$
SELECT
  memory_type,
  COUNT(*) AS total_memories,
  ROUND(AVG(confidence)::numeric, 2) AS avg_confidence,
  ROUND(AVG(usage_count)::numeric, 1) AS avg_usage_count,
  MAX(last_used_at) AS most_recent
FROM business_memory
WHERE location_id = location_id_filter
GROUP BY memory_type
ORDER BY total_memories DESC;
$$;

-- Get Similar Past Responses (for response suggestions)
CREATE OR REPLACE FUNCTION get_similar_responses(
  location_id_filter UUID,
  query_embedding vector(768),
  similarity_threshold FLOAT DEFAULT 0.7,
  max_results INT DEFAULT 5
)
RETURNS TABLE (
  pattern_id UUID,
  question_pattern TEXT,
  good_answer TEXT,
  success_count INT,
  tools_used JSONB,
  similarity FLOAT
)
LANGUAGE sql STABLE
AS $$
SELECT
  lp.id AS pattern_id,
  lp.question_pattern,
  lp.good_answer,
  lp.success_count,
  lp.tools_used,
  1 - (lp.question_embedding <=> query_embedding) AS similarity
FROM learned_patterns lp
WHERE lp.location_id = location_id_filter
  AND lp.question_embedding IS NOT NULL
  AND lp.good_answer IS NOT NULL
  AND 1 - (lp.question_embedding <=> query_embedding) >= similarity_threshold
ORDER BY similarity DESC
LIMIT max_results;
$$;

-- Get Response Improvement Suggestions
CREATE OR REPLACE FUNCTION get_response_suggestions(
  location_id_filter UUID,
  review_star_rating INT
)
RETURNS TABLE (
  suggestion_type TEXT,
  suggestion TEXT,
  confidence NUMERIC,
  based_on TEXT
)
LANGUAGE sql STABLE
AS $$
-- Get suggestions based on successful responses for similar rating
WITH successful_responses AS (
  SELECT
    lp.good_answer,
    lp.success_count,
    r.star_rating
  FROM learned_patterns lp
  INNER JOIN reviews r ON r.location_id = lp.location_id
  WHERE lp.location_id = location_id_filter
    AND lp.good_answer IS NOT NULL
    AND lp.success_count > 2
    AND r.star_rating = review_star_rating
  LIMIT 5
),
preference_suggestions AS (
  SELECT
    bm.key,
    bm.value,
    bm.confidence
  FROM business_memory bm
  WHERE bm.location_id = location_id_filter
    AND bm.memory_type = 'preference'
    AND bm.key IN ('response_style', 'response_length', 'emoji_preference')
)
SELECT
  'response_style' AS suggestion_type,
  COALESCE(ps.value->>'style', 'professional') AS suggestion,
  COALESCE(ps.confidence, 0.5) AS confidence,
  CASE WHEN ps.key IS NOT NULL THEN 'User preference' ELSE 'Default' END AS based_on
FROM preference_suggestions ps
WHERE ps.key = 'response_style'
UNION ALL
SELECT
  'response_length',
  COALESCE(ps.value->>'length', 'medium'),
  COALESCE(ps.confidence, 0.5),
  CASE WHEN ps.key IS NOT NULL THEN 'User preference' ELSE 'Default' END
FROM preference_suggestions ps
WHERE ps.key = 'response_length'
UNION ALL
SELECT
  'successful_pattern_count',
  COUNT(*)::text,
  0.8,
  'Learning history'
FROM successful_responses;
$$;

-- ============================================================================
-- PART 11: Auto-Categorization Functions
-- ============================================================================
-- تصنيف تلقائي للمراجعات

-- Analyze Review Categories Distribution
CREATE OR REPLACE FUNCTION get_category_distribution(
  location_id_filter UUID,
  days_back INT DEFAULT 30
)
RETURNS TABLE (
  category TEXT,
  review_count BIGINT,
  avg_star_rating NUMERIC,
  avg_sentiment NUMERIC,
  trend TEXT
)
LANGUAGE sql STABLE
AS $$
WITH recent_categories AS (
  SELECT
    unnest(issue_categories) AS category,
    star_rating,
    (sentiment_analysis->>'score')::numeric AS sentiment,
    review_date
  FROM reviews
  WHERE location_id = location_id_filter
    AND issue_categories IS NOT NULL
    AND array_length(issue_categories, 1) > 0
    AND review_date >= NOW() - (days_back || ' days')::interval
),
older_categories AS (
  SELECT
    unnest(issue_categories) AS category,
    COUNT(*) AS old_count
  FROM reviews
  WHERE location_id = location_id_filter
    AND issue_categories IS NOT NULL
    AND review_date >= NOW() - ((days_back * 2) || ' days')::interval
    AND review_date < NOW() - (days_back || ' days')::interval
  GROUP BY unnest(issue_categories)
)
SELECT
  rc.category,
  COUNT(*) AS review_count,
  ROUND(AVG(rc.star_rating)::numeric, 2) AS avg_star_rating,
  ROUND(AVG(rc.sentiment)::numeric, 3) AS avg_sentiment,
  CASE
    WHEN COUNT(*) > COALESCE(oc.old_count, 0) * 1.2 THEN 'increasing'
    WHEN COUNT(*) < COALESCE(oc.old_count, 0) * 0.8 THEN 'decreasing'
    ELSE 'stable'
  END AS trend
FROM recent_categories rc
LEFT JOIN older_categories oc ON rc.category = oc.category
GROUP BY rc.category, oc.old_count
ORDER BY review_count DESC;
$$;

-- ============================================================================
-- PART 12: Rating Prediction Helpers
-- ============================================================================
-- مساعدات توقع التقييم

-- Get Rating Factors for Location
CREATE OR REPLACE FUNCTION get_rating_factors(
  location_id_filter UUID
)
RETURNS TABLE (
  factor_name TEXT,
  factor_value NUMERIC,
  impact_direction TEXT,
  significance TEXT
)
LANGUAGE sql STABLE
AS $$
WITH stats AS (
  SELECT
    AVG(star_rating) AS avg_rating,
    STDDEV(star_rating) AS rating_stddev,
    COUNT(*) AS total_reviews,
    COUNT(*) FILTER (WHERE is_replied) AS replied_count,
    AVG(CASE WHEN is_replied THEN star_rating END) AS avg_replied_rating,
    AVG(CASE WHEN NOT is_replied THEN star_rating END) AS avg_unreplied_rating,
    COUNT(*) FILTER (WHERE review_date >= NOW() - INTERVAL '7 days') AS reviews_this_week,
    COUNT(*) FILTER (WHERE review_date >= NOW() - INTERVAL '14 days' AND review_date < NOW() - INTERVAL '7 days') AS reviews_last_week
  FROM reviews
  WHERE location_id = location_id_filter
)
SELECT 'response_rate' AS factor_name,
  ROUND((replied_count::numeric / NULLIF(total_reviews, 0) * 100)::numeric, 1) AS factor_value,
  CASE WHEN replied_count::numeric / NULLIF(total_reviews, 0) > 0.8 THEN 'positive' ELSE 'negative' END AS impact_direction,
  'high' AS significance
FROM stats
UNION ALL
SELECT 'review_velocity',
  reviews_this_week::numeric,
  CASE WHEN reviews_this_week > reviews_last_week THEN 'increasing' ELSE 'decreasing' END,
  'medium'
FROM stats
UNION ALL
SELECT 'rating_stability',
  ROUND(rating_stddev::numeric, 2),
  CASE WHEN rating_stddev < 1 THEN 'positive' ELSE 'negative' END,
  'medium'
FROM stats
UNION ALL
SELECT 'reply_impact',
  ROUND((avg_replied_rating - COALESCE(avg_unreplied_rating, avg_rating))::numeric, 2),
  CASE WHEN avg_replied_rating > avg_unreplied_rating THEN 'positive' ELSE 'negative' END,
  'high'
FROM stats;
$$;

-- ============================================================================
-- Done!
-- ============================================================================
-- الآن عندك:
-- ✅ HNSW Indexes - بحث سريع 10x-100x
-- ✅ Full-Text Search - بحث بالكلمات
-- ✅ Hybrid Search - دمج البحثين
-- ✅ Duplicate Detection - اكتشاف التكرارات
-- ✅ Auto-Staleness Triggers - تحديث تلقائي
-- ✅ Stats View - إحصائيات
-- ✅ Sentiment Tracking - تتبع المشاعر
-- ✅ Trend Analysis - تحليل الاتجاهات
-- ✅ Anomaly Detection - اكتشاف الشذوذ
-- ✅ Smart Recommendations - توصيات ذكية
-- ✅ Auto-Categorization - تصنيف تلقائي
-- ✅ Rating Prediction Helpers - مساعدات توقع التقييم
-- ============================================================================
