-- Migration: Drop Q&A tables
-- Reason: Google My Business Q&A API was deprecated on November 3, 2025
-- See: https://developers.google.com/my-business/reference/rest/v4/accounts.locations.questions

-- Drop answers table first (has foreign key to questions)
DROP TABLE IF EXISTS "answers" CASCADE;

-- Drop questions table
DROP TABLE IF EXISTS "questions" CASCADE;

-- Migration disabled intentionally.
-- Google My Business Q&A feature was deprecated by Google.
-- Tables (answers, questions) are retained in production for data safety.
-- If removal is ever required, it must be done manually after backup and audit.
-- This migration is kept as historical documentation only.