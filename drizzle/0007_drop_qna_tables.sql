-- Migration: Drop Q&A tables
-- Reason: Google My Business Q&A API was deprecated on November 3, 2025
-- See: https://developers.google.com/my-business/reference/rest/v4/accounts.locations.questions

-- Drop answers table first (has foreign key to questions)
DROP TABLE IF EXISTS "answers" CASCADE;

-- Drop questions table
DROP TABLE IF EXISTS "questions" CASCADE;
