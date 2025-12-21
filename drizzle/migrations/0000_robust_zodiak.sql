CREATE TABLE "gmb_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"account_name" text NOT NULL,
	"account_number" text,
	"access_token" text,
	"refresh_token" text,
	"token_expiry" timestamp,
	"is_active" text DEFAULT 'true' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "gmb_accounts_account_number_unique" UNIQUE("account_number")
);
--> statement-breakpoint
CREATE TABLE "gmb_locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"location_name" text NOT NULL,
	"location_id" text NOT NULL,
	"address" text,
	"city" text,
	"state" text,
	"country" text,
	"postal_code" text,
	"phone" text,
	"website" text,
	"category" text,
	"latitude" numeric(10, 7),
	"longitude" numeric(10, 7),
	"rating" numeric(3, 2),
	"total_reviews" integer DEFAULT 0,
	"place_id" text,
	"is_active" text DEFAULT 'true' NOT NULL,
	"last_sync_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "gmb_locations_location_id_unique" UNIQUE("location_id")
);
--> statement-breakpoint
CREATE TABLE "gmb_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"question_id" text NOT NULL,
	"question" text NOT NULL,
	"answer" text,
	"questioner_name" text,
	"questioner_profile_photo" text,
	"answer_time" timestamp,
	"question_time" timestamp NOT NULL,
	"upvotes" integer DEFAULT 0,
	"is_active" text DEFAULT 'true' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "gmb_questions_question_id_unique" UNIQUE("question_id")
);
--> statement-breakpoint
CREATE TABLE "gmb_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"review_id" text NOT NULL,
	"reviewer_name" text NOT NULL,
	"reviewer_profile_photo" text,
	"rating" integer NOT NULL,
	"comment" text,
	"review_reply" text,
	"review_reply_time" timestamp,
	"star_rating" integer,
	"likes_count" integer DEFAULT 0,
	"review_time" timestamp NOT NULL,
	"is_hidden" text DEFAULT 'false' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "gmb_reviews_review_id_unique" UNIQUE("review_id")
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"full_name" text,
	"avatar_url" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "gmb_accounts" ADD CONSTRAINT "gmb_accounts_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gmb_locations" ADD CONSTRAINT "gmb_locations_account_id_gmb_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."gmb_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gmb_questions" ADD CONSTRAINT "gmb_questions_location_id_gmb_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."gmb_locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gmb_reviews" ADD CONSTRAINT "gmb_reviews_location_id_gmb_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."gmb_locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "gmb_accounts_profile_id_idx" ON "gmb_accounts" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "gmb_accounts_account_number_idx" ON "gmb_accounts" USING btree ("account_number");--> statement-breakpoint
CREATE INDEX "gmb_locations_account_id_idx" ON "gmb_locations" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "gmb_locations_location_id_idx" ON "gmb_locations" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "gmb_locations_place_id_idx" ON "gmb_locations" USING btree ("place_id");--> statement-breakpoint
CREATE INDEX "gmb_questions_location_id_idx" ON "gmb_questions" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "gmb_questions_question_id_idx" ON "gmb_questions" USING btree ("question_id");--> statement-breakpoint
CREATE INDEX "gmb_questions_question_time_idx" ON "gmb_questions" USING btree ("question_time");--> statement-breakpoint
CREATE INDEX "gmb_reviews_location_id_idx" ON "gmb_reviews" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "gmb_reviews_review_id_idx" ON "gmb_reviews" USING btree ("review_id");--> statement-breakpoint
CREATE INDEX "gmb_reviews_review_time_idx" ON "gmb_reviews" USING btree ("review_time");--> statement-breakpoint
CREATE INDEX "gmb_reviews_rating_idx" ON "gmb_reviews" USING btree ("rating");--> statement-breakpoint
CREATE INDEX "profiles_email_idx" ON "profiles" USING btree ("email");