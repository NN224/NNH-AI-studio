-- Fix mark_embedding_stale trigger function
-- Problem: The trigger was trying to access columns from other tables (e.g., question/answer from knowledge_base)
-- even when running on the reviews table, causing "record has no field" errors.
-- Solution: Check TG_TABLE_NAME first before accessing table-specific columns.

CREATE OR REPLACE FUNCTION mark_embedding_stale()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    -- Reviews: check if comment changed
    IF TG_TABLE_NAME = 'reviews' THEN
      IF OLD.comment IS DISTINCT FROM NEW.comment THEN
        NEW.embedding := NULL;
        NEW.embedding_updated_at := NULL;
      END IF;
      RETURN NEW;
    END IF;

    -- Knowledge Base: check if question or answer changed
    IF TG_TABLE_NAME = 'knowledge_base' THEN
      IF OLD.question IS DISTINCT FROM NEW.question OR OLD.answer IS DISTINCT FROM NEW.answer THEN
        NEW.embedding := NULL;
        NEW.embedding_updated_at := NULL;
      END IF;
      RETURN NEW;
    END IF;

    -- Learned Patterns: check if content changed
    IF TG_TABLE_NAME = 'learned_patterns' THEN
      IF OLD.question_pattern IS DISTINCT FROM NEW.question_pattern OR OLD.good_answer IS DISTINCT FROM NEW.good_answer THEN
        NEW.question_embedding := NULL;
      END IF;
      RETURN NEW;
    END IF;

    -- Review Patterns: check if topic changed
    IF TG_TABLE_NAME = 'review_patterns' THEN
      IF OLD.topic IS DISTINCT FROM NEW.topic THEN
        NEW.embedding := NULL;
      END IF;
      RETURN NEW;
    END IF;

    -- Business Memory: check if content changed
    IF TG_TABLE_NAME = 'business_memory' THEN
      IF OLD.key IS DISTINCT FROM NEW.key OR OLD.value IS DISTINCT FROM NEW.value THEN
        NEW.embedding := NULL;
      END IF;
      RETURN NEW;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
