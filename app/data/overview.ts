// app/data/overview.ts
// Data Access Layer for Overview (Daily Brief)
// Provides cached read-only access to overview dashboard data

import { db } from "@/lib/db";
import {
  reviewDrafts,
  suggestedPosts,
  businessMemory,
  locations,
  googleAccounts,
  reviews,
} from "@/lib/db/schema";
import { eq, and, desc, sql, gte, count, avg, inArray } from "drizzle-orm";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";
import { AI_LEARNING_CONFIG } from "@/lib/constants";
import { isValidUUID } from "@/lib/utils/validation";
import {
  getPerformanceComparison,
  getDateRange,
} from "@/lib/google/performance-service";
import type { PeriodComparison } from "@/lib/google/types/performance";

// ============================================================================
// Constants
// ============================================================================

// Re-export for backwards compatibility
export const PREFERENCES_FOR_MASTERY = AI_LEARNING_CONFIG.EDITS_FOR_MASTERY;

/**
 * Maximum pending review drafts to fetch for the daily brief
 * Limits UI clutter while showing most recent items
 */
export const MAX_PENDING_DRAFTS = 20;

/**
 * Maximum pending suggested posts to fetch for the daily brief
 * Keeps the posts section manageable
 */
export const MAX_PENDING_POSTS = 10;

/**
 * Number of hours to look back for quick stats
 * Used for "new reviews in last 24h" calculations
 */
export const STATS_LOOKBACK_HOURS = 24;

/**
 * Maximum number of learned preferences to display in the UI
 * Shows the most recent preferences for readability
 */
export const MAX_DISPLAYED_PREFERENCES = 10;

/**
 * Maximum number of memories to fetch from DB for AI learning stats
 * Limits query size for performance while still providing accurate stats
 */
const MAX_MEMORIES_QUERY = 200;

// ============================================================================
// Types
// ============================================================================

/**
 * Valid statuses for review drafts
 */
export type DraftStatus = "pending" | "approved" | "rejected" | "edited";

/**
 * Valid statuses for suggested posts
 */
export type PostStatus = "pending" | "approved" | "rejected";

/**
 * Review Draft with Review Details
 */
export type ReviewDraftData = {
  id: string;
  reviewId: string;
  locationId: string;
  draftReply: string;
  confidence: string | null;
  status: DraftStatus;
  createdAt: Date;
  // Related review info
  review: {
    reviewerName: string;
    starRating: number | null;
    comment: string | null;
    reviewDate: Date | null;
  } | null;
};

/**
 * Suggested Post Data
 */
export type SuggestedPostData = {
  id: string;
  locationId: string;
  content: string;
  imageUrl: string | null;
  imagePrompt: string | null;
  status: PostStatus;
  scheduledFor: string | null;
  topicType: string | null;
  createdAt: Date;
};

/** Minimal draft shape for DailyBriefCard (memoized from parent) */
export type BriefDraftDisplay = Pick<
  ReviewDraftData,
  "id" | "reviewId" | "draftReply" | "status" | "createdAt"
> & { confidence: string };

/** Minimal post shape for DailyBriefCard (memoized from parent) */
export type BriefPostDisplay = Pick<
  SuggestedPostData,
  "id" | "content" | "status" | "scheduledFor" | "topicType" | "createdAt"
>;

/**
 * Quick Stats for last 24 hours
 */
export type QuickStats = {
  newReviews24h: number;
  pendingReplies: number;
  averageRating24h: number | null;
  urgentReviews: number; // 1-2 stars
};

/**
 * Daily Brief Data (all data needed for overview page)
 */
export type DailyBriefData = {
  reviewDrafts: ReviewDraftData[];
  suggestedPosts: SuggestedPostData[];
  quickStats: QuickStats;
};

/**
 * Performance data for overview dashboard
 * Compares this week vs last week using Google Business Profile API
 */
export type OverviewPerformanceData = {
  comparison: PeriodComparison;
} | null;

/**
 * User Preference with Learning Context
 */
export type UserPreferenceData = {
  id: string;
  preferenceKey: string;
  preferenceValue: string;
  confidence: string | null;
  learnedFromEdits: number;
  context: unknown;
  updatedAt: Date;
};

/**
 * AI Learning Stats (aggregated)
 */
export type AiLearningStats = {
  accuracyScore: number; // Overall accuracy percentage (0-100)
  totalEdits: number; // Total edits learned from
  totalPreferences: number; // Total preferences stored
  learnedPreferences: Array<{
    category: string;
    observation: string;
    confidence: number; // 0-1
  }>;
  learningProgress: number; // Progress percentage (0-100)
};

