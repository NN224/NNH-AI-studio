import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  decimal,
  jsonb,
  primaryKey,
  index
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Profiles table - user profiles
export const profiles = pgTable('profiles', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  fullName: text('full_name'),
  avatarUrl: text('avatar_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  emailIdx: index('profiles_email_idx').on(table.email),
}));

// GMB Accounts table - Google My Business accounts
export const gmbAccounts = pgTable('gmb_accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  profileId: uuid('profile_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  accountName: text('account_name').notNull(),
  accountNumber: text('account_number').unique(),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  tokenExpiry: timestamp('token_expiry'),
  isActive: text('is_active').default('true').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  profileIdIdx: index('gmb_accounts_profile_id_idx').on(table.profileId),
  accountNumberIdx: index('gmb_accounts_account_number_idx').on(table.accountNumber),
}));

// GMB Locations table - Google My Business locations
export const gmbLocations = pgTable('gmb_locations', {
  id: uuid('id').primaryKey().defaultRandom(),
  accountId: uuid('account_id').notNull().references(() => gmbAccounts.id, { onDelete: 'cascade' }),
  locationName: text('location_name').notNull(),
  locationId: text('location_id').unique().notNull(),
  address: text('address'),
  city: text('city'),
  state: text('state'),
  country: text('country'),
  postalCode: text('postal_code'),
  phone: text('phone'),
  website: text('website'),
  category: text('category'),
  latitude: decimal('latitude', { precision: 10, scale: 7 }),
  longitude: decimal('longitude', { precision: 10, scale: 7 }),
  rating: decimal('rating', { precision: 3, scale: 2 }),
  totalReviews: integer('total_reviews').default(0),
  placeId: text('place_id'),
  isActive: text('is_active').default('true').notNull(),
  lastSyncAt: timestamp('last_sync_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  accountIdIdx: index('gmb_locations_account_id_idx').on(table.accountId),
  locationIdIdx: index('gmb_locations_location_id_idx').on(table.locationId),
  placeIdIdx: index('gmb_locations_place_id_idx').on(table.placeId),
}));

// GMB Reviews table - Google My Business reviews
export const gmbReviews = pgTable('gmb_reviews', {
  id: uuid('id').primaryKey().defaultRandom(),
  locationId: uuid('location_id').notNull().references(() => gmbLocations.id, { onDelete: 'cascade' }),
  reviewId: text('review_id').unique().notNull(),
  reviewerName: text('reviewer_name').notNull(),
  reviewerProfilePhoto: text('reviewer_profile_photo'),
  rating: integer('rating').notNull(),
  comment: text('comment'),
  reviewReply: text('review_reply'),
  reviewReplyTime: timestamp('review_reply_time'),
  starRating: integer('star_rating'),
  likesCount: integer('likes_count').default(0),
  reviewTime: timestamp('review_time').notNull(),
  isHidden: text('is_hidden').default('false').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  locationIdIdx: index('gmb_reviews_location_id_idx').on(table.locationId),
  reviewIdIdx: index('gmb_reviews_review_id_idx').on(table.reviewId),
  reviewTimeIdx: index('gmb_reviews_review_time_idx').on(table.reviewTime),
  ratingIdx: index('gmb_reviews_rating_idx').on(table.rating),
}));

// GMB Questions table - Google My Business Q&A
export const gmbQuestions = pgTable('gmb_questions', {
  id: uuid('id').primaryKey().defaultRandom(),
  locationId: uuid('location_id').notNull().references(() => gmbLocations.id, { onDelete: 'cascade' }),
  questionId: text('question_id').unique().notNull(),
  question: text('question').notNull(),
  answer: text('answer'),
  questionerName: text('questioner_name'),
  questionerProfilePhoto: text('questioner_profile_photo'),
  answerTime: timestamp('answer_time'),
  questionTime: timestamp('question_time').notNull(),
  upvotes: integer('upvotes').default(0),
  isActive: text('is_active').default('true').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  locationIdIdx: index('gmb_questions_location_id_idx').on(table.locationId),
  questionIdIdx: index('gmb_questions_question_id_idx').on(table.questionId),
  questionTimeIdx: index('gmb_questions_question_time_idx').on(table.questionTime),
}));

// Relations
export const profilesRelations = relations(profiles, ({ many }) => ({
  gmbAccounts: many(gmbAccounts),
}));

export const gmbAccountsRelations = relations(gmbAccounts, ({ one, many }) => ({
  profile: one(profiles, {
    fields: [gmbAccounts.profileId],
    references: [profiles.id],
  }),
  gmbLocations: many(gmbLocations),
}));

export const gmbLocationsRelations = relations(gmbLocations, ({ one, many }) => ({
  account: one(gmbAccounts, {
    fields: [gmbLocations.accountId],
    references: [gmbAccounts.id],
  }),
  gmbReviews: many(gmbReviews),
  gmbQuestions: many(gmbQuestions),
}));

export const gmbReviewsRelations = relations(gmbReviews, ({ one }) => ({
  location: one(gmbLocations, {
    fields: [gmbReviews.locationId],
    references: [gmbLocations.id],
  }),
}));

export const gmbQuestionsRelations = relations(gmbQuestions, ({ one }) => ({
  location: one(gmbLocations, {
    fields: [gmbQuestions.locationId],
    references: [gmbLocations.id],
  }),
}));

export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;
export type GmbAccount = typeof gmbAccounts.$inferSelect;
export type NewGmbAccount = typeof gmbAccounts.$inferInsert;
export type GmbLocation = typeof gmbLocations.$inferSelect;
export type NewGmbLocation = typeof gmbLocations.$inferInsert;
export type GmbReview = typeof gmbReviews.$inferSelect;
export type NewGmbReview = typeof gmbReviews.$inferInsert;
export type GmbQuestion = typeof gmbQuestions.$inferSelect;
export type NewGmbQuestion = typeof gmbQuestions.$inferInsert;
