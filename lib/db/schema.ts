import {
  pgTable,
  text,
  timestamp,
  boolean,
  uuid,
  jsonb,
  integer,
  real,
  pgEnum,
  index,
  uniqueIndex,
  pgPolicy,
  customType,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

// --- Custom Types for pgvector ---
/**
 * Custom vector type for pgvector extension
 * Used for storing embeddings for semantic search
 *
 * IMPORTANT: dimensions must be explicitly specified to match your embedding model:
 * - Gemini text-embedding-004: 768 dimensions (current standard)
 * - OpenAI models (Legacy): Not used in this project
 */
const vector = customType<{
  data: number[];
  driverData: string;
  config: { dimensions: number };
}>({
  dataType(config) {
    if (!config?.dimensions) {
      throw new Error(
        "Vector dimensions must be explicitly specified. Use vector('column_name', { dimensions: 768 }) for Gemini embeddings.",
      );
    }
    return `vector(${config.dimensions})`;
  },
  toDriver(value: number[]): string {
    return `[${value.join(",")}]`;
  },
  fromDriver(value: string): number[] {
    // Parse the vector string format: [0.1,0.2,0.3,...]
    return value
      .slice(1, -1)
      .split(",")
      .map((v) => parseFloat(v));
  },
});

// --- Helpers for Supabase RLS ---
// تعريف المتغيرات المساعدة يدوياً لأنها غير موجودة في المكتبة
const authenticatedRole = "authenticated";
const _authUid = sql`auth.uid()`;

// 0. Google Categories - الكاتيجوريز من Google (cached)
export const googleCategories = pgTable(
  "google_categories",
  {
    name: text("name").primaryKey(),
    displayName: text("display_name").notNull(),
    regionCode: text("region_code").notNull(),
    languageCode: text("language_code").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      regionLangIdx: index("categories_region_lang_idx").on(
        table.regionCode,
        table.languageCode,
      ),
      displayNameIdx: index("categories_display_name_idx").on(
        table.displayName,
      ),
      // السماح للجميع بالقراءة
      allowPublicRead: pgPolicy("allow_public_read", {
        for: "select",
        to: "public",
        using: sql`true`,
      }),
    };
  },
);

// 1. Enums
// Plan tiers - must match PlanId in lib/config/subscription-plans.ts
export const subscriptionTierEnum = pgEnum("subscription_tier", [
  "free",
  "starter",
  "pro",
  "agency",
]);
export const connectionStatusEnum = pgEnum("connection_status", [
  "connected",
  "disconnected",
  "expired",
]);
export const voiceToneEnum = pgEnum("voice_tone", [
  "formal",
  "casual",
  "friendly",
  "witty",
  "empathetic",
]);
export const languageStyleEnum = pgEnum("language_style", [
  "modern",
  "traditional",
  "direct",
]);
export const keywordTaskStatusEnum = pgEnum("keyword_task_status", [
  "pending",
  "completed",
  "failed",
]);
export const postTopicTypeEnum = pgEnum("post_topic_type", [
  "STANDARD",
  "EVENT",
  "OFFER",
  "ALERT",
]);
export const postStateEnum = pgEnum("post_state", [
  "PROCESSING",
  "LIVE",
  "SCHEDULED",
  "EXPIRED",
  "REJECTED",
]);
export const syncStatusEnum = pgEnum("sync_status", [
  "success",
  "failed",
  "partial",
  "in_progress",
]);

// Memory types for Business Memory system
export const memoryTypeEnum = pgEnum("memory_type", [
  "preference",
  "decision",
  "pattern",
  "insight",
]);
export const memorySourceEnum = pgEnum("memory_source", [
  "explicit",
  "inferred",
  "observed",
]);

// --- TypeScript Interfaces for JSON Fields ---

/**
 * Location Settings Interface
 * Defines the structure for Auto-Reply configurations stored in the settings field
 */
export interface LocationSettings {
  autoReply: {
    enabled: boolean;
    rules: {
      fiveStar: {
        action: "auto" | "manual";
        tone?: "friendly" | "grateful" | "professional";
        delay?: "immediate" | "1h" | "24h";
      };
      fourStar: {
        action: "auto" | "manual";
        tone?: "professional" | "friendly" | "grateful";
        delay?: "immediate" | "1h" | "6h" | "24h";
      };
      threeStar: {
        action: "auto" | "manual";
        notify?: boolean;
      };
      negative: {
        action: "auto" | "manual";
        notifyEmail: boolean;
        notify?: boolean;
      };
    };
  };
  /**
   * @deprecated Use the dedicated business_dna table instead. This field will be removed in a future migration.
   * Migration path: Data should be moved from settings.dna to the business_dna table.
   */
  dna?: BusinessDNA;
}

// 2. Profiles - المستخدمين
export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").primaryKey().notNull(),
    email: text("email").notNull(),
    fullName: text("full_name"),
    avatarUrl: text("avatar_url"),
    subscriptionTier: subscriptionTierEnum("subscription_tier")
      .default("free")
      .notNull(),
    onboardingCompleted: boolean("onboarding_completed")
      .default(false)
      .notNull(),
    // Stripe subscription fields
    stripeCustomerId: text("stripe_customer_id"),
    stripeSubscriptionId: text("stripe_subscription_id"),
    stripePriceId: text("stripe_price_id"),
    stripeCurrentPeriodEnd: timestamp("stripe_current_period_end"),
    // Suspension fields
    isSuspended: boolean("is_suspended").default(false).notNull(),
    suspendedAt: timestamp("suspended_at"),
    suspendedUntil: timestamp("suspended_until"),
    suspensionReason: text("suspension_reason"),
    // Deletion fields
    isDeleted: boolean("is_deleted").default(false).notNull(),
    deletedAt: timestamp("deleted_at"),
    deletionReason: text("deletion_reason"),
    // Timestamps
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    // Business preferences (set during onboarding)
    preferredBusinessType: text("preferred_business_type"), // medical, restaurant, retail, services, other
  },
  (table) => {
    return {
      // السياسات
      selectOwn: pgPolicy("profiles_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`auth.uid() = ${table.id}`,
      }),
      updateOwn: pgPolicy("profiles_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`auth.uid() = ${table.id}`,
      }),
      insertOwn: pgPolicy("profiles_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`auth.uid() = ${table.id}`,
      }),
    };
  },
);

// 3. Google Accounts
export const googleAccounts = pgTable(
  "google_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .references(() => profiles.id, { onDelete: "cascade" })
      .notNull(),
    googleAccountId: text("google_account_id").notNull(),
    googleEmail: text("google_email").notNull(),
    accessToken: text("access_token").notNull(),
    refreshToken: text("refresh_token").notNull(),
    tokenExpiresAt: timestamp("token_expires_at"),
    status: connectionStatusEnum("status").default("connected").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      // السياسات
      selectOwn: pgPolicy("google_accounts_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.profileId} = auth.uid()`,
      }),
      insertOwn: pgPolicy("google_accounts_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.profileId} = auth.uid()`,
      }),
      updateOwn: pgPolicy("google_accounts_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.profileId} = auth.uid()`,
      }),
      deleteOwn: pgPolicy("google_accounts_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.profileId} = auth.uid()`,
      }),
    };
  },
);