// ============================================================================
// Data Access Layer Functions
// ============================================================================

/**
 * Get Daily Brief Data for a specific location
 *
 * Fetches:
 * - Pending review drafts (AI-generated replies waiting for approval)
 * - Pending suggested posts (AI-generated content ideas)
 * - Quick stats from last 24 hours (new reviews, ratings, etc.)
 *
 * Verifies ownership through locations → google_accounts chain.
 * NOTE: No React cache() - each request re-validates auth to prevent cross-tenant leakage.
 *
 * @param locationId - The location UUID to fetch data for
 * @returns {Promise<DailyBriefData | null>} Brief data or null if unauthorized
 *
 * @example
 * ```tsx
 * // In a Server Component
 * const brief = await getDailyBriefData("location-uuid");
 * if (!brief) {
 *   notFound();
 * }
 * ```
 */
export async function getDailyBriefData(
  locationId: string,
): Promise<DailyBriefData | null> {
  // 0. Validate UUID format to prevent malformed queries
  if (!isValidUUID(locationId)) {
    logger.warn({
      action: "getDailyBriefData",
      error: "Invalid UUID format",
      locationId,
    });
    return null;
  }

  // 1. Verify authentication
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    logger.warn({
      action: "getDailyBriefData",
      error: authError.message,
      locationId,
    });
    return null;
  }

  if (!user) {
    logger.debug({
      action: "getDailyBriefData",
      error: "No authenticated user",
      locationId,
    });
    return null;
  }

  const userId = user.id;

  // 2. Verify ownership (user owns this location through google_accounts)
  const ownershipCheck = await db
    .select({ id: locations.id })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(eq(locations.id, locationId), eq(googleAccounts.profileId, userId)),
    )
    .limit(1);

  if (ownershipCheck.length === 0) {
    logger.warn({
      action: "getDailyBriefData",
      error: "Unauthorized access attempt",
      userId,
      locationId,
    });
    return null;
  }

  // 3. Calculate lookback timestamp (immutable)
  const lookbackDate = new Date(
    Date.now() - STATS_LOOKBACK_HOURS * 60 * 60 * 1000,
  );

  // 4. Fetch data in parallel for performance
  const [draftsData, postsData, stats24hData, pendingRepliesData] =
    await Promise.all([
      // Fetch pending review drafts with review details
      db
        .select({
          id: reviewDrafts.id,
          reviewId: reviewDrafts.reviewId,
          locationId: reviewDrafts.locationId,
          draftReply: reviewDrafts.draftReply,
          confidence: reviewDrafts.confidence,
          status: reviewDrafts.status,
          createdAt: reviewDrafts.createdAt,
          // Join review details
          reviewerName: reviews.reviewerName,
          starRating: reviews.starRating,
          comment: reviews.comment,
          reviewDate: reviews.reviewDate,
        })
        .from(reviewDrafts)
        .leftJoin(reviews, eq(reviewDrafts.reviewId, reviews.id))
        .where(
          and(
            eq(reviewDrafts.locationId, locationId),
            eq(reviewDrafts.status, "pending"),
          ),
        )
        .orderBy(desc(reviewDrafts.createdAt))
        .limit(MAX_PENDING_DRAFTS),

      // Fetch pending suggested posts
      db
        .select({
          id: suggestedPosts.id,
          locationId: suggestedPosts.locationId,
          content: suggestedPosts.content,
          imageUrl: suggestedPosts.imageUrl,
          imagePrompt: suggestedPosts.imagePrompt,
          status: suggestedPosts.status,
          scheduledFor: suggestedPosts.scheduledFor,
          topicType: suggestedPosts.topicType,
          createdAt: suggestedPosts.createdAt,
        })
        .from(suggestedPosts)
        .where(
          and(
            eq(suggestedPosts.locationId, locationId),
            eq(suggestedPosts.status, "pending"),
          ),
        )
        .orderBy(desc(suggestedPosts.createdAt))
        .limit(MAX_PENDING_POSTS),

      // Fetch quick stats for last 24 hours (newReviews, averageRating, urgentReviews)
      db
        .select({
          totalReviews: count(),
          averageRating: avg(reviews.starRating),
          // Conditional count still needs raw SQL
          urgentReviews: sql<number>`COUNT(CASE WHEN ${reviews.starRating} <= 2 THEN 1 END)::int`,
        })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, locationId),
            gte(reviews.createdAt, lookbackDate),
          ),
        ),

      // Fetch pending replies count for ALL TIME (not just 24h)
      // This is needed for accurate onboarding detection
      db
        .select({
          pendingReplies: count(),
        })
        .from(reviews)
        .where(
          and(eq(reviews.locationId, locationId), eq(reviews.isReplied, false)),
        ),
    ]);

  // 5. Transform data
  const reviewDraftsFormatted: ReviewDraftData[] = draftsData.map((draft) => {
    const hasReviewData =
      Boolean(draft.reviewerName) ||
      Boolean(draft.comment) ||
      draft.starRating !== null ||
      draft.reviewDate !== null;

    return {
      id: draft.id,
      reviewId: draft.reviewId,
      locationId: draft.locationId,
      draftReply: draft.draftReply,
      confidence: draft.confidence,
      status: draft.status,
      createdAt: draft.createdAt,
      review: hasReviewData
        ? {
            reviewerName:
              draft.reviewerName !== null && draft.reviewerName !== ""
                ? draft.reviewerName
                : "Anonymous",
            starRating: draft.starRating,
            comment: draft.comment,
            reviewDate: draft.reviewDate,
          }
        : null,
    };
  });

  // Posts data matches SuggestedPostData shape exactly - cast directly
  // (status is filtered to "pending" in query, satisfies PostStatus)
  const suggestedPostsFormatted = postsData as SuggestedPostData[];

  const stats24h = stats24hData[0] ?? {
    totalReviews: 0,
    averageRating: null,
    urgentReviews: 0,
  };

  const pendingRepliesCount = pendingRepliesData[0]?.pendingReplies ?? 0;

  // Parse averageRating (avg() returns string from PostgreSQL)
  const avgRating =
    stats24h.averageRating !== null && stats24h.averageRating !== undefined
      ? Number(stats24h.averageRating)
      : null;

  const quickStats: QuickStats = {
    newReviews24h: Number(stats24h.totalReviews),
    pendingReplies: Number(pendingRepliesCount),
    averageRating24h:
      avgRating !== null && avgRating !== 0
        ? Math.round(avgRating * 100) / 100
        : null,
    urgentReviews: stats24h.urgentReviews,
  };

  return {
    reviewDrafts: reviewDraftsFormatted,
    suggestedPosts: suggestedPostsFormatted,
    quickStats,
  };
}

