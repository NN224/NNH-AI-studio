CREATE TABLE IF NOT EXISTS "answers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid NOT NULL,
	"google_answer_id" text NOT NULL,
	"author_name" text NOT NULL,
	"author_photo_url" text,
	"author_type" text,
	"text" text NOT NULL,
	"upvote_count" integer DEFAULT 0,
	"is_owner_answer" boolean DEFAULT false,
	"answer_date" timestamp NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "answers_google_answer_id_unique" UNIQUE("google_answer_id")
);
--> statement-breakpoint
ALTER TABLE "answers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"google_question_id" text NOT NULL,
	"author_name" text NOT NULL,
	"author_photo_url" text,
	"author_type" text,
	"text" text NOT NULL,
	"upvote_count" integer DEFAULT 0,
	"total_answer_count" integer DEFAULT 0,
	"is_answered" boolean DEFAULT false,
	"question_date" timestamp NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "questions_google_question_id_unique" UNIQUE("google_question_id")
);
--> statement-breakpoint
ALTER TABLE "questions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'answers_question_id_questions_id_fk'
  ) THEN
    ALTER TABLE "answers" ADD CONSTRAINT "answers_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END;
$$;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'questions_location_id_locations_id_fk'
  ) THEN
    ALTER TABLE "questions" ADD CONSTRAINT "questions_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END;
$$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "answers_question_id_idx" ON "answers" USING btree ("question_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "answers_is_owner_idx" ON "answers" USING btree ("is_owner_answer");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "questions_location_id_idx" ON "questions" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "questions_is_answered_idx" ON "questions" USING btree ("is_answered");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "questions_date_idx" ON "questions" USING btree ("question_date");--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'answers_select_own'
  ) THEN
    CREATE POLICY "answers_select_own" ON "answers" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("answers"."question_id" IN (
        SELECT q.id FROM questions q
        INNER JOIN locations l ON q.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END;
$$;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'answers_insert_own'
  ) THEN
    CREATE POLICY "answers_insert_own" ON "answers" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("answers"."question_id" IN (
        SELECT q.id FROM questions q
        INNER JOIN locations l ON q.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END;
$$;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'answers_update_own'
  ) THEN
    CREATE POLICY "answers_update_own" ON "answers" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("answers"."question_id" IN (
        SELECT q.id FROM questions q
        INNER JOIN locations l ON q.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END;
$$;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'answers_delete_own'
  ) THEN
    CREATE POLICY "answers_delete_own" ON "answers" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("answers"."question_id" IN (
        SELECT q.id FROM questions q
        INNER JOIN locations l ON q.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END;
$$;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'questions_select_own'
  ) THEN
    CREATE POLICY "questions_select_own" ON "questions" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("questions"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END;
$$;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'questions_insert_own'
  ) THEN
    CREATE POLICY "questions_insert_own" ON "questions" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("questions"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END;
$$;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'questions_update_own'
  ) THEN
    CREATE POLICY "questions_update_own" ON "questions" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("questions"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END;
$$;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'questions_delete_own'
  ) THEN
    CREATE POLICY "questions_delete_own" ON "questions" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("questions"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));
  END IF;
END;
$$;