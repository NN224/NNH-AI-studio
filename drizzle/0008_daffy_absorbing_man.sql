CREATE TYPE "public"."language_style" AS ENUM('modern', 'traditional', 'direct');--> statement-breakpoint
CREATE TYPE "public"."voice_tone" AS ENUM('formal', 'casual', 'friendly', 'witty', 'empathetic');--> statement-breakpoint
CREATE TABLE "business_dna" (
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
--> statement-breakpoint
ALTER TABLE "business_dna" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "chats" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"location_id" uuid,
	"title" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "chats" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "keywords" (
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
--> statement-breakpoint
ALTER TABLE "keywords" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"chat_id" uuid NOT NULL,
	"role" text NOT NULL,
	"content" text,
	"tool_calls" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "messages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "rank_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"keyword_id" uuid NOT NULL,
	"rank" integer NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "rank_history" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP POLICY "answers_select_own" ON "answers" CASCADE;--> statement-breakpoint
DROP POLICY "answers_insert_own" ON "answers" CASCADE;--> statement-breakpoint
DROP POLICY "answers_update_own" ON "answers" CASCADE;--> statement-breakpoint
DROP POLICY "answers_delete_own" ON "answers" CASCADE;--> statement-breakpoint
DROP TABLE "answers" CASCADE;--> statement-breakpoint
DROP POLICY "questions_select_own" ON "questions" CASCADE;--> statement-breakpoint
DROP POLICY "questions_insert_own" ON "questions" CASCADE;--> statement-breakpoint
DROP POLICY "questions_update_own" ON "questions" CASCADE;--> statement-breakpoint
DROP POLICY "questions_delete_own" ON "questions" CASCADE;--> statement-breakpoint
DROP TABLE "questions" CASCADE;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "special_hours" jsonb;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "logo_url" text;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "cover_url" text;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "embedding" vector(768);--> statement-breakpoint
ALTER TABLE "business_dna" ADD CONSTRAINT "business_dna_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chats" ADD CONSTRAINT "chats_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chats" ADD CONSTRAINT "chats_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "keywords" ADD CONSTRAINT "keywords_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_chat_id_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rank_history" ADD CONSTRAINT "rank_history_keyword_id_keywords_id_fk" FOREIGN KEY ("keyword_id") REFERENCES "public"."keywords"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "business_dna_location_id_idx" ON "business_dna" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "chats_user_id_idx" ON "chats" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "chats_location_id_idx" ON "chats" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "chats_created_at_idx" ON "chats" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "keywords_location_id_idx" ON "keywords" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "keywords_term_idx" ON "keywords" USING btree ("term");--> statement-breakpoint
CREATE INDEX "messages_chat_id_idx" ON "messages" USING btree ("chat_id");--> statement-breakpoint
CREATE INDEX "messages_created_at_idx" ON "messages" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "messages_role_idx" ON "messages" USING btree ("role");--> statement-breakpoint
CREATE INDEX "rank_history_keyword_id_idx" ON "rank_history" USING btree ("keyword_id");--> statement-breakpoint
CREATE INDEX "rank_history_date_idx" ON "rank_history" USING btree ("date");--> statement-breakpoint
CREATE POLICY "business_dna_select_own" ON "business_dna" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("business_dna"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "business_dna_insert_own" ON "business_dna" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("business_dna"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "business_dna_update_own" ON "business_dna" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("business_dna"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "business_dna_delete_own" ON "business_dna" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("business_dna"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "chats_select_own" ON "chats" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("chats"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "chats_insert_own" ON "chats" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("chats"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "chats_update_own" ON "chats" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("chats"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "chats_delete_own" ON "chats" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("chats"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "keywords_select_own" ON "keywords" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("keywords"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "keywords_insert_own" ON "keywords" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("keywords"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "keywords_update_own" ON "keywords" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("keywords"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "keywords_delete_own" ON "keywords" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("keywords"."location_id" IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "messages_select_own" ON "messages" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("messages"."chat_id" IN (
        SELECT id FROM chats WHERE user_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "messages_insert_own" ON "messages" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("messages"."chat_id" IN (
        SELECT id FROM chats WHERE user_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "messages_update_own" ON "messages" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("messages"."chat_id" IN (
        SELECT id FROM chats WHERE user_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "messages_delete_own" ON "messages" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("messages"."chat_id" IN (
        SELECT id FROM chats WHERE user_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "rank_history_select_own" ON "rank_history" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("rank_history"."keyword_id" IN (
        SELECT k.id FROM keywords k
        INNER JOIN locations l ON k.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "rank_history_insert_own" ON "rank_history" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("rank_history"."keyword_id" IN (
        SELECT k.id FROM keywords k
        INNER JOIN locations l ON k.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "rank_history_update_own" ON "rank_history" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("rank_history"."keyword_id" IN (
        SELECT k.id FROM keywords k
        INNER JOIN locations l ON k.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "rank_history_delete_own" ON "rank_history" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("rank_history"."keyword_id" IN (
        SELECT k.id FROM keywords k
        INNER JOIN locations l ON k.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      ));