/**
 * Get AI Learning Statistics for the current user
 *
 * Fetches learned preferences and calculates learning progress.
 * Shows how the AI is adapting to the user's editing patterns.
 * NOTE: No React cache() - each request re-validates auth to prevent cross-tenant leakage.
 *
 * @returns {Promise<AiLearningStats | null>} Learning stats or null if not authenticated
 *
 * @example
 * ```tsx
 * // In a Server Component
 * const stats = await getAiLearningStats();
 * if (stats) {
 *   console.log(`AI learned from ${stats.totalEdits} edits`);
 * }
 * ```
 */
export async function getAiLearningStats(): Promise<AiLearningStats | null> {
  // 1. Verify authentication
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    logger.warn({
      action: "getAiLearningStats",
      error: authError.message,
    });
    return null;
  }

  if (!user) {
    logger.debug({
      action: "getAiLearningStats",
      error: "No authenticated user",
    });
    return null;
  }

  const userId = user.id;

  // 2. Get all locations for this user
  const userLocations = await db
    .select({ id: locations.id })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(eq(googleAccounts.profileId, userId));

  if (userLocations.length === 0) {
    return {
      accuracyScore: 0,
      totalEdits: 0,
      totalPreferences: 0,
      learnedPreferences: [],
      learningProgress: 0,
    };
  }

  const locationIds = userLocations.map((l) => l.id);

  // 3. Fetch learned preferences from business_memory (per location, aggregated)
  // Limit query size for performance - fetch most recent memories
  const memories = await db
    .select({
      key: businessMemory.key,
      value: businessMemory.value,
      confidence: businessMemory.confidence,
      usageCount: businessMemory.usageCount,
      updatedAt: businessMemory.updatedAt,
    })
    .from(businessMemory)
    .where(
      and(
        inArray(businessMemory.locationId, locationIds),
        eq(businessMemory.memoryType, "preference"),
      ),
    )
    .orderBy(desc(businessMemory.updatedAt))
    .limit(MAX_MEMORIES_QUERY);

  // 4. Calculate stats (based on fetched sample, sufficient for display)
  const { totalPreferences, totalEdits, accuracyScore, learningProgress } =
    calculateLearningStats(memories);

  const isObservationValue = (
    value: unknown,
  ): value is { observation?: string; value?: string } => {
    if (value === null || value === undefined || typeof value !== "object")
      return false;
    return "observation" in value || "value" in value;
  };

  // Transform preferences for display (most recent first)
  const learnedPreferences = memories
    .slice(0, MAX_DISPLAYED_PREFERENCES)
    .map((m) => {
      const value = isObservationValue(m.value) ? m.value : null;
      const observation = value?.observation ?? value?.value ?? "";
      return {
        category: m.key.replace("learned_", "").replace("edit_", ""),
        observation,
        confidence: m.confidence ?? 0,
      };
    });

  return {
    accuracyScore,
    totalEdits,
    totalPreferences,
    learnedPreferences,
    learningProgress,
  };
}

