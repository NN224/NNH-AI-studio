// lib/db/schema.ts
import { pgTable, text, timestamp, boolean, uuid, jsonb, integer, pgEnum } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// 1. تعريف الأنواع (Enums) لتنظيم البيانات
export const subscriptionTierEnum = pgEnum("subscription_tier", ["free", "pro", "agency"]);
export const connectionStatusEnum = pgEnum("connection_status", ["connected", "disconnected", "expired"]);

// 2. جدول المستخدمين (Profiles) - مرتبط بـ Supabase Auth
export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey().notNull(), // هذا الـ ID يطابق auth.users.id من Supabase
  email: text("email").notNull(),
  fullName: text("full_name"),
  avatarUrl: text("avatar_url"),
  subscriptionTier: subscriptionTierEnum("subscription_tier").default("free").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 3. جدول حسابات جوجل (Google Accounts) - لتخزين التوكن
export const googleAccounts = pgTable("google_accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  profileId: uuid("profile_id").references(() => profiles.id, { onDelete: "cascade" }).notNull(),
  googleAccountId: text("google_account_id").notNull(), // Google ID الفريد
  googleEmail: text("google_email").notNull(),
  accessToken: text("access_token").notNull(), // ضروري للـ API
  refreshToken: text("refresh_token").notNull(), // لتجديد الاتصال تلقائياً
  tokenExpiresAt: timestamp("token_expires_at"),
  status: connectionStatusEnum("status").default("connected").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 4. جدول المواقع (Locations) - الفروع التي تم جلبها من GMB
export const locations = pgTable("locations", {
  id: uuid("id").defaultRandom().primaryKey(),
  accountId: uuid("account_id").references(() => googleAccounts.id, { onDelete: "cascade" }).notNull(),
  googleLocationId: text("google_location_id").unique().notNull(), // ID الموقع عند جوجل
  locationName: text("location_name").notNull(),
  storeCode: text("store_code"), // كود الفرع الداخلي
  address: jsonb("address"), // نخزن العنوان كاملاً كـ JSON للمرونة
  primaryCategory: text("primary_category"),
  latitude: text("latitude"), // نخزنها كنص للدقة
  longitude: text("longitude"),
  averageRating: text("average_rating"), // مثال: "4.8"
  totalReviewCount: integer("total_review_count").default(0),
  metadata: jsonb("metadata"), // أي بيانات إضافية من جوجل
  isSyncing: boolean("is_syncing").default(false), // حالة المزامنة الحالية
  lastSyncAt: timestamp("last_sync_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 5. جدول المراجعات (Reviews)
export const reviews = pgTable("reviews", {
  id: uuid("id").defaultRandom().primaryKey(),
  locationId: uuid("location_id").references(() => locations.id, { onDelete: "cascade" }).notNull(),
  googleReviewId: text("google_review_id").unique().notNull(),
  reviewerName: text("reviewer_name").notNull(),
  reviewerPhotoUrl: text("reviewer_photo_url"),
  starRating: integer("star_rating").notNull(), // 1-5
  comment: text("comment"),
  reply: text("reply"), // رد صاحب العمل
  isReplied: boolean("is_replied").default(false),
  reviewDate: timestamp("review_date").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- تعريف العلاقات (Relations) لتسهيل الاستدعاء --- //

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