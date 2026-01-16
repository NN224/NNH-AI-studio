# Database Schema Reference

> **Source of truth:** `lib/db/schema.ts`

---

## Entity Relationship Diagram

```
┌─────────────────┐
│    profiles     │ (Synced from Supabase Auth)
│─────────────────│
│ id (PK)         │◄─────────────────────────────────────────┐
│ email           │                                          │
│ full_name       │                                          │
│ subscription_*  │                                          │
└────────┬────────┘                                          │
         │                                                   │
         │ profileId                                         │
         ▼                                                   │
┌─────────────────┐                                          │
│ google_accounts │                                          │
│─────────────────│                                          │
│ id (PK)         │◄───────────────────────┐                 │
│ profile_id (FK) │                        │                 │
│ google_email    │                        │                 │
│ access_token    │                        │                 │
│ refresh_token   │                        │                 │
│ connection_stat │                        │                 │
└────────┬────────┘                        │                 │
         │                                 │                 │
         │ accountId                       │                 │
         ▼                                 │                 │
┌─────────────────┐          ┌─────────────┴─────┐          │
│   locations     │          │   business_dna    │          │
│─────────────────│          │───────────────────│          │
│ id (PK)         │◄────────►│ id (PK)           │          │
│ account_id (FK) │          │ location_id (FK)  │          │
│ google_loc_id   │          │ voice_tone        │          │
│ name            │          │ language_style    │          │
│ address         │          │ key_phrases       │          │
│ settings (JSON) │          │ avoid_phrases     │          │
└────────┬────────┘          └───────────────────┘          │
         │                                                   │
         │ locationId                                        │
         ▼                                                   │
┌─────────────────┐          ┌─────────────────┐            │
│    reviews      │          │ suggested_posts │            │
│─────────────────│          │─────────────────│            │
│ id (PK)         │◄────┐    │ id (PK)         │            │
│ location_id (FK)│     │    │ location_id (FK)│            │
│ google_review_id│     │    │ title           │            │
│ reviewer_name   │     │    │ content         │            │
│ rating          │     │    │ topic_type      │            │
│ comment         │     │    │ status          │            │
│ reply           │     │    └─────────────────┘            │
│ sentiment       │     │                                    │
└────────┬────────┘     │                                    │
         │              │                                    │
         │ reviewId     │                                    │
         ▼              │                                    │
┌─────────────────┐     │                                    │
│ review_drafts   │     │                                    │
│─────────────────│     │                                    │
│ id (PK)         │     │                                    │
│ review_id (FK)  │─────┘                                    │
│ location_id (FK)│                                          │
│ draft_reply     │                                          │
│ confidence      │                                          │
│ status          │                                          │
└─────────────────┘                                          │
                                                             │
┌─────────────────┐                                          │
│  subscriptions  │──────────────────────────────────────────┘
│─────────────────│
│ id (PK)         │
│ profile_id (FK) │
│ stripe_*        │
│ plan_id         │
│ status          │
└─────────────────┘
```

---

## Core Tables

### profiles

User profile synced from Supabase Auth.

```typescript
export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(), // Matches auth.users.id
  email: text("email").notNull(),
  fullName: text("full_name"),
  avatarUrl: text("avatar_url"),

  // Subscription
  subscriptionTier: subscriptionTierEnum("subscription_tier").default("free"),
  subscriptionStatus: text("subscription_status").default("active"),
  subscriptionEndsAt: timestamp("subscription_ends_at"),

  // Account status
  isSuspended: boolean("is_suspended").default(false),
  suspendedAt: timestamp("suspended_at"),
  deletionRequestedAt: timestamp("deletion_requested_at"),

  // Timestamps
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
```

**Subscription Tiers:**

- `free` - Basic features, 1 location
- `starter` - AI replies, 3 locations
- `pro` - Business DNA, 10 locations
- `agency` - API access, unlimited

---

### google_accounts

Linked Google Business accounts.

```typescript
export const googleAccounts = pgTable(
  "google_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .references(() => profiles.id)
      .notNull(),

    // Google data
    googleEmail: text("google_email").notNull(),
    googleAccountId: text("google_account_id"),

    // OAuth tokens (encrypted)
    accessToken: text("access_token").notNull(),
    refreshToken: text("refresh_token").notNull(),
    tokenExpiresAt: timestamp("token_expires_at"),

    // Status
    connectionStatus:
      connectionStatusEnum("connection_status").default("connected"),
    lastSyncedAt: timestamp("last_synced_at"),

    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    profileIdx: index("ga_profile_idx").on(table.profileId),
    emailIdx: uniqueIndex("ga_email_idx").on(table.googleEmail),
  }),
);
```

**Connection Status:**

- `connected` - Active and working
- `disconnected` - User disconnected
- `expired` - Tokens expired, needs re-auth

---

### locations

Google Business Profile locations.

```typescript
export const locations = pgTable(
  "locations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    accountId: uuid("account_id").references(() => googleAccounts.id),

    // Google identifiers
    googleLocationId: text("google_location_id").notNull(),
    googleAccountName: text("google_account_name"),

    // Business info
    name: text("name").notNull(),
    address: text("address"),
    phone: text("phone"),
    website: text("website"),
    primaryCategory: text("primary_category"),

    // Computed stats (cached)
    averageRating: real("average_rating"),
    totalReviews: integer("total_reviews"),

    // Settings (JSONB)
    settings: jsonb("settings").$type<LocationSettings>(),

    // Sync tracking
    lastSyncedAt: timestamp("last_synced_at"),
    syncStatus: syncStatusEnum("sync_status"),

    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    accountIdx: index("loc_account_idx").on(table.accountId),
    googleIdIdx: uniqueIndex("loc_google_id_idx").on(table.googleLocationId),
  }),
);
```

**LocationSettings JSON Structure:**

```typescript
interface LocationSettings {
  autoReply: {
    enabled: boolean;
    rules: {
      fiveStar: { action: "auto" | "manual"; tone?: string; delay?: string };
      fourStar: { action: "auto" | "manual"; tone?: string; delay?: string };
      threeStar: { action: "auto" | "manual"; notify?: boolean };
      negative: { action: "auto" | "manual"; notifyEmail: boolean };
    };
  };
  notifications: {
    email: boolean;
    newReview: boolean;
    negativeReview: boolean;
    weeklyDigest: boolean;
  };
}
```

---

### reviews

Customer reviews from Google.

```typescript
export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id)
      .notNull(),

    // Google identifiers
    googleReviewId: text("google_review_id").notNull(),

    // Review content
    reviewerName: text("reviewer_name").notNull(),
    reviewerPhotoUrl: text("reviewer_photo_url"),
    rating: integer("rating").notNull(), // 1-5
    comment: text("comment"),

    // Our response
    reply: text("reply"),
    repliedAt: timestamp("replied_at"),

    // AI analysis
    sentiment: text("sentiment"), // positive, neutral, negative
    topics: jsonb("topics").$type<string[]>(),

    // Full-text search
    searchVector: tsvector("search_vector"),

    // Timestamps
    reviewedAt: timestamp("reviewed_at").notNull(), // When customer wrote it
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    locationIdx: index("rev_location_idx").on(table.locationId),
    googleIdIdx: uniqueIndex("rev_google_id_idx").on(table.googleReviewId),
    locationCreatedIdx: index("rev_loc_created_idx").on(
      table.locationId,
      table.createdAt,
    ),
    ratingIdx: index("rev_rating_idx").on(table.rating),
    ftsIdx: index("rev_fts_idx").using("gin", table.searchVector),
  }),
);
```

---

### review_drafts

AI-generated reply drafts.

```typescript
export const reviewDrafts = pgTable(
  "review_drafts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reviewId: uuid("review_id")
      .references(() => reviews.id)
      .notNull(),
    locationId: uuid("location_id")
      .references(() => locations.id)
      .notNull(),

    // Draft content
    draftReply: text("draft_reply").notNull(),
    confidence: real("confidence").notNull(), // 0.0 - 1.0

    // Status
    status: text("status").default("pending"), // pending, approved, rejected, edited

    // Approval tracking
    approvedAt: timestamp("approved_at"),
    approvedBy: uuid("approved_by"),

    // If edited, track original
    originalDraft: text("original_draft"),
    editedAt: timestamp("edited_at"),

    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    reviewIdx: index("draft_review_idx").on(table.reviewId),
    locationStatusIdx: index("draft_loc_status_idx").on(
      table.locationId,
      table.status,
    ),
  }),
);
```

**Status Values:**

- `pending` - Awaiting approval
- `approved` - Approved, ready to post
- `rejected` - User rejected
- `edited` - User edited before approving

---

### suggested_posts

AI-generated social posts.

```typescript
export const suggestedPosts = pgTable(
  "suggested_posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id)
      .notNull(),

    // Content
    title: text("title"),
    content: text("content").notNull(),
    imageUrl: text("image_url"),
    imagePrompt: text("image_prompt"),

    // Type & timing
    topicType: postTopicTypeEnum("topic_type").default("STANDARD"),
    scheduledFor: timestamp("scheduled_for"),

    // Status
    status: text("status").default("pending"), // pending, approved, rejected, published
    postState: postStateEnum("post_state"), // PROCESSING, LIVE, SCHEDULED, etc.

    // Google reference (if published)
    googlePostId: text("google_post_id"),
    publishedAt: timestamp("published_at"),

    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    locationIdx: index("post_location_idx").on(table.locationId),
    statusIdx: index("post_status_idx").on(table.status),
  }),
);
```

**Topic Types:**

- `STANDARD` - Regular update
- `EVENT` - Event announcement
- `OFFER` - Promotion/discount
- `ALERT` - Urgent notice

---

### business_dna

Business personality profile.

```typescript
export const businessDna = pgTable(
  "business_dna",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id")
      .references(() => locations.id)
      .notNull(),

    // Voice settings
    voiceTone: voiceToneEnum("voice_tone").default("friendly"),
    languageStyle: languageStyleEnum("language_style").default("modern"),

    // Phrases
    keyPhrases: jsonb("key_phrases").$type<string[]>(),
    avoidPhrases: jsonb("avoid_phrases").$type<string[]>(),

    // Custom instructions
    customInstructions: text("custom_instructions"),
    signatureStyle: text("signature_style"),

    // Versioning
    version: integer("version").default(1),

    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    locationIdx: uniqueIndex("dna_location_idx").on(table.locationId),
  }),
);
```

**Voice Tones:**

- `formal` - Professional and formal
- `casual` - Relaxed and casual
- `friendly` - Warm and welcoming
- `witty` - Clever and humorous
- `empathetic` - Understanding and compassionate

**Language Styles:**

- `modern` - Contemporary language
- `traditional` - Classic phrasing
- `direct` - Straight to the point

---

## Supporting Tables

### subscriptions

Stripe subscription data.

```typescript
export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").defaultRandom().primaryKey(),
  profileId: uuid("profile_id")
    .references(() => profiles.id)
    .notNull(),

  // Stripe references
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  stripePriceId: text("stripe_price_id"),

  // Plan details
  planId: text("plan_id").notNull(), // free, starter, pro, agency
  status: text("status").notNull(), // active, canceled, past_due, etc.

  // Billing period
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
```

---

### briefing_history

Daily briefing cache.

```typescript
export const briefingHistory = pgTable("briefing_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  locationId: uuid("location_id")
    .references(() => locations.id)
    .notNull(),

  // Content
  content: text("content").notNull(),
  stats: jsonb("stats"),

  // Cooldown tracking
  generatedAt: timestamp("generated_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at").notNull(), // +8 hours

  createdAt: timestamp("created_at").defaultNow().notNull(),
});
```

---

### notification_preferences

User notification settings.

```typescript
export const notificationPreferences = pgTable("notification_preferences", {
  id: uuid("id").defaultRandom().primaryKey(),
  profileId: uuid("profile_id")
    .references(() => profiles.id)
    .notNull(),

  // Email notifications
  emailEnabled: boolean("email_enabled").default(true),
  newReviewEmail: boolean("new_review_email").default(true),
  negativeReviewEmail: boolean("negative_review_email").default(true),
  weeklyDigestEmail: boolean("weekly_digest_email").default(true),

  // Digest settings
  digestTime: text("digest_time").default("08:00"),
  digestTimezone: text("digest_timezone").default("UTC"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
```

---

## Enums

```typescript
// Subscription tiers
export const subscriptionTierEnum = pgEnum("subscription_tier", [
  "free",
  "starter",
  "pro",
  "agency",
]);

// Google account connection status
export const connectionStatusEnum = pgEnum("connection_status", [
  "connected",
  "disconnected",
  "expired",
]);

// Business DNA voice tone
export const voiceToneEnum = pgEnum("voice_tone", [
  "formal",
  "casual",
  "friendly",
  "witty",
  "empathetic",
]);

// Business DNA language style
export const languageStyleEnum = pgEnum("language_style", [
  "modern",
  "traditional",
  "direct",
]);

// Post topic types
export const postTopicTypeEnum = pgEnum("post_topic_type", [
  "STANDARD",
  "EVENT",
  "OFFER",
  "ALERT",
]);

// Post state (from Google)
export const postStateEnum = pgEnum("post_state", [
  "PROCESSING",
  "LIVE",
  "SCHEDULED",
  "EXPIRED",
  "REJECTED",
]);

// Sync status
export const syncStatusEnum = pgEnum("sync_status", [
  "success",
  "failed",
  "partial",
  "in_progress",
]);
```

---

## Common Queries

### Get user's locations with stats

```typescript
const locations = await db.query.locations.findMany({
  where: eq(locations.accountId, accountId),
  with: {
    reviews: {
      columns: { rating: true },
    },
  },
});
```

### Get pending drafts for location

```typescript
const drafts = await db.query.reviewDrafts.findMany({
  where: and(
    eq(reviewDrafts.locationId, locationId),
    eq(reviewDrafts.status, "pending"),
  ),
  with: {
    review: true,
  },
  orderBy: [desc(reviewDrafts.createdAt)],
});
```

### Verify ownership chain

```typescript
const location = await db.query.locations.findFirst({
  where: eq(locations.id, locationId),
  with: {
    googleAccount: {
      columns: { profileId: true },
    },
  },
});

const isOwner = location?.googleAccount?.profileId === userId;
```

---

## Migrations

```bash
# Generate migration from schema changes
pnpm drizzle-kit generate

# Apply migrations to database
pnpm drizzle-kit push

# Open visual database browser
pnpm drizzle-kit studio
```

Migration files are in `/drizzle/` directory.

---

_See [ARCHITECTURE.md](./ARCHITECTURE.md) for data flow patterns._
