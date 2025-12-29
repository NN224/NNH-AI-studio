DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'language_style') THEN
        CREATE TYPE "public"."language_style" AS ENUM('modern', 'traditional', 'direct');
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'voice_tone') THEN
        CREATE TYPE "public"."voice_tone" AS ENUM('formal', 'casual', 'friendly', 'witty', 'empathetic');
    END IF;
END
$$;

CREATE TABLE IF NOT EXISTS "business_dna" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"voice_tone" "voice_tone" DEFAULT 'friendly' NOT NULL,
	"language_style" "language_style" DEFAULT 'modern' NOT NULL,
	"use_emojis" boolean DEFAULT true NOT NULL,
	"signature" text,
	"business_type" text NOT NULL,
	"key_services" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"keywords" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"contact_phone" text,
	"contact_email" text,
	"refund_policy" text,
	"booking_policy" text,
	"never_mention" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"allow_discount_offers" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_dna_location_id_unique" UNIQUE("location_id")
);

ALTER TABLE "business_dna" ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS "chats" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"location_id" uuid,
	"title" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

ALTER TABLE "chats" ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS "keywords" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"term" text NOT NULL,
	"current_rank" integer,
	"previous_rank" integer,
	"last_check" timestamp,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

ALTER TABLE "keywords" ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"chat_id" uuid NOT NULL,
	"role" text NOT NULL,
	"content" text,
	"tool_calls" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);

ALTER TABLE "messages" ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS "rank_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"keyword_id" uuid NOT NULL,
	"rank" integer NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL
);

ALTER TABLE "rank_history" ENABLE ROW LEVEL SECURITY;

-- Q&A schema was deprecated and removed.
-- Destructive DROP POLICY and DROP TABLE statements for "answers" and "questions" are intentionally disabled to avoid data loss.

ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "special_hours" jsonb;

ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "logo_url" text;

ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "cover_url" text;

ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "embedding" vector(768);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'business_dna_location_id_locations_id_fk') THEN
        ALTER TABLE "business_dna" ADD CONSTRAINT "business_dna_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chats_user_id_profiles_id_fk') THEN
        ALTER TABLE "chats" ADD CONSTRAINT "chats_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chats_location_id_locations_id_fk') THEN
        ALTER TABLE "chats" ADD CONSTRAINT "chats_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE set null ON UPDATE no action;
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'keywords_location_id_locations_id_fk') THEN
        ALTER TABLE "keywords" ADD CONSTRAINT "keywords_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'messages_chat_id_chats_id_fk') THEN
        ALTER TABLE "messages" ADD CONSTRAINT "messages_chat_id_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE cascade ON UPDATE no action;
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rank_history_keyword_id_keywords_id_fk') THEN
        ALTER TABLE "rank_history" ADD CONSTRAINT "rank_history_keyword_id_keywords_id_fk" FOREIGN KEY ("keyword_id") REFERENCES "public"."keywords"("id") ON DELETE cascade ON UPDATE no action;
    END IF;
END
$$;

CREATE INDEX IF NOT EXISTS "business_dna_location_id_idx" ON "business_dna" USING btree ("location_id");

CREATE INDEX IF NOT EXISTS "chats_user_id_idx" ON "chats" USING btree ("user_id");

CREATE INDEX IF NOT EXISTS "chats_location_id_idx" ON "chats" USING btree ("location_id");

CREATE INDEX IF NOT EXISTS "chats_created_at_idx" ON "chats" USING btree ("created_at");

CREATE INDEX IF NOT EXISTS "keywords_location_id_idx" ON "keywords" USING btree ("location_id");

CREATE INDEX IF NOT EXISTS "keywords_term_idx" ON "keywords" USING btree ("term");

CREATE INDEX IF NOT EXISTS "messages_chat_id_idx" ON "messages" USING btree ("chat_id");

CREATE INDEX IF NOT EXISTS "messages_created_at_idx" ON "messages" USING btree ("created_at");

CREATE INDEX IF NOT EXISTS "messages_role_idx" ON "messages" USING btree ("role");

CREATE INDEX IF NOT EXISTS "rank_history_keyword_id_idx" ON "rank_history" USING btree ("keyword_id");