// 4. Business DNA - Dedicated table for AI personality and behavior
// One-to-One relationship with locations (locationId is unique)
export const businessDna = pgTable(
  "business_dna",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull()
      .unique(),

    // Voice Configuration
    voiceTone: voiceToneEnum("voice_tone").notNull().default("friendly"),
    languageStyle: languageStyleEnum("language_style")
      .notNull()
      .default("modern"),
    useEmojis: boolean("use_emojis").notNull().default(true),
    signature: text("signature"), // Optional signature for replies

    // Knowledge Base
    businessType: text("business_type").notNull(), // e.g., "restaurant", "clinic", "spa"
    keyServices: jsonb("key_services")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`), // Array of key services
    contactPhone: text("contact_phone"), // Emergency contact
    contactEmail: text("contact_email"), // Emergency email
    refundPolicy: text("refund_policy"), // Brief refund policy
    bookingPolicy: text("booking_policy"), // Brief booking policy

    // Rules and Restrictions
    neverMention: jsonb("never_mention")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`), // Forbidden words/topics
    allowDiscountOffers: boolean("allow_discount_offers")
      .notNull()
      .default(false), // Can AI offer discounts?

    // Extended Knowledge Base (Free-text)
    knowledgeBase: text("knowledge_base"), // Long-form knowledge about the business

    // Versioning & A/B Testing
    isActive: boolean("is_active").notNull().default(true), // For A/B testing
    version: integer("version").notNull().default(1), // DNA version number
    lastOptimizedAt: timestamp("last_optimized_at"), // When AI last optimized this DNA

    // Metadata
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      locationIdIdx: index("business_dna_location_id_idx").on(table.locationId),

      // RLS Policies: Ownership through locations -> google_accounts
      selectOwn: pgPolicy("business_dna_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("business_dna_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("business_dna_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("business_dna_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// 5. Knowledge Base - FAQ and structured knowledge for Agent RAG
export const knowledgeBase = pgTable(
  "knowledge_base",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    dnaId: uuid("dna_id")
      .references(() => businessDna.id, { onDelete: "cascade" })
      .notNull(),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    category: text("category"), // "hours", "contact", "services", "policies", etc.
    usageCount: integer("usage_count").notNull().default(0), // Track how often this entry is used
    confidenceScore: real("confidence_score").notNull().default(1.0), // AI confidence in this answer
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    // Vector embedding for semantic search (768 dimensions for Gemini text-embedding-004)
    embedding: vector("embedding", { dimensions: 768 }),
    embeddingUpdatedAt: timestamp("embedding_updated_at"),
  },
  (table) => {
    return {
      dnaIdIdx: index("knowledge_base_dna_id_idx").on(table.dnaId),
      categoryIdx: index("knowledge_base_category_idx").on(table.category),

      // RLS Policies: Ownership through business_dna -> locations -> google_accounts
      selectOwn: pgPolicy("knowledge_base_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.dnaId} IN (
        SELECT bd.id FROM business_dna bd
        INNER JOIN locations l ON bd.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("knowledge_base_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.dnaId} IN (
        SELECT bd.id FROM business_dna bd
        INNER JOIN locations l ON bd.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("knowledge_base_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.dnaId} IN (
        SELECT bd.id FROM business_dna bd
        INNER JOIN locations l ON bd.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("knowledge_base_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.dnaId} IN (
        SELECT bd.id FROM business_dna bd
        INNER JOIN locations l ON bd.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// 6. DNA Version History - Track changes to Business DNA
export const dnaVersions = pgTable(
  "dna_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    dnaId: uuid("dna_id")
      .references(() => businessDna.id, { onDelete: "cascade" })
      .notNull(),
    changedBy: uuid("changed_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    changes: jsonb("changes").notNull(), // Store the diff/changes made
    version: integer("version").notNull(), // Version number
    reason: text("reason"), // Why was this change made?
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      dnaIdIdx: index("dna_versions_dna_id_idx").on(table.dnaId),
      versionIdx: index("dna_versions_version_idx").on(table.version),

      // RLS Policies
      selectOwn: pgPolicy("dna_versions_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.dnaId} IN (
        SELECT bd.id FROM business_dna bd
        INNER JOIN locations l ON bd.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("dna_versions_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.dnaId} IN (
        SELECT bd.id FROM business_dna bd
        INNER JOIN locations l ON bd.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// 7. DNA Performance Metrics - Track effectiveness of DNA configurations
export const dnaPerformanceMetrics = pgTable(
  "dna_performance_metrics",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    dnaId: uuid("dna_id")
      .references(() => businessDna.id, { onDelete: "cascade" })
      .notNull(),
    metricType: text("metric_type").notNull(), // "response_rate", "satisfaction", "conversion", etc.
    metricValue: real("metric_value").notNull(),
    period: text("period").notNull(), // "daily", "weekly", "monthly"
    recordedAt: timestamp("recorded_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      dnaIdIdx: index("dna_metrics_dna_id_idx").on(table.dnaId),
      metricTypeIdx: index("dna_metrics_type_idx").on(table.metricType),
      recordedAtIdx: index("dna_metrics_recorded_at_idx").on(table.recordedAt),

      // RLS Policies
      selectOwn: pgPolicy("dna_metrics_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.dnaId} IN (
        SELECT bd.id FROM business_dna bd
        INNER JOIN locations l ON bd.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("dna_metrics_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.dnaId} IN (
        SELECT bd.id FROM business_dna bd
        INNER JOIN locations l ON bd.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// 8. Locations
export const locations = pgTable(
  "locations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    accountId: uuid("account_id")
      .references(() => googleAccounts.id, { onDelete: "cascade" })
      .notNull(),
    googleLocationId: text("google_location_id").unique().notNull(),
    locationName: text("location_name").notNull(),
    storeCode: text("store_code"),
    address: jsonb("address"),
    primaryCategory: text("primary_category"),
    primaryCategoryId: text("primary_category_id"),
    additionalCategories: jsonb("additional_categories"),
    latitude: text("latitude"),
    longitude: text("longitude"),
    averageRating: text("average_rating"),
    totalReviewCount: integer("total_review_count").default(0),
    metadata: jsonb("metadata"),
    phone: text("phone"),
    websiteUrl: text("website_url"),
    regularHours: jsonb("regular_hours"),
    specialHours: jsonb("special_hours"),
    description: text("description"),
    logoUrl: text("logo_url"),
    coverUrl: text("cover_url"),
    socialProfiles: jsonb("social_profiles"),
    serviceArea: jsonb("service_area"),
    settings: jsonb("settings").$type<LocationSettings>(),
    isSyncing: boolean("is_syncing").default(false),
    lastSyncAt: timestamp("last_sync_at"),
    // Sync status tracking for Dead Letter handling
    lastSyncStatus: syncStatusEnum("last_sync_status"),
    lastSyncError: text("last_sync_error"),
    // Phase 3: Autonomous Agent Settings
    autonomousEnabled: boolean("autonomous_enabled").default(false).notNull(),
    autonomousSettings: jsonb("autonomous_settings").$type<{
      autoReplyPositive: boolean; // Auto-reply to 4-5 star reviews
      autoReplyNegative: boolean; // Auto-reply to 1-3 star reviews (requires approval)
      monitorRatings: boolean; // Monitor for rating drops
      createTickets: boolean; // Auto-create tickets for critical issues
      notifyOnAnomaly: boolean; // Send notifications on anomalies
      maxActionsPerDay: number; // Rate limit for autonomous actions
      requireApprovalFor: string[]; // Actions that always need approval
    }>(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      accountIdIdx: index("locations_account_id_idx").on(table.accountId),
      googleLocIdIdx: index("locations_google_id_idx").on(
        table.googleLocationId,
      ),
      // Index for filtering locations by sync status (for monitoring/debugging)
      lastSyncStatusIdx: index("locations_last_sync_status_idx").on(
        table.lastSyncStatus,
      ),
      // Index for autonomous agent queries
      autonomousEnabledIdx: index("locations_autonomous_enabled_idx").on(
        table.autonomousEnabled,
      ),

      // السياسات
      selectOwn: pgPolicy("locations_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.accountId} IN (SELECT id FROM google_accounts WHERE profile_id = auth.uid())`,
      }),
      insertOwn: pgPolicy("locations_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.accountId} IN (SELECT id FROM google_accounts WHERE profile_id = auth.uid())`,
      }),
      updateOwn: pgPolicy("locations_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.accountId} IN (SELECT id FROM google_accounts WHERE profile_id = auth.uid())`,
      }),
      deleteOwn: pgPolicy("locations_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.accountId} IN (SELECT id FROM google_accounts WHERE profile_id = auth.uid())`,
      }),
    };
  },
);

// Review priority enum
export const reviewPriorityEnum = pgEnum("review_priority", [
  "urgent",
  "high",
  "normal",
  "low",
]);

// 5. Reviews
export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),
    googleReviewId: text("google_review_id").unique().notNull(),
    reviewerName: text("reviewer_name").notNull(),
    reviewerPhotoUrl: text("reviewer_photo_url"),
    starRating: integer("star_rating").notNull(),
    comment: text("comment"),
    reply: text("reply"),
    isReplied: boolean("is_replied").default(false),
    reviewDate: timestamp("review_date").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    // Vector embedding for semantic search (768 dimensions for Gemini text-embedding-004)
    embedding: vector("embedding", { dimensions: 768 }),
    embeddingUpdatedAt: timestamp("embedding_updated_at"),
    // Phase 2: Smart Review Analysis
    sentimentAnalysis: jsonb("sentiment_analysis"), // { score: -1 to 1, label: 'positive'|'negative'|'neutral', emotions: [...] }
    issueCategories: text("issue_categories").array(), // ['waiting_time', 'food_quality', 'staff_behavior']
    priority: reviewPriorityEnum("priority").default("normal"), // urgent | high | normal | low
    analyzedAt: timestamp("analyzed_at"), // When AI analysis was performed
  },
  (table) => {
    return {
      locationIdIdx: index("reviews_location_id_idx").on(table.locationId),
      starRatingIdx: index("reviews_star_rating_idx").on(table.starRating),
      isRepliedIdx: index("reviews_is_replied_idx").on(table.isReplied),
      // Composite index for "Pending Reviews" dashboard widget
      // Optimizes: SELECT * FROM reviews WHERE location_id = ? AND is_replied = false
      locationIsRepliedIdx: index("reviews_location_is_replied_idx").on(
        table.locationId,
        table.isReplied,
      ),
      // Index for priority-based filtering (urgent reviews first)
      priorityIdx: index("reviews_priority_idx").on(table.priority),

      // السياسات
      selectOwn: pgPolicy("reviews_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("reviews_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("reviews_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("reviews_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// 9. Media - الصور والملتيميديا
export const media = pgTable(
  "media",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),
    googleMediaId: text("google_media_id").unique().notNull(), // Google's resource name
    googleUrl: text("google_url").notNull(), // Direct URL to the media
    category: text("category"), // COVER, LOGO, PROFILE, EXTERIOR, INTERIOR, PRODUCT, ADDITIONAL, etc.
    mediaFormat: text("media_format"), // PHOTO, VIDEO
    description: text("description"),
    sourceUrl: text("source_url"), // Original source if customer-uploaded
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      locationIdIdx: index("media_location_id_idx").on(table.locationId),
      categoryIdx: index("media_category_idx").on(table.category),
      createdAtIdx: index("media_created_at_idx").on(table.createdAt),
      // Composite index for media gallery filtering by category
      // Optimizes: SELECT * FROM media WHERE location_id = ? AND category = ?
      locationCategoryIdx: index("media_location_category_idx").on(
        table.locationId,
        table.category,
      ),

      // RLS Policies
      selectOwn: pgPolicy("media_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("media_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("media_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("media_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// 10. Chats - المحادثات
export const chats = pgTable(
  "chats",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => profiles.id, { onDelete: "cascade" })
      .notNull(),
    locationId: uuid("location_id").references(() => locations.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      userIdIdx: index("chats_user_id_idx").on(table.userId),
      locationIdIdx: index("chats_location_id_idx").on(table.locationId),
      createdAtIdx: index("chats_created_at_idx").on(table.createdAt),

      // RLS Policies: Users can only select/insert/update/delete their own chats
      selectOwn: pgPolicy("chats_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.userId} = auth.uid()`,
      }),
      insertOwn: pgPolicy("chats_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.userId} = auth.uid()`,
      }),
      updateOwn: pgPolicy("chats_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.userId} = auth.uid()`,
      }),
      deleteOwn: pgPolicy("chats_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.userId} = auth.uid()`,
      }),
    };
  },
);

// 10. Messages - الرسائل
export const messages = pgTable(
  "messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    chatId: uuid("chat_id")
      .references(() => chats.id, { onDelete: "cascade" })
      .notNull(),
    role: text("role", {
      enum: ["user", "assistant", "system", "data"],
    }).notNull(),
    content: text("content"),
    toolCalls: jsonb("tool_calls"), // لتخزين طلبات الأدوات (tool invocations)
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      chatIdIdx: index("messages_chat_id_idx").on(table.chatId),
      createdAtIdx: index("messages_created_at_idx").on(table.createdAt),
      roleIdx: index("messages_role_idx").on(table.role),

      // RLS Policies: Users can only select/insert/update/delete messages from their own chats
      selectOwn: pgPolicy("messages_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.chatId} IN (
        SELECT id FROM chats WHERE user_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("messages_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.chatId} IN (
        SELECT id FROM chats WHERE user_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("messages_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.chatId} IN (
        SELECT id FROM chats WHERE user_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("messages_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.chatId} IN (
        SELECT id FROM chats WHERE user_id = auth.uid()
      )`,
      }),
    };
  },
);

// 6. Keywords Table - لتتبع الكلمات المفتاحية ومراتبها
export const keywords = pgTable(
  "keywords",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),
    term: text("term").notNull(), // الكلمة المفتاحية: "Best Pizza Dubai"

    // Tracking Data
    currentRank: integer("current_rank"), // المرتبة الحالية
    previousRank: integer("previous_rank"), // لمقارنة الصعود والهبوط
    lastCheck: timestamp("last_check"),
    lastTaskId: text("last_task_id"), // DataForSEO task ID for async processing
    taskStatus: keywordTaskStatusEnum("task_status"), // Status of the async task

    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => {
    return {
      locationIdIdx: index("keywords_location_id_idx").on(table.locationId),
      termIdx: index("keywords_term_idx").on(table.term),
      lastTaskIdIdx: index("keywords_last_task_id_idx").on(table.lastTaskId), // Index for webhook lookups

      // RLS Policies
      selectOwn: pgPolicy("keywords_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("keywords_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("keywords_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("keywords_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// 7. Rank History Table - لتتبع تاريخ المراتب (للرسم البياني)
export const rankHistory = pgTable(
  "rank_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    keywordId: uuid("keyword_id")
      .references(() => keywords.id, { onDelete: "cascade" })
      .notNull(),
    rank: integer("rank").notNull(),
    date: timestamp("date").defaultNow().notNull(),
  },
  (table) => {
    return {
      keywordIdIdx: index("rank_history_keyword_id_idx").on(table.keywordId),
      dateIdx: index("rank_history_date_idx").on(table.date),

      // RLS Policies
      selectOwn: pgPolicy("rank_history_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.keywordId} IN (
        SELECT k.id FROM keywords k
        INNER JOIN locations l ON k.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("rank_history_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.keywordId} IN (
        SELECT k.id FROM keywords k
        INNER JOIN locations l ON k.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("rank_history_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.keywordId} IN (
        SELECT k.id FROM keywords k
        INNER JOIN locations l ON k.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("rank_history_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.keywordId} IN (
        SELECT k.id FROM keywords k
        INNER JOIN locations l ON k.location_id = l.id
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// 11. Agent Interactions - Track AI Agent performance and analytics
export const agentInteractions = pgTable(
  "agent_interactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    chatId: uuid("chat_id")
      .references(() => chats.id, { onDelete: "cascade" })
      .notNull(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),

    // Interaction Details
    sessionId: text("session_id").notNull(), // Unique session identifier
    interactionType: text("interaction_type", {
      enum: ["chat", "tool_execution", "approval"],
    }).notNull(),

    // Performance Metrics
    responseTime: integer("response_time"), // Response time in milliseconds
    toolCallsUsed: jsonb("tool_calls_used"), // Array of tool names used
    knowledgeBaseEntries: jsonb("knowledge_base_entries"), // KB entries referenced

    // User Feedback
    userFeedback: text("user_feedback", { enum: ["thumbs_up", "thumbs_down"] }),
    feedbackComment: text("feedback_comment"),

    // Approval Metrics
    approvalsRequested: integer("approvals_requested").default(0),
    approvalsGranted: integer("approvals_granted").default(0),
    approvalsRejected: integer("approvals_rejected").default(0),

    // Satisfaction & Engagement
    satisfactionScore: integer("satisfaction_score"), // 1-5 scale
    engagementLevel: text("engagement_level", {
      enum: ["low", "medium", "high"],
    }),

    // Conversion Metrics
    conversionAction: text("conversion_action"), // e.g., "reply_posted", "post_created"
    conversionValue: real("conversion_value"), // Business value if applicable

    // Timestamps
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      chatIdIdx: index("agent_interactions_chat_id_idx").on(table.chatId),
      locationIdIdx: index("agent_interactions_location_id_idx").on(
        table.locationId,
      ),
      sessionIdIdx: index("agent_interactions_session_id_idx").on(
        table.sessionId,
      ),
      interactionTypeIdx: index("agent_interactions_type_idx").on(
        table.interactionType,
      ),
      createdAtIdx: index("agent_interactions_created_at_idx").on(
        table.createdAt,
      ),

      // RLS Policies
      selectOwn: pgPolicy("agent_interactions_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("agent_interactions_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("agent_interactions_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// 12. Learned Patterns - Self-Learning from conversations
export const learnedPatterns = pgTable(
  "learned_patterns",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),

    // Pattern Information
    questionPattern: text("question_pattern").notNull(), // The question/input pattern
    questionEmbedding: vector("question_embedding", { dimensions: 768 }), // For semantic matching
    goodAnswer: text("good_answer").notNull(), // The successful answer
    toolsUsed: jsonb("tools_used")
      .$type<string[]>()
      .default(sql`'[]'::jsonb`), // Tools that helped answer

    // Learning Metrics
    successCount: integer("success_count").notNull().default(1), // How many times this worked
    lastUsedAt: timestamp("last_used_at").defaultNow().notNull(),

    // Source Context
    sourceType: text("source_type", {
      enum: ["thumbs_up", "explicit_feedback", "auto_extracted"],
    })
      .notNull()
      .default("thumbs_up"),
    sourceChatId: uuid("source_chat_id").references(() => chats.id, {
      onDelete: "set null",
    }),

    // Metadata
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      locationIdIdx: index("learned_patterns_location_id_idx").on(
        table.locationId,
      ),
      lastUsedAtIdx: index("learned_patterns_last_used_at_idx").on(
        table.lastUsedAt,
      ),
      successCountIdx: index("learned_patterns_success_count_idx").on(
        table.successCount,
      ),

      // RLS Policies
      selectOwn: pgPolicy("learned_patterns_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("learned_patterns_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("learned_patterns_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("learned_patterns_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// --- تعريف العلاقات (Relations) --- //

export const profilesRelations = relations(profiles, ({ many }) => ({
  googleAccounts: many(googleAccounts),
  chats: many(chats),
}));

export const googleAccountsRelations = relations(
  googleAccounts,
  ({ one, many }) => ({
    profile: one(profiles, {
      fields: [googleAccounts.profileId],
      references: [profiles.id],
    }),
    locations: many(locations),
  }),
);

export const locationsRelations = relations(locations, ({ one, many }) => ({
  account: one(googleAccounts, {
    fields: [locations.accountId],
    references: [googleAccounts.id],
  }),
  businessDna: one(businessDna, {
    fields: [locations.id],
    references: [businessDna.locationId],
  }),
  reviews: many(reviews),
  media: many(media),
  chats: many(chats),
  keywords: many(keywords),
  interactions: many(agentInteractions),
  memories: many(businessMemory),
  learnedPatterns: many(learnedPatterns),
  reviewPatterns: many(reviewPatterns),
  internalTickets: many(internalTickets),
}));

export const mediaRelations = relations(media, ({ one }) => ({
  location: one(locations, {
    fields: [media.locationId],
    references: [locations.id],
  }),
}));
export const knowledgeBaseRelations = relations(knowledgeBase, ({ one }) => ({
  dna: one(businessDna, {
    fields: [knowledgeBase.dnaId],
    references: [businessDna.id],
  }),
}));

// Business DNA Relations
export const businessDnaRelations = relations(businessDna, ({ one, many }) => ({
  location: one(locations, {
    fields: [businessDna.locationId],
    references: [locations.id],
  }),
  knowledgeBase: many(knowledgeBase),
  versions: many(dnaVersions),
  metrics: many(dnaPerformanceMetrics),
}));

// Semantic Search Cache Table
export const semanticSearchCache = pgTable(
  "semantic_search_cache",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    locationId: uuid("location_id").notNull(),
    queryHash: text("query_hash").notNull(),
    queryText: text("query_text").notNull(),
    results: jsonb("results").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    expiresAt: timestamp("expires_at").notNull(),
  },
  (table) => ({
    locationIdQueryHashUnique: uniqueIndex(
      "semantic_search_cache_location_query_unique",
    ).on(table.locationId, table.queryHash),
    locationIdIndex: index("semantic_search_cache_location_id_idx").on(
      table.locationId,
    ),
    expiresAtIndex: index("semantic_search_cache_expires_at_idx").on(
      table.expiresAt,
    ),
    queryHashIndex: index("semantic_search_cache_query_hash_idx").on(
      table.queryHash,
    ),
  }),
);

// Semantic Search Cache Relations
export const semanticSearchCacheRelations = relations(
  semanticSearchCache,
  ({ one }) => ({
    location: one(locations, {
      fields: [semanticSearchCache.locationId],
      references: [locations.id],
    }),
  }),
);

export const dnaVersionsRelations = relations(dnaVersions, ({ one }) => ({
  dna: one(businessDna, {
    fields: [dnaVersions.dnaId],
    references: [businessDna.id],
  }),
  changedBy: one(profiles, {
    fields: [dnaVersions.changedBy],
    references: [profiles.id],
  }),
}));

export const dnaPerformanceMetricsRelations = relations(
  dnaPerformanceMetrics,
  ({ one }) => ({
    dna: one(businessDna, {
      fields: [dnaPerformanceMetrics.dnaId],
      references: [businessDna.id],
    }),
  }),
);

export const reviewsRelations = relations(reviews, ({ one, many }) => ({
  location: one(locations, {
    fields: [reviews.locationId],
    references: [locations.id],
  }),
  tickets: many(internalTickets),
}));

export const chatsRelations = relations(chats, ({ one, many }) => ({
  user: one(profiles, { fields: [chats.userId], references: [profiles.id] }),
  location: one(locations, {
    fields: [chats.locationId],
    references: [locations.id],
  }),
  messages: many(messages),
  interactions: many(agentInteractions),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  chat: one(chats, { fields: [messages.chatId], references: [chats.id] }),
}));

export const keywordsRelations = relations(keywords, ({ one, many }) => ({
  location: one(locations, {
    fields: [keywords.locationId],
    references: [locations.id],
  }),
  history: many(rankHistory),
}));

export const rankHistoryRelations = relations(rankHistory, ({ one }) => ({
  keyword: one(keywords, {
    fields: [rankHistory.keywordId],
    references: [keywords.id],
  }),
}));

export const agentInteractionsRelations = relations(
  agentInteractions,
  ({ one }) => ({
    chat: one(chats, {
      fields: [agentInteractions.chatId],
      references: [chats.id],
    }),
    location: one(locations, {
      fields: [agentInteractions.locationId],
      references: [locations.id],
    }),
  }),
);

// Learned Patterns Relations
export const learnedPatternsRelations = relations(
  learnedPatterns,
  ({ one }) => ({
    location: one(locations, {
      fields: [learnedPatterns.locationId],
      references: [locations.id],
    }),
    sourceChat: one(chats, {
      fields: [learnedPatterns.sourceChatId],
      references: [chats.id],
    }),
  }),
);

// 13. Business Memory - Context-aware memory for AI personalization
export const businessMemory = pgTable(
  "business_memory",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),

    // Memory Type & Classification
    memoryType: memoryTypeEnum("memory_type").notNull(),
    key: text("key").notNull(), // e.g., "response_style", "auto_approve_5star", "preferred_language"
    value: jsonb("value").notNull(), // Flexible storage for any value type

    // Confidence & Learning
    confidence: real("confidence").default(0.8).notNull(), // How confident we are in this memory (0-1)
    sourceType: memorySourceEnum("source_type").default("observed").notNull(),
    sourceInteractionId: uuid("source_interaction_id").references(
      () => agentInteractions.id,
      { onDelete: "set null" },
    ),

    // Usage Tracking
    usageCount: integer("usage_count").default(0).notNull(),
    lastUsedAt: timestamp("last_used_at"),

    // Embedding for semantic retrieval of relevant memories
    embedding: vector("embedding", { dimensions: 768 }),

    // Metadata
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      // Unique constraint: one memory per key per location
      locationKeyUnique: uniqueIndex("business_memory_location_key_unique").on(
        table.locationId,
        table.key,
      ),
      locationTypeIdx: index("business_memory_location_type_idx").on(
        table.locationId,
        table.memoryType,
      ),
      usageCountIdx: index("business_memory_usage_count_idx").on(
        table.usageCount,
      ),
      lastUsedAtIdx: index("business_memory_last_used_at_idx").on(
        table.lastUsedAt,
      ),

      // RLS Policies
      selectOwn: pgPolicy("business_memory_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("business_memory_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("business_memory_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("business_memory_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// Business Memory Relations
export const businessMemoryRelations = relations(businessMemory, ({ one }) => ({
  location: one(locations, {
    fields: [businessMemory.locationId],
    references: [locations.id],
  }),
  sourceInteraction: one(agentInteractions, {
    fields: [businessMemory.sourceInteractionId],
    references: [agentInteractions.id],
  }),
}));

// 14. Posts - Google Business Profile Posts
export const posts = pgTable(
  "posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),
    googlePostId: text("google_post_id").unique(), // Google's resource name after publishing

    // Content
    summary: text("summary").notNull(), // Post content (max 1500 chars)
    topicType: postTopicTypeEnum("topic_type").notNull().default("STANDARD"),

    // Call to Action
    callToAction: jsonb("call_to_action").$type<{
      actionType: string;
      url?: string;
    }>(),

    // Event-specific fields
    event: jsonb("event").$type<{
      title: string;
      schedule: {
        startDate: string;
        startTime?: string;
        endDate?: string;
        endTime?: string;
      };
    }>(),

    // Offer-specific fields
    offer: jsonb("offer").$type<{
      couponCode?: string;
      redeemOnlineUrl?: string;
      termsConditions?: string;
    }>(),

    // Media
    mediaItems: jsonb("media_items")
      .$type<
        {
          googleUrl: string;
          mediaFormat: string;
        }[]
      >()
      .default(sql`'[]'::jsonb`),

    // Status
    state: postStateEnum("state").notNull().default("PROCESSING"),
    searchUrl: text("search_url"), // URL to view the post on Google Search

    // Scheduling
    scheduledAt: timestamp("scheduled_at"),
    publishedAt: timestamp("published_at"),
    expiresAt: timestamp("expires_at"),

    // Analytics (cached from Google)
    viewCount: integer("view_count").default(0),
    clickCount: integer("click_count").default(0),

    // Error handling
    errorMessage: text("error_message"),

    // Timestamps
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      locationIdIdx: index("posts_location_id_idx").on(table.locationId),
      stateIdx: index("posts_state_idx").on(table.state),
      topicTypeIdx: index("posts_topic_type_idx").on(table.topicType),
      scheduledAtIdx: index("posts_scheduled_at_idx").on(table.scheduledAt),
      createdAtIdx: index("posts_created_at_idx").on(table.createdAt),
      // Composite index for filtering posts by state (SCHEDULED, LIVE, etc.)
      // Optimizes: SELECT * FROM posts WHERE location_id = ? AND state = ?
      locationStateIdx: index("posts_location_state_idx").on(
        table.locationId,
        table.state,
      ),

      // RLS Policies
      selectOwn: pgPolicy("posts_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("posts_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("posts_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("posts_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// Posts Relations
export const postsRelations = relations(posts, ({ one }) => ({
  location: one(locations, {
    fields: [posts.locationId],
    references: [locations.id],
  }),
}));

// 14. Post Templates - Reusable templates for posts
export const postTemplates = pgTable(
  "post_templates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id").references(() => locations.id, {
      onDelete: "cascade",
    }),
    profileId: uuid("profile_id")
      .references(() => profiles.id, { onDelete: "cascade" })
      .notNull(),

    // Template metadata
    name: text("name").notNull(),
    description: text("description"),
    icon: text("icon").default("📝"), // Emoji or icon identifier

    // Content
    topicType: postTopicTypeEnum("topic_type").notNull().default("STANDARD"),
    summary: text("summary"), // Template content

    // Call to Action
    ctaType: text("cta_type"), // BOOK, ORDER, BUY, LEARN_MORE, SIGN_UP, CALL, etc.
    ctaUrl: text("cta_url"),

    // Event template fields
    eventTitle: text("event_title"),
    eventDuration: integer("event_duration"), // Duration in minutes (for relative scheduling)

    // Offer template fields
    offerCouponCode: text("offer_coupon_code"),
    offerTerms: text("offer_terms"),
    offerRedeemUrl: text("offer_redeem_url"),

    // AI Settings for this template
    aiTone: text("ai_tone"), // professional, friendly, urgent, promotional, casual

    // Usage stats
    usageCount: integer("usage_count").default(0),
    lastUsedAt: timestamp("last_used_at"),

    // Timestamps
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      profileIdIdx: index("post_templates_profile_id_idx").on(table.profileId),
      locationIdIdx: index("post_templates_location_id_idx").on(
        table.locationId,
      ),
      topicTypeIdx: index("post_templates_topic_type_idx").on(table.topicType),

      // RLS Policies
      selectOwn: pgPolicy("post_templates_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.profileId} = auth.uid()`,
      }),
      insertOwn: pgPolicy("post_templates_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.profileId} = auth.uid()`,
      }),
      updateOwn: pgPolicy("post_templates_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.profileId} = auth.uid()`,
      }),
      deleteOwn: pgPolicy("post_templates_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.profileId} = auth.uid()`,
      }),
    };
  },
);

// Post Templates Relations
export const postTemplatesRelations = relations(postTemplates, ({ one }) => ({
  location: one(locations, {
    fields: [postTemplates.locationId],
    references: [locations.id],
  }),
  profile: one(profiles, {
    fields: [postTemplates.profileId],
    references: [profiles.id],
  }),
}));

// =============================================================================
// PHASE 2: Smart Review Response System
// =============================================================================

// Review Pattern Type Enum
export const reviewPatternTypeEnum = pgEnum("review_pattern_type", [
  "complaint",
  "praise",
  "question",
  "suggestion",
]);

// 15. Review Patterns - Recurring issues/praises detected in reviews
export const reviewPatterns = pgTable(
  "review_patterns",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),

    // Pattern Classification
    patternType: reviewPatternTypeEnum("pattern_type").notNull(), // complaint | praise | question | suggestion
    topic: text("topic").notNull(), // e.g., 'waiting_time', 'food_quality', 'staff_behavior', 'cleanliness'

    // Pattern Data
    occurrenceCount: integer("occurrence_count").default(1).notNull(),
    reviewIds: jsonb("review_ids")
      .default(sql`'[]'::jsonb`)
      .notNull(), // Array of review IDs that match this pattern
    sampleQuotes: jsonb("sample_quotes").default(sql`'[]'::jsonb`), // Example quotes from reviews

    // AI Analysis
    embedding: vector("embedding", { dimensions: 768 }), // For semantic similarity matching
    severity: text("severity"), // 'critical' | 'major' | 'minor' (for complaints)

    // Resolution Status
    isAddressed: boolean("is_addressed").default(false).notNull(),
    addressedAt: timestamp("addressed_at"),
    resolutionNotes: text("resolution_notes"),

    // Metadata
    firstSeenAt: timestamp("first_seen_at").defaultNow().notNull(),
    lastSeenAt: timestamp("last_seen_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      locationIdIdx: index("review_patterns_location_id_idx").on(
        table.locationId,
      ),
      patternTypeIdx: index("review_patterns_pattern_type_idx").on(
        table.patternType,
      ),
      topicIdx: index("review_patterns_topic_idx").on(table.topic),
      isAddressedIdx: index("review_patterns_is_addressed_idx").on(
        table.isAddressed,
      ),
      // Composite for finding unaddressed complaints
      locationTypeAddressedIdx: index(
        "review_patterns_location_type_addressed_idx",
      ).on(table.locationId, table.patternType, table.isAddressed),

      // RLS Policies
      selectOwn: pgPolicy("review_patterns_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("review_patterns_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("review_patterns_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("review_patterns_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// Ticket Priority & Status Enums
export const ticketPriorityEnum = pgEnum("ticket_priority", [
  "urgent",
  "high",
  "medium",
  "low",
]);
export const ticketStatusEnum = pgEnum("ticket_status", [
  "open",
  "in_progress",
  "resolved",
  "closed",
]);
export const ticketCategoryEnum = pgEnum("ticket_category", [
  "service",
  "product",
  "staff",
  "facility",
  "pricing",
  "other",
]);

// 16. Internal Tickets - Action items generated from reviews
export const internalTickets = pgTable(
  "internal_tickets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),
    reviewId: uuid("review_id").references(() => reviews.id, {
      onDelete: "set null",
    }),
    patternId: uuid("pattern_id").references(() => reviewPatterns.id, {
      onDelete: "set null",
    }),

    // Ticket Content
    title: text("title").notNull(),
    description: text("description"),
    category: ticketCategoryEnum("category"),

    // Priority & Status
    priority: ticketPriorityEnum("priority").default("medium").notNull(),
    status: ticketStatusEnum("status").default("open").notNull(),

    // AI Analysis
    suggestedAction: text("suggested_action"), // AI-suggested resolution
    rootCause: text("root_cause"), // AI-detected root cause

    // Resolution
    assignedTo: text("assigned_to"), // Staff member name/role
    resolvedAt: timestamp("resolved_at"),
    resolutionNotes: text("resolution_notes"),

    // Metadata
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      locationIdIdx: index("internal_tickets_location_id_idx").on(
        table.locationId,
      ),
      reviewIdIdx: index("internal_tickets_review_id_idx").on(table.reviewId),
      priorityIdx: index("internal_tickets_priority_idx").on(table.priority),
      statusIdx: index("internal_tickets_status_idx").on(table.status),
      // Composite for finding open tickets by priority
      locationStatusPriorityIdx: index(
        "internal_tickets_location_status_priority_idx",
      ).on(table.locationId, table.status, table.priority),

      // RLS Policies
      selectOwn: pgPolicy("internal_tickets_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("internal_tickets_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("internal_tickets_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("internal_tickets_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// Review Patterns Relations
export const reviewPatternsRelations = relations(
  reviewPatterns,
  ({ one, many }) => ({
    location: one(locations, {
      fields: [reviewPatterns.locationId],
      references: [locations.id],
    }),
    tickets: many(internalTickets),
  }),
);

// Internal Tickets Relations
export const internalTicketsRelations = relations(
  internalTickets,
  ({ one }) => ({
    location: one(locations, {
      fields: [internalTickets.locationId],
      references: [locations.id],
    }),
    review: one(reviews, {
      fields: [internalTickets.reviewId],
      references: [reviews.id],
    }),
    pattern: one(reviewPatterns, {
      fields: [internalTickets.patternId],
      references: [reviewPatterns.id],
    }),
  }),
);

// 16b. Improvement Plans - Track progress on issue resolution plans
export const improvementPlans = pgTable(
  "improvement_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),
    topic: text("topic").notNull(), // e.g., "Slow Service"
    completedSteps: jsonb("completed_steps").$type<string[]>().default([]),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      locationTopicIdx: index("improvement_plans_location_topic_idx").on(
        table.locationId,
        table.topic,
      ),

      // RLS Policies
      selectOwn: pgPolicy("improvement_plans_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("improvement_plans_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("improvement_plans_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("improvement_plans_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// Improvement Plans Relations
export const improvementPlansRelations = relations(
  improvementPlans,
  ({ one }) => ({
    location: one(locations, {
      fields: [improvementPlans.locationId],
      references: [locations.id],
    }),
  }),
);

// =============================================================================
// PHASE 3: Autonomous AI Agent
// =============================================================================

// Agent Action Type & Status Enums
export const agentActionTypeEnum = pgEnum("agent_action_type", [
  "reply_to_review",
  "create_post",
  "update_hours",
  "create_ticket",
  "send_alert",
  "analyze_reviews",
]);
export const agentActionStatusEnum = pgEnum("agent_action_status", [
  "pending_approval",
  "approved",
  "rejected",
  "executed",
  "failed",
  "expired",
]);

// 17. Agent Actions - Autonomous suggestions and executed actions
export const agentActions = pgTable(
  "agent_actions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),

    // Action Details
    actionType: agentActionTypeEnum("action_type").notNull(),
    actionData: jsonb("action_data").notNull(), // Type-specific payload
    reasoning: text("reasoning").notNull(), // AI explanation for the action

    // Confidence & Priority
    confidenceScore: real("confidence_score").notNull(), // 0-1
    priority: ticketPriorityEnum("priority").default("medium").notNull(),

    // Approval Flow
    status: agentActionStatusEnum("status")
      .default("pending_approval")
      .notNull(),
    requiresApproval: boolean("requires_approval").default(true).notNull(),
    userDecision: text("user_decision"), // approve | reject | modify
    userFeedback: text("user_feedback"), // Optional feedback on decision
    decidedAt: timestamp("decided_at"),
    decidedBy: uuid("decided_by").references(() => profiles.id, {
      onDelete: "set null",
    }),

    // Execution
    executedAt: timestamp("executed_at"),
    executionResult: jsonb("execution_result"), // Success/failure details
    outcomeSuccess: boolean("outcome_success"),

    // Expiration (actions expire if not acted upon)
    expiresAt: timestamp("expires_at"),

    // Metadata
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      locationIdIdx: index("agent_actions_location_id_idx").on(
        table.locationId,
      ),
      statusIdx: index("agent_actions_status_idx").on(table.status),
      actionTypeIdx: index("agent_actions_action_type_idx").on(
        table.actionType,
      ),
      createdAtIdx: index("agent_actions_created_at_idx").on(table.createdAt),
      // Composite for finding pending actions
      locationStatusIdx: index("agent_actions_location_status_idx").on(
        table.locationId,
        table.status,
      ),

      // RLS Policies
      selectOwn: pgPolicy("agent_actions_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("agent_actions_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("agent_actions_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("agent_actions_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// Guardrail Rule Type Enum
export const guardrailRuleTypeEnum = pgEnum("guardrail_rule_type", [
  "auto_execute", // Execute without approval
  "require_approval", // Always require approval
  "block", // Never allow this action
]);

// 18. Agent Guardrails - User-defined rules for autonomous behavior
export const agentGuardrails = pgTable(
  "agent_guardrails",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),

    // Rule Definition
    ruleType: guardrailRuleTypeEnum("rule_type").notNull(),
    actionType: agentActionTypeEnum("action_type").notNull(),

    // Conditions (when this rule applies)
    conditions: jsonb("conditions").notNull().$type<{
      starRating?: { min?: number; max?: number }; // For review replies
      confidenceThreshold?: number; // Minimum confidence to apply
      timeOfDay?: { start?: string; end?: string }; // Time restrictions
      maxPerDay?: number; // Daily limit
      keywords?: string[]; // Trigger words
    }>(),

    // Status
    isActive: boolean("is_active").default(true).notNull(),

    // Metadata
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      locationIdIdx: index("agent_guardrails_location_id_idx").on(
        table.locationId,
      ),
      actionTypeIdx: index("agent_guardrails_action_type_idx").on(
        table.actionType,
      ),
      isActiveIdx: index("agent_guardrails_is_active_idx").on(table.isActive),

      // RLS Policies
      selectOwn: pgPolicy("agent_guardrails_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("agent_guardrails_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("agent_guardrails_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("agent_guardrails_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// Anomaly Type & Severity Enums
export const anomalyTypeEnum = pgEnum("anomaly_type", [
  "rating_drop", // Sudden rating decrease
  "review_surge", // Unusual volume of reviews
  "negative_trend", // Increasing negative sentiment
  "competitor_change", // Competitor activity detected
  "response_delay", // Reviews not being responded to
]);
export const anomalySeverityEnum = pgEnum("anomaly_severity", [
  "critical",
  "warning",
  "info",
]);

// 19. Anomaly Detections - AI-detected unusual patterns
export const anomalyDetections = pgTable(
  "anomaly_detections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),

    // Anomaly Details
    anomalyType: anomalyTypeEnum("anomaly_type").notNull(),
    severity: anomalySeverityEnum("severity").notNull(),
    description: text("description").notNull(),

    // Metrics
    detectedValue: real("detected_value"), // The anomalous value
    expectedValue: real("expected_value"), // What was expected
    deviationPercent: real("deviation_percent"), // How far off

    // Context
    relatedReviewIds: jsonb("related_review_ids").default(sql`'[]'::jsonb`),
    suggestedActions: jsonb("suggested_actions").default(sql`'[]'::jsonb`),

    // Resolution
    isResolved: boolean("is_resolved").default(false).notNull(),
    resolvedAt: timestamp("resolved_at"),
    resolutionNotes: text("resolution_notes"),

    // Linked Action (if one was created)
    actionId: uuid("action_id").references(() => agentActions.id, {
      onDelete: "set null",
    }),

    // Metadata
    detectedAt: timestamp("detected_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      locationIdIdx: index("anomaly_detections_location_id_idx").on(
        table.locationId,
      ),
      anomalyTypeIdx: index("anomaly_detections_anomaly_type_idx").on(
        table.anomalyType,
      ),
      severityIdx: index("anomaly_detections_severity_idx").on(table.severity),
      isResolvedIdx: index("anomaly_detections_is_resolved_idx").on(
        table.isResolved,
      ),
      detectedAtIdx: index("anomaly_detections_detected_at_idx").on(
        table.detectedAt,
      ),

      // RLS Policies
      selectOwn: pgPolicy("anomaly_detections_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("anomaly_detections_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("anomaly_detections_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("anomaly_detections_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// Agent Actions Relations
export const agentActionsRelations = relations(agentActions, ({ one }) => ({
  location: one(locations, {
    fields: [agentActions.locationId],
    references: [locations.id],
  }),
  decidedByUser: one(profiles, {
    fields: [agentActions.decidedBy],
    references: [profiles.id],
  }),
}));

// Agent Guardrails Relations
export const agentGuardrailsRelations = relations(
  agentGuardrails,
  ({ one }) => ({
    location: one(locations, {
      fields: [agentGuardrails.locationId],
      references: [locations.id],
    }),
  }),
);

// Anomaly Detections Relations
export const anomalyDetectionsRelations = relations(
  anomalyDetections,
  ({ one }) => ({
    location: one(locations, {
      fields: [anomalyDetections.locationId],
      references: [locations.id],
    }),
    action: one(agentActions, {
      fields: [anomalyDetections.actionId],
      references: [agentActions.id],
    }),
  }),
);

// ==========================================
// Phase 4: Predictive Intelligence
// ==========================================

// Prediction Type Enum
export const predictionTypeEnum = pgEnum("prediction_type", [
  "rating_drop",
  "rating_rise",
  "review_surge",
  "review_decline",
  "negative_trend",
  "positive_trend",
  "seasonal_pattern",
]);

// Metric Type Enum
export const metricTypeEnum = pgEnum("metric_type", [
  "daily_rating",
  "daily_reviews",
  "sentiment_score",
  "response_rate",
  "response_time",
]);

// Timeframe Enum
export const predictionTimeframeEnum = pgEnum("prediction_timeframe", [
  "7d",
  "14d",
  "30d",
  "60d",
  "90d",
]);

// 22. Predictions - AI-generated predictions
export const predictions = pgTable(
  "predictions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),

    // Prediction details
    predictionType: predictionTypeEnum("prediction_type").notNull(),
    predictedValue: real("predicted_value"),
    currentValue: real("current_value"),
    probability: real("probability").notNull(), // 0-1 confidence
    timeframe: predictionTimeframeEnum("timeframe").notNull(),
    targetDate: timestamp("target_date").notNull(), // When prediction should materialize

    // Contributing factors
    factors: jsonb("factors")
      .$type<
        {
          factor: string;
          impact: number; // -1 to 1
          description: string;
        }[]
      >()
      .default(sql`'[]'::jsonb`),

    // Suggested actions
    suggestedActions: jsonb("suggested_actions")
      .$type<
        {
          action: string;
          priority: "high" | "medium" | "low";
          expectedImpact: string;
        }[]
      >()
      .default(sql`'[]'::jsonb`),

    // Outcome tracking
    actualValue: real("actual_value"), // For accuracy tracking
    wasAccurate: boolean("was_accurate"), // Did prediction come true?
    accuracyScore: real("accuracy_score"), // How close was the prediction?
    evaluatedAt: timestamp("evaluated_at"),

    // Status
    isActive: boolean("is_active").default(true).notNull(),
    dismissedAt: timestamp("dismissed_at"),
    dismissedBy: uuid("dismissed_by").references(() => profiles.id, {
      onDelete: "set null",
    }),

    // Metadata
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      locationIdIdx: index("predictions_location_id_idx").on(table.locationId),
      predictionTypeIdx: index("predictions_prediction_type_idx").on(
        table.predictionType,
      ),
      targetDateIdx: index("predictions_target_date_idx").on(table.targetDate),
      isActiveIdx: index("predictions_is_active_idx").on(table.isActive),
      locationActiveIdx: index("predictions_location_active_idx").on(
        table.locationId,
        table.isActive,
      ),

      // RLS Policies
      selectOwn: pgPolicy("predictions_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("predictions_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("predictions_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("predictions_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// 23. Historical Metrics - Time series data for predictions
export const historicalMetrics = pgTable(
  "historical_metrics",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),

    // Metric data
    metricType: metricTypeEnum("metric_type").notNull(),
    metricValue: real("metric_value").notNull(),
    recordedDate: timestamp("recorded_date").notNull(),

    // Optional breakdown
    breakdown: jsonb("breakdown").$type<Record<string, number>>(), // e.g., { "5star": 10, "4star": 5 }

    // Metadata
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      locationIdIdx: index("historical_metrics_location_id_idx").on(
        table.locationId,
      ),
      metricTypeIdx: index("historical_metrics_metric_type_idx").on(
        table.metricType,
      ),
      recordedDateIdx: index("historical_metrics_recorded_date_idx").on(
        table.recordedDate,
      ),
      locationDateIdx: index("historical_metrics_location_date_idx").on(
        table.locationId,
        table.recordedDate,
      ),

      // RLS Policies
      selectOwn: pgPolicy("historical_metrics_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("historical_metrics_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("historical_metrics_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// Predictions Relations
export const predictionsRelations = relations(predictions, ({ one }) => ({
  location: one(locations, {
    fields: [predictions.locationId],
    references: [locations.id],
  }),
  dismissedByUser: one(profiles, {
    fields: [predictions.dismissedBy],
    references: [profiles.id],
  }),
}));

// Historical Metrics Relations
export const historicalMetricsRelations = relations(
  historicalMetrics,
  ({ one }) => ({
    location: one(locations, {
      fields: [historicalMetrics.locationId],
      references: [locations.id],
    }),
  }),
);

// ==========================================
// Phase 5: Competitive Intelligence
// ==========================================

// Competitor Change Type Enum
export const competitorChangeTypeEnum = pgEnum("competitor_change_type", [
  "rating_change",
  "review_count_change",
  "new_photos",
  "hours_change",
  "new_offer",
  "price_change",
  "new_service",
  "closed_temporarily",
  "closed_permanently",
]);

// Insight Type Enum
export const competitorInsightTypeEnum = pgEnum("competitor_insight_type", [
  "response_pattern",
  "pricing_trend",
  "service_gap",
  "strength",
  "weakness",
  "opportunity",
  "threat",
]);

// 24. Competitors - Tracked competitor businesses
export const competitors = pgTable(
  "competitors",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),

    // Competitor identity
    name: text("name").notNull(),
    googlePlaceId: text("google_place_id"),
    address: text("address"),
    phone: text("phone"),
    website: text("website"),

    // Current snapshot
    currentRating: real("current_rating"),
    currentReviewCount: integer("current_review_count"),
    priceLevel: integer("price_level"), // 1-4
    businessStatus: text("business_status"), // OPERATIONAL, CLOSED_TEMPORARILY, etc.

    // Last snapshot data (for comparison)
    lastSnapshot: jsonb("last_snapshot").$type<{
      rating: number;
      reviewCount: number;
      photos: number;
      hours: Record<string, string>;
      fetchedAt: string;
    }>(),

    // Tracking settings
    isActive: boolean("is_active").default(true).notNull(),
    trackingPriority: text("tracking_priority").default("normal"), // high, normal, low
    lastSyncAt: timestamp("last_sync_at"),
    syncError: text("sync_error"),

    // Metadata
    addedBy: uuid("added_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      locationIdIdx: index("competitors_location_id_idx").on(table.locationId),
      googlePlaceIdIdx: index("competitors_google_place_id_idx").on(
        table.googlePlaceId,
      ),
      isActiveIdx: index("competitors_is_active_idx").on(table.isActive),
      locationActiveIdx: index("competitors_location_active_idx").on(
        table.locationId,
        table.isActive,
      ),

      // RLS Policies
      selectOwn: pgPolicy("competitors_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("competitors_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("competitors_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("competitors_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// 25. Competitor Changes - Detected changes in competitors
export const competitorChanges = pgTable(
  "competitor_changes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    competitorId: uuid("competitor_id")
      .references(() => competitors.id, { onDelete: "cascade" })
      .notNull(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),

    // Change details
    changeType: competitorChangeTypeEnum("change_type").notNull(),
    previousValue: jsonb("previous_value"),
    newValue: jsonb("new_value"),
    changeMagnitude: real("change_magnitude"), // For numeric changes

    // Analysis
    isOpportunity: boolean("is_opportunity").default(false),
    isThreat: boolean("is_threat").default(false),
    suggestedResponse: text("suggested_response"),

    // Status
    isReviewed: boolean("is_reviewed").default(false).notNull(),
    reviewedAt: timestamp("reviewed_at"),
    reviewedBy: uuid("reviewed_by").references(() => profiles.id, {
      onDelete: "set null",
    }),

    // Metadata
    detectedAt: timestamp("detected_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      competitorIdIdx: index("competitor_changes_competitor_id_idx").on(
        table.competitorId,
      ),
      locationIdIdx: index("competitor_changes_location_id_idx").on(
        table.locationId,
      ),
      changeTypeIdx: index("competitor_changes_change_type_idx").on(
        table.changeType,
      ),
      detectedAtIdx: index("competitor_changes_detected_at_idx").on(
        table.detectedAt,
      ),
      isReviewedIdx: index("competitor_changes_is_reviewed_idx").on(
        table.isReviewed,
      ),

      // RLS Policies
      selectOwn: pgPolicy("competitor_changes_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("competitor_changes_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("competitor_changes_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("competitor_changes_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// 26. Competitor Insights - Aggregated competitive intelligence
export const competitorInsights = pgTable(
  "competitor_insights",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),
    competitorId: uuid("competitor_id").references(() => competitors.id, {
      onDelete: "cascade",
    }),

    // Insight details
    insightType: competitorInsightTypeEnum("insight_type").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),

    // Suggested actions
    suggestedActions: jsonb("suggested_actions")
      .$type<
        {
          action: string;
          priority: "high" | "medium" | "low";
          expectedImpact: string;
        }[]
      >()
      .default(sql`'[]'::jsonb`),

    // Supporting data
    supportingData: jsonb("supporting_data").$type<Record<string, unknown>>(),
    confidence: real("confidence").default(0.8), // 0-1

    // Status
    isActive: boolean("is_active").default(true).notNull(),
    isActedUpon: boolean("is_acted_upon").default(false),
    actedUponAt: timestamp("acted_upon_at"),

    // Metadata
    generatedAt: timestamp("generated_at").defaultNow().notNull(),
    expiresAt: timestamp("expires_at"), // Some insights become stale
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      locationIdIdx: index("competitor_insights_location_id_idx").on(
        table.locationId,
      ),
      competitorIdIdx: index("competitor_insights_competitor_id_idx").on(
        table.competitorId,
      ),
      insightTypeIdx: index("competitor_insights_insight_type_idx").on(
        table.insightType,
      ),
      isActiveIdx: index("competitor_insights_is_active_idx").on(
        table.isActive,
      ),

      // RLS Policies
      selectOwn: pgPolicy("competitor_insights_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      insertOwn: pgPolicy("competitor_insights_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      updateOwn: pgPolicy("competitor_insights_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
      deleteOwn: pgPolicy("competitor_insights_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.locationId} IN (
        SELECT l.id FROM locations l
        INNER JOIN google_accounts ga ON l.account_id = ga.id
        WHERE ga.profile_id = auth.uid()
      )`,
      }),
    };
  },
);

// Competitors Relations
export const competitorsRelations = relations(competitors, ({ one, many }) => ({
  location: one(locations, {
    fields: [competitors.locationId],
    references: [locations.id],
  }),
  addedByUser: one(profiles, {
    fields: [competitors.addedBy],
    references: [profiles.id],
  }),
  changes: many(competitorChanges),
  insights: many(competitorInsights),
}));

// Competitor Changes Relations
export const competitorChangesRelations = relations(
  competitorChanges,
  ({ one }) => ({
    competitor: one(competitors, {
      fields: [competitorChanges.competitorId],
      references: [competitors.id],
    }),
    location: one(locations, {
      fields: [competitorChanges.locationId],
      references: [locations.id],
    }),
    reviewedByUser: one(profiles, {
      fields: [competitorChanges.reviewedBy],
      references: [profiles.id],
    }),
  }),
);

// Competitor Insights Relations
export const competitorInsightsRelations = relations(
  competitorInsights,
  ({ one }) => ({
    location: one(locations, {
      fields: [competitorInsights.locationId],
      references: [locations.id],
    }),
    competitor: one(competitors, {
      fields: [competitorInsights.competitorId],
      references: [competitors.id],
    }),
  }),
);

// ==========================================
// Phase 6: Proactive Notifications
// ==========================================

// Notification Priority Enum
export const notificationPriorityEnum = pgEnum("notification_priority", [
  "urgent",
  "important",
  "opportunity",
  "info",
]);

// Notification Category Enum
export const notificationCategoryEnum = pgEnum("notification_category", [
  "negative_review",
  "positive_review",
  "rating_change",
  "review_surge",
  "competitor_action",
  "prediction_alert",
  "anomaly_detected",
  "action_required",
  "system",
]);

// 27. Notification Preferences - User notification settings
export const notificationPreferences = pgTable(
  "notification_preferences",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .references(() => profiles.id, { onDelete: "cascade" })
      .notNull(),
    locationId: uuid("location_id").references(() => locations.id, {
      onDelete: "cascade",
    }),

    // Channel settings (Dashboard + Email only)
    inAppEnabled: boolean("in_app_enabled").default(true).notNull(),
    emailEnabled: boolean("email_enabled").default(true).notNull(),

    // Priority settings
    urgentEnabled: boolean("urgent_enabled").default(true).notNull(),
    importantEnabled: boolean("important_enabled").default(true).notNull(),
    opportunityEnabled: boolean("opportunity_enabled").default(true).notNull(),
    infoEnabled: boolean("info_enabled").default(false).notNull(),

    // Quiet hours (no email during these hours)
    quietHoursEnabled: boolean("quiet_hours_enabled").default(false).notNull(),
    quietHoursStart: text("quiet_hours_start").default("22:00"), // HH:mm format
    quietHoursEnd: text("quiet_hours_end").default("08:00"),

    // Daily digest
    dailyDigestEnabled: boolean("daily_digest_enabled").default(true).notNull(),
    dailyDigestTime: text("daily_digest_time").default("09:00"), // HH:mm format

    // Metadata
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      profileLocationIdx: index(
        "notification_preferences_profile_location_idx",
      ).on(table.profileId, table.locationId),
      profileIdIdx: index("notification_preferences_profile_id_idx").on(
        table.profileId,
      ),

      // RLS Policies
      selectOwn: pgPolicy("notification_preferences_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.profileId} = auth.uid()`,
      }),
      insertOwn: pgPolicy("notification_preferences_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.profileId} = auth.uid()`,
      }),
      updateOwn: pgPolicy("notification_preferences_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.profileId} = auth.uid()`,
      }),
      deleteOwn: pgPolicy("notification_preferences_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.profileId} = auth.uid()`,
      }),
    };
  },
);

// 28. Notifications - Notification records
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .references(() => profiles.id, { onDelete: "cascade" })
      .notNull(),
    locationId: uuid("location_id").references(() => locations.id, {
      onDelete: "cascade",
    }),

    // Notification content
    title: text("title").notNull(),
    body: text("body").notNull(),
    priority: notificationPriorityEnum("priority").notNull(),
    category: notificationCategoryEnum("category").notNull(),

    // Action URL (where to go when clicked)
    actionUrl: text("action_url"),

    // Related entities
    relatedReviewId: uuid("related_review_id").references(() => reviews.id, {
      onDelete: "set null",
    }),
    relatedActionId: uuid("related_action_id").references(
      () => agentActions.id,
      { onDelete: "set null" },
    ),

    // Delivery status
    sentViaInApp: boolean("sent_via_in_app").default(false).notNull(),
    sentViaEmail: boolean("sent_via_email").default(false).notNull(),
    emailSentAt: timestamp("email_sent_at"),

    // Read status
    isRead: boolean("is_read").default(false).notNull(),
    readAt: timestamp("read_at"),

    // Additional data
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),

    // Metadata
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      profileIdIdx: index("notifications_profile_id_idx").on(table.profileId),
      locationIdIdx: index("notifications_location_id_idx").on(
        table.locationId,
      ),
      isReadIdx: index("notifications_is_read_idx").on(table.isRead),
      priorityIdx: index("notifications_priority_idx").on(table.priority),
      createdAtIdx: index("notifications_created_at_idx").on(table.createdAt),
      profileUnreadIdx: index("notifications_profile_unread_idx").on(
        table.profileId,
        table.isRead,
      ),

      // RLS Policies
      selectOwn: pgPolicy("notifications_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.profileId} = auth.uid()`,
      }),
      insertOwn: pgPolicy("notifications_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.profileId} = auth.uid()`,
      }),
      updateOwn: pgPolicy("notifications_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`${table.profileId} = auth.uid()`,
      }),
      deleteOwn: pgPolicy("notifications_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${table.profileId} = auth.uid()`,
      }),
    };
  },
);

// Notification Preferences Relations
export const notificationPreferencesRelations = relations(
  notificationPreferences,
  ({ one }) => ({
    profile: one(profiles, {
      fields: [notificationPreferences.profileId],
      references: [profiles.id],
    }),
    location: one(locations, {
      fields: [notificationPreferences.locationId],
      references: [locations.id],
    }),
  }),
);

// Notifications Relations
export const notificationsRelations = relations(notifications, ({ one }) => ({
  profile: one(profiles, {
    fields: [notifications.profileId],
    references: [profiles.id],
  }),
  location: one(locations, {
    fields: [notifications.locationId],
    references: [locations.id],
  }),
  relatedReview: one(reviews, {
    fields: [notifications.relatedReviewId],
    references: [reviews.id],
  }),
  relatedAction: one(agentActions, {
    fields: [notifications.relatedActionId],
    references: [agentActions.id],
  }),
}));

// System Health Logs - for recording system health checks
export const systemHealthLogs = pgTable("system_health_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  checkType: text("check_type").notNull(), // 'database' | 'google_api' | 'ai' | 'inngest' | 'stripe'
  status: text("status").notNull(), // 'healthy' | 'warning' | 'critical'
  responseTime: integer("response_time"), // in milliseconds
  details: jsonb("details"), // check details
  errorMessage: text("error_message"),
  checkedAt: timestamp("checked_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// System Alerts - for automatic alerts
export const systemAlerts = pgTable("system_alerts", {
  id: uuid("id").defaultRandom().primaryKey(),
  severity: text("severity").notNull(), // 'info' | 'warning' | 'critical'
  component: text("component").notNull(), // 'database' | 'google_api' | etc.
  message: text("message").notNull(),
  details: jsonb("details"),
  resolved: timestamp("resolved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// Admin Activity Logs - for recording all admin operations
export const adminActivityLogs = pgTable("admin_activity_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  adminId: uuid("admin_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  adminEmail: text("admin_email").notNull(),
  action: text("action").notNull(), // 'user_suspended' | 'user_deleted' | 'config_changed'
  resourceType: text("resource_type"), // 'user' | 'location' | 'subscription'
  resourceId: text("resource_id"),
  details: jsonb("details"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// User Audit Logs - tracks important user actions for debugging and compliance
export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  action: text("action").notNull(), // 'location.update' | 'review.reply' | etc.
  resourceType: text("resource_type").notNull(), // 'location' | 'review' | 'account' | 'settings' | 'sync'
  resourceId: uuid("resource_id"),
  resourceName: text("resource_name"),
  details: jsonb("details"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// Subscriptions - Stripe subscription tracking
export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").defaultRandom().primaryKey(),
  profileId: uuid("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  stripeSubscriptionId: text("stripe_subscription_id").notNull().unique(),
  stripeCustomerId: text("stripe_customer_id").notNull(),
  stripePriceId: text("stripe_price_id").notNull(),
  status: text("status").notNull(), // 'active' | 'canceled' | 'past_due' | 'trialing'
  tier: subscriptionTierEnum("tier").notNull(),
  amount: real("amount").notNull(), // Monthly subscription amount in USD
  currentPeriodStart: timestamp("current_period_start").notNull(),
  currentPeriodEnd: timestamp("current_period_end").notNull(),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false).notNull(),
  canceledAt: timestamp("canceled_at"),
  trialStart: timestamp("trial_start"),
  trialEnd: timestamp("trial_end"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Revenue Metrics - Daily MRR/ARR tracking
export const revenueMetrics = pgTable("revenue_metrics", {
  id: uuid("id").defaultRandom().primaryKey(),
  date: timestamp("date").notNull().unique(),
  mrr: real("mrr").notNull(), // Monthly Recurring Revenue
  arr: real("arr").notNull(), // Annual Recurring Revenue
  activeSubscriptions: integer("active_subscriptions").notNull(),
  newSubscriptions: integer("new_subscriptions").notNull(),
  canceledSubscriptions: integer("canceled_subscriptions").notNull(),
  churnRate: real("churn_rate"), // Percentage
  avgRevenuePerUser: real("avg_revenue_per_user"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ==========================================
// Widget Chat Tables - Public-facing chatbot
// ==========================================

// Widget Chat Sessions (for anonymous visitors and logged-in users)
export const widgetChatSessions = pgTable(
  "widget_chat_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: text("session_id").notNull().unique(), // Client-generated session ID
    ipHash: text("ip_hash"), // Hashed IP for rate limiting
    userId: uuid("user_id").references(() => profiles.id, {
      onDelete: "set null",
    }), // NULL for visitors, set if logged in
    locale: text("locale").default("en"),
    startedAt: timestamp("started_at").defaultNow(),
    lastActivityAt: timestamp("last_activity_at").defaultNow(),
    messageCount: integer("message_count").default(0),
    handoffRequested: boolean("handoff_requested").default(false),
    metadata: jsonb("metadata").default({}), // Browser info, referrer, etc.
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      sessionIdIdx: index("widget_sessions_session_id_idx").on(table.sessionId),
      userIdIdx: index("widget_sessions_user_id_idx").on(table.userId),
      createdAtIdx: index("widget_sessions_created_at_idx").on(table.createdAt),
    };
  },
);

// Widget Chat Messages
export const widgetChatMessages = pgTable(
  "widget_chat_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .references(() => widgetChatSessions.id, { onDelete: "cascade" })
      .notNull(),
    role: text("role", { enum: ["user", "assistant", "system"] }).notNull(),
    content: text("content").notNull(),
    feedback: text("feedback", { enum: ["helpful", "not_helpful"] }),
    kbEntriesUsed: jsonb("kb_entries_used"), // Knowledge base entries referenced
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      sessionIdIdx: index("widget_messages_session_id_idx").on(table.sessionId),
      createdAtIdx: index("widget_messages_created_at_idx").on(table.createdAt),
    };
  },
);

// Widget Handoff Requests (when AI can't help)
export const widgetHandoffRequests = pgTable(
  "widget_handoff_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id").references(() => widgetChatSessions.id, {
      onDelete: "set null",
    }),
    email: text("email").notNull(),
    name: text("name"),
    message: text("message").notNull(),
    conversationSummary: text("conversation_summary"),
    unresolvedQuery: text("unresolved_query"),
    status: text("status", {
      enum: ["pending", "contacted", "resolved"],
    }).default("pending"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    resolvedAt: timestamp("resolved_at"),
  },
  (table) => {
    return {
      statusIdx: index("widget_handoff_status_idx").on(table.status),
      createdAtIdx: index("widget_handoff_created_at_idx").on(table.createdAt),
    };
  },
);

// Briefing History - tracks daily briefings for cooldown and history features
export const briefingHistory = pgTable(
  "briefing_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id, { onDelete: "cascade" })
      .notNull(),
    userId: uuid("user_id")
      .references(() => profiles.id, { onDelete: "cascade" })
      .notNull(),
    briefingType: text("briefing_type", {
      enum: ["daily_overview", "tab_specific", "on_demand"],
    })
      .default("daily_overview")
      .notNull(),
    summary: jsonb("summary"), // Stores the briefing data returned by AI
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      // Index for quick lookup of last briefing per location/user
      locationUserIdx: index("briefing_history_location_user_idx").on(
        table.locationId,
        table.userId,
        table.createdAt,
      ),
      // Index for fetching user's briefing history
      userIdx: index("briefing_history_user_idx").on(
        table.userId,
        table.createdAt,
      ),

      // RLS Policies: Users can only see/create their own briefings
      selectOwn: pgPolicy("briefing_history_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`${table.userId} = auth.uid()`,
      }),
      insertOwn: pgPolicy("briefing_history_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${table.userId} = auth.uid()`,
      }),
    };
  },
);

// Export all schemas for convenience
export const schemas = {
  profiles,
  googleAccounts,
  locations,
  businessDna,
  knowledgeBase,
  dnaVersions,
  dnaPerformanceMetrics,
  reviews,
  media,
  posts,
  postTemplates,
  chats,
  messages,
  keywords,
  rankHistory,
  agentInteractions,
  learnedPatterns,
  businessMemory,
  reviewPatterns,
  internalTickets,
  improvementPlans,
  agentActions,
  agentGuardrails,
  anomalyDetections,
  // Phase 4
  predictions,
  historicalMetrics,
  // Phase 5
  competitors,
  competitorChanges,
  competitorInsights,
  // Phase 6
  notificationPreferences,
  notifications,
  // Admin Dashboard
  systemHealthLogs,
  systemAlerts,
  adminActivityLogs,
  // User Audit Logs
  auditLogs,
  // Revenue & Billing
  subscriptions,
  revenueMetrics,
  // Widget Chat
  widgetChatSessions,
  widgetChatMessages,
  widgetHandoffRequests,
  // Briefing History
  briefingHistory,
};

// Export types for convenience
export type Profile = typeof profiles.$inferSelect;
export type GoogleAccount = typeof googleAccounts.$inferSelect;
export type Location = typeof locations.$inferSelect;
export type BusinessDNA = typeof businessDna.$inferSelect;
export type KnowledgeBase = typeof knowledgeBase.$inferSelect;
export type DnaVersion = typeof dnaVersions.$inferSelect;
export type DnaPerformanceMetric = typeof dnaPerformanceMetrics.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Media = typeof media.$inferSelect;
export type Chat = typeof chats.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Keyword = typeof keywords.$inferSelect;
export type RankHistory = typeof rankHistory.$inferSelect;
export type AgentInteraction = typeof agentInteractions.$inferSelect;
export type LearnedPattern = typeof learnedPatterns.$inferSelect;
export type BusinessMemory = typeof businessMemory.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type PostTemplate = typeof postTemplates.$inferSelect;

// Insert types
export type NewProfile = typeof profiles.$inferInsert;
export type NewGoogleAccount = typeof googleAccounts.$inferInsert;
export type NewLocation = typeof locations.$inferInsert;
export type NewBusinessDNA = typeof businessDna.$inferInsert;
export type NewKnowledgeBase = typeof knowledgeBase.$inferInsert;
export type NewDnaVersion = typeof dnaVersions.$inferInsert;
export type NewDnaPerformanceMetric = typeof dnaPerformanceMetrics.$inferInsert;
export type NewReview = typeof reviews.$inferInsert;
export type NewMedia = typeof media.$inferInsert;
export type NewChat = typeof chats.$inferInsert;
export type NewMessage = typeof messages.$inferInsert;
export type NewKeyword = typeof keywords.$inferInsert;
export type NewRankHistory = typeof rankHistory.$inferInsert;
export type NewAgentInteraction = typeof agentInteractions.$inferInsert;
export type NewLearnedPattern = typeof learnedPatterns.$inferInsert;
export type NewBusinessMemory = typeof businessMemory.$inferInsert;
export type NewPost = typeof posts.$inferInsert;
export type NewPostTemplate = typeof postTemplates.$inferInsert;
export type ReviewPattern = typeof reviewPatterns.$inferSelect;
export type NewReviewPattern = typeof reviewPatterns.$inferInsert;
export type InternalTicket = typeof internalTickets.$inferSelect;
export type NewInternalTicket = typeof internalTickets.$inferInsert;
export type ImprovementPlan = typeof improvementPlans.$inferSelect;
export type NewImprovementPlan = typeof improvementPlans.$inferInsert;

// Phase 3: Autonomous Agent types
export type AgentAction = typeof agentActions.$inferSelect;
export type NewAgentAction = typeof agentActions.$inferInsert;
export type AgentGuardrail = typeof agentGuardrails.$inferSelect;
export type NewAgentGuardrail = typeof agentGuardrails.$inferInsert;
export type AnomalyDetection = typeof anomalyDetections.$inferSelect;
export type NewAnomalyDetection = typeof anomalyDetections.$inferInsert;

// Phase 4: Predictive Intelligence types
export type Prediction = typeof predictions.$inferSelect;
export type NewPrediction = typeof predictions.$inferInsert;
export type HistoricalMetric = typeof historicalMetrics.$inferSelect;
export type NewHistoricalMetric = typeof historicalMetrics.$inferInsert;

// Phase 5: Competitive Intelligence types
export type Competitor = typeof competitors.$inferSelect;
export type NewCompetitor = typeof competitors.$inferInsert;
export type CompetitorChange = typeof competitorChanges.$inferSelect;
export type NewCompetitorChange = typeof competitorChanges.$inferInsert;
export type CompetitorInsight = typeof competitorInsights.$inferSelect;
export type NewCompetitorInsight = typeof competitorInsights.$inferInsert;

// Phase 6: Notification types
export type NotificationPreference =
  typeof notificationPreferences.$inferSelect;
export type NewNotificationPreference =
  typeof notificationPreferences.$inferInsert;
export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;

// Admin Dashboard types
export type SystemHealthLog = typeof systemHealthLogs.$inferSelect;
export type NewSystemHealthLog = typeof systemHealthLogs.$inferInsert;
export type SystemAlert = typeof systemAlerts.$inferSelect;
export type NewSystemAlert = typeof systemAlerts.$inferInsert;
export type AdminActivityLog = typeof adminActivityLogs.$inferSelect;
export type NewAdminActivityLog = typeof adminActivityLogs.$inferInsert;
export type AuditLog = typeof auditLogs.$inferSelect;
export type NewAuditLog = typeof auditLogs.$inferInsert;

// Revenue & Billing types
export type Subscription = typeof subscriptions.$inferSelect;
export type NewSubscription = typeof subscriptions.$inferInsert;
export type RevenueMetric = typeof revenueMetrics.$inferSelect;
export type NewRevenueMetric = typeof revenueMetrics.$inferInsert;

// Widget Chat types
export type WidgetChatSession = typeof widgetChatSessions.$inferSelect;
export type NewWidgetChatSession = typeof widgetChatSessions.$inferInsert;
export type WidgetChatMessage = typeof widgetChatMessages.$inferSelect;
export type NewWidgetChatMessage = typeof widgetChatMessages.$inferInsert;
export type WidgetHandoffRequest = typeof widgetHandoffRequests.$inferSelect;
export type NewWidgetHandoffRequest = typeof widgetHandoffRequests.$inferInsert;

// Briefing History types
export type BriefingHistory = typeof briefingHistory.$inferSelect;
export type NewBriefingHistory = typeof briefingHistory.$inferInsert;
