import { pgTable, text, timestamp, boolean, uuid, jsonb, integer, pgEnum, index } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// 0. Google Categories - الكاتيجوريز من Google (cached)
export const googleCategories = pgTable("google_categories", {
  name: text("name").primaryKey(), // e.g., "gcid:restaurant"
  displayName: text("display_name").notNull(),
  regionCode: text("region_code").notNull(), // AE, US, etc
  languageCode: text("language_code").notNull(), // en, ar
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => {
  return {
    regionLangIdx: index("categories_region_lang_idx").on(table.regionCode, table.languageCode),
    displayNameIdx: index("categories_display_name_idx").on(table.displayName),
  };
});

// 1. Enums - تعريف الأنواع الثابتة
export const subscriptionTierEnum = pgEnum("subscription_tier", ["free", "pro", "agency"]);
export const connectionStatusEnum = pgEnum("connection_status", ["connected", "disconnected", "expired"]);

// 2. Profiles - المستخدمين
export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey().notNull(), // مرتبط بـ Supabase Auth ID
  email: text("email").notNull(),
  fullName: text("full_name"),
  avatarUrl: text("avatar_url"),
  subscriptionTier: subscriptionTierEnum("subscription_tier").default("free").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 3. Google Accounts - حسابات جوجل المربوطة
export const googleAccounts = pgTable("google_accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  profileId: uuid("profile_id").references(() => profiles.id, { onDelete: "cascade" }).notNull(),
  googleAccountId: text("google_account_id").notNull(),
  googleEmail: text("google_email").notNull(),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token").notNull(),
  tokenExpiresAt: timestamp("token_expires_at"),
  status: connectionStatusEnum("status").default("connected").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 4. Locations - المواقع (الفروع)
export const locations = pgTable("locations", {
  id: uuid("id").defaultRandom().primaryKey(),
  accountId: uuid("account_id").references(() => googleAccounts.id, { onDelete: "cascade" }).notNull(),
  googleLocationId: text("google_location_id").unique().notNull(),
  locationName: text("location_name").notNull(),
  storeCode: text("store_code"),
  address: jsonb("address"),
  primaryCategory: text("primary_category"),
  primaryCategoryId: text("primary_category_id"), // Google category ID e.g., "gcid:restaurant"
  additionalCategories: jsonb("additional_categories"), // Array of { displayName, categoryId }
  latitude: text("latitude"),
  longitude: text("longitude"),
  averageRating: text("average_rating"),
  totalReviewCount: integer("total_review_count").default(0),
  metadata: jsonb("metadata"),
  // SEO Profile fields
  phone: text("phone"),
  websiteUrl: text("website_url"),
  regularHours: jsonb("regular_hours"),
  description: text("description"),
  socialProfiles: jsonb("social_profiles"), // { facebook, instagram, linkedin, pinterest, tiktok, twitter, youtube }
  serviceArea: jsonb("service_area"), // For Service Area Businesses
  isSyncing: boolean("is_syncing").default(false),
  lastSyncAt: timestamp("last_sync_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => {
  return {
    accountIdIdx: index("locations_account_id_idx").on(table.accountId),
    googleLocIdIdx: index("locations_google_id_idx").on(table.googleLocationId),
  };
});

// 5. Reviews - المراجعات
export const reviews = pgTable("reviews", {
  id: uuid("id").defaultRandom().primaryKey(),
  locationId: uuid("location_id").references(() => locations.id, { onDelete: "cascade" }).notNull(),
  googleReviewId: text("google_review_id").unique().notNull(),
  reviewerName: text("reviewer_name").notNull(),
  reviewerPhotoUrl: text("reviewer_photo_url"),
  starRating: integer("star_rating").notNull(),
  comment: text("comment"),
  reply: text("reply"),
  isReplied: boolean("is_replied").default(false),
  reviewDate: timestamp("review_date").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => {
  return {
    locationIdIdx: index("reviews_location_id_idx").on(table.locationId),
    starRatingIdx: index("reviews_star_rating_idx").on(table.starRating),
    isRepliedIdx: index("reviews_is_replied_idx").on(table.isReplied),
  };
});

// --- تعريف العلاقات (Relations) --- //

export const profilesRelations = relations(profiles, ({ many }) => ({
  googleAccounts: many(googleAccounts),
}));

export const googleAccountsRelations = relations(googleAccounts, ({ one, many }) => ({
  profile: one(profiles, { fields: [googleAccounts.profileId], references: [profiles.id] }),
  locations: many(locations),
}));

export const locationsRelations = relations(locations, ({ one, many }) => ({
  account: one(googleAccounts, { fields: [locations.accountId], references: [googleAccounts.id] }),
  reviews: many(reviews),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  location: one(locations, { fields: [reviews.locationId], references: [locations.id] }),
}));