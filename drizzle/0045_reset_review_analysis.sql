-- Migration: Reset review analysis to fix pattern detection
-- This resets analyzedAt so all reviews get re-analyzed on next sync
-- Also clears review_patterns to rebuild with correct positive/negative detection

-- Step 1: Reset analyzedAt for all reviews (forces re-analysis)
UPDATE reviews SET analyzed_at = NULL;

-- Step 2: Clear existing patterns (will be rebuilt correctly)
DELETE FROM review_patterns;

-- Note: After deploying this migration, users need to trigger a sync
-- to re-analyze their reviews and rebuild patterns