CREATE INDEX IF NOT EXISTS "rank_history_date_idx" ON "rank_history" USING btree ("date");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'business_dna_select_own') THEN
        CREATE POLICY "business_dna_select_own" ON "business_dna" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("business_dna"."location_id" IN (
            SELECT l.id FROM locations l
            INNER JOIN google_accounts ga ON l.account_id = ga.id
            WHERE ga.profile_id = auth.uid()
          ));
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'business_dna_insert_own') THEN
        CREATE POLICY "business_dna_insert_own" ON "business_dna" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("business_dna"."location_id" IN (
            SELECT l.id FROM locations l
            INNER JOIN google_accounts ga ON l.account_id = ga.id
            WHERE ga.profile_id = auth.uid()
          ));
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'business_dna_update_own') THEN
        CREATE POLICY "business_dna_update_own" ON "business_dna" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("business_dna"."location_id" IN (
            SELECT l.id FROM locations l
            INNER JOIN google_accounts ga ON l.account_id = ga.id
            WHERE ga.profile_id = auth.uid()
          ));
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'business_dna_delete_own') THEN
        CREATE POLICY "business_dna_delete_own" ON "business_dna" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("business_dna"."location_id" IN (
            SELECT l.id FROM locations l
            INNER JOIN google_accounts ga ON l.account_id = ga.id
            WHERE ga.profile_id = auth.uid()
          ));
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'chats_select_own') THEN
        CREATE POLICY "chats_select_own" ON "chats" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("chats"."user_id" = auth.uid());
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'chats_insert_own') THEN
        CREATE POLICY "chats_insert_own" ON "chats" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("chats"."user_id" = auth.uid());
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'chats_update_own') THEN
        CREATE POLICY "chats_update_own" ON "chats" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("chats"."user_id" = auth.uid());
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'chats_delete_own') THEN
        CREATE POLICY "chats_delete_own" ON "chats" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("chats"."user_id" = auth.uid());
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'keywords_select_own') THEN
        CREATE POLICY "keywords_select_own" ON "keywords" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("keywords"."location_id" IN (
            SELECT l.id FROM locations l
            INNER JOIN google_accounts ga ON l.account_id = ga.id
            WHERE ga.profile_id = auth.uid()
          ));
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'keywords_insert_own') THEN
        CREATE POLICY "keywords_insert_own" ON "keywords" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("keywords"."location_id" IN (
            SELECT l.id FROM locations l
            INNER JOIN google_accounts ga ON l.account_id = ga.id
            WHERE ga.profile_id = auth.uid()
          ));
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'keywords_update_own') THEN
        CREATE POLICY "keywords_update_own" ON "keywords" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("keywords"."location_id" IN (
            SELECT l.id FROM locations l
            INNER JOIN google_accounts ga ON l.account_id = ga.id
            WHERE ga.profile_id = auth.uid()
          ));
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'keywords_delete_own') THEN
        CREATE POLICY "keywords_delete_own" ON "keywords" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("keywords"."location_id" IN (
            SELECT l.id FROM locations l
            INNER JOIN google_accounts ga ON l.account_id = ga.id
            WHERE ga.profile_id = auth.uid()
          ));
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'messages_select_own') THEN
        CREATE POLICY "messages_select_own" ON "messages" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("messages"."chat_id" IN (
            SELECT id FROM chats WHERE user_id = auth.uid()
          ));
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'messages_insert_own') THEN
        CREATE POLICY "messages_insert_own" ON "messages" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("messages"."chat_id" IN (
            SELECT id FROM chats WHERE user_id = auth.uid()
          ));
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'messages_update_own') THEN
        CREATE POLICY "messages_update_own" ON "messages" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("messages"."chat_id" IN (
            SELECT id FROM chats WHERE user_id = auth.uid()
          ));
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'messages_delete_own') THEN
        CREATE POLICY "messages_delete_own" ON "messages" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("messages"."chat_id" IN (
            SELECT id FROM chats WHERE user_id = auth.uid()
          ));
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'rank_history_select_own') THEN
        CREATE POLICY "rank_history_select_own" ON "rank_history" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("rank_history"."keyword_id" IN (
            SELECT k.id FROM keywords k
            INNER JOIN locations l ON k.location_id = l.id
            INNER JOIN google_accounts ga ON l.account_id = ga.id
            WHERE ga.profile_id = auth.uid()
          ));
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'rank_history_insert_own') THEN
        CREATE POLICY "rank_history_insert_own" ON "rank_history" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("rank_history"."keyword_id" IN (
            SELECT k.id FROM keywords k
            INNER JOIN locations l ON k.location_id = l.id
            INNER JOIN google_accounts ga ON l.account_id = ga.id
            WHERE ga.profile_id = auth.uid()
          ));
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'rank_history_update_own') THEN
        CREATE POLICY "rank_history_update_own" ON "rank_history" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("rank_history"."keyword_id" IN (
            SELECT k.id FROM keywords k
            INNER JOIN locations l ON k.location_id = l.id
            INNER JOIN google_accounts ga ON l.account_id = ga.id
            WHERE ga.profile_id = auth.uid()
          ));
    END IF;
END
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND policyname = 'rank_history_delete_own') THEN
        CREATE POLICY "rank_history_delete_own" ON "rank_history" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("rank_history"."keyword_id" IN (
            SELECT k.id FROM keywords k
            INNER JOIN locations l ON k.location_id = l.id
            INNER JOIN google_accounts ga ON l.account_id = ga.id
            WHERE ga.profile_id = auth.uid()
          ));
    END IF;
END
$$;