/**
 * Calculate AI learning statistics from user preference memories
 *
 * Computes accuracy score (weighted average of confidence), learning progress,
 * and aggregates total edits from usage counts. Used to track how well the AI
 * understands user preferences over time.
 *
 * @param memories - Array of user preference memories from the database
 * @param memories[].confidence - Confidence score (0-1) for this preference, or null if not yet rated
 * @param memories[].usageCount - Number of times this preference was applied in edits, or null if never used
 * @returns Object containing learning statistics
 * @returns totalPreferences - Total number of learned preferences
 * @returns totalEdits - Sum of all usage counts across preferences
 * @returns accuracyScore - Weighted average confidence as percentage (0-100)
 * @returns learningProgress - Progress toward mastery as percentage (0-100), based on PREFERENCES_FOR_MASTERY threshold
 *
 * @example
 * ```ts
 * const memories = [
 *   { confidence: 0.95, usageCount: 10 },
 *   { confidence: 0.80, usageCount: 5 },
 *   { confidence: null, usageCount: 0 },
 * ];
 * const stats = calculateLearningStats(memories);
 * // Returns:
 * // {
 * //   totalPreferences: 3,
 * //   totalEdits: 15,
 * //   accuracyScore: 88,  // (0.95 + 0.80 + 0) / 3 * 100
 * //   learningProgress: 6  // 3 / 50 * 100
 * // }
 * ```
 */
export function calculateLearningStats(
  memories: Array<{
    confidence: number | null;
    usageCount: number | null;
  }>,
): {
  totalPreferences: number;
  totalEdits: number;
  accuracyScore: number;
  learningProgress: number;
} {
  const totalPreferences = memories.length;
  const totalEdits = memories.reduce((sum, m) => sum + (m.usageCount ?? 0), 0);

  // Calculate accuracy score (weighted average of confidence scores)
  const accuracyScore =
    totalPreferences > 0
      ? Math.round(
          (memories.reduce((sum, m) => sum + (m.confidence ?? 0), 0) /
            totalPreferences) *
            100,
        )
      : 0;

  // Learning progress based on total preferences
  const learningProgress = Math.min(
    100,
    Math.round((totalPreferences / PREFERENCES_FOR_MASTERY) * 100),
  );

  return {
    totalPreferences,
    totalEdits,
    accuracyScore,
    learningProgress,
  };
}

// ============================================================================
// Performance Data for Overview Dashboard
// ============================================================================

/**
 * Get performance comparison (this week vs last week) for overview dashboard
 *
 * Fetches real Google Business Profile metrics via getPerformanceComparison.
 * No auth check needed here — caller (page.tsx) already verifies via getLocation.
 *
 * @param locationId - The location UUID
 * @returns Performance comparison data, or null if unavailable
 */
export async function getOverviewPerformance(
  locationId: string,
): Promise<OverviewPerformanceData> {
  if (!isValidUUID(locationId)) {
    return null;
  }

  try {
    const currentRange = getDateRange("7d");
    const previousEnd = new Date(currentRange.start.getTime() - 1);
    const previousStart = new Date(
      previousEnd.getTime() - 7 * 24 * 60 * 60 * 1000,
    );

    const result = await getPerformanceComparison(
      locationId,
      currentRange.start,
      currentRange.end,
      previousStart,
      previousEnd,
    );

    if (!result.success || !result.data) {
      logger.warn({
        action: "getOverviewPerformance",
        error: result.error ?? "No data",
        locationId,
      });
      return null;
    }

    return { comparison: result.data };
  } catch (error) {
    logger.error({
      action: "getOverviewPerformance",
      error: error instanceof Error ? error.message : "Unknown error",
      locationId,
    });
    return null;
  }
}
