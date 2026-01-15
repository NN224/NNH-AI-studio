// app/data/overview.ts
// Data Access Layer for Overview (Daily Brief)
// Provides cached read-only access to overview dashboard data

import { db } from "@/lib/db";
import {
  reviewDrafts,
  suggestedPosts,
  userPreferences,
  locations,
  googleAccounts,
  reviews,
} from "@/lib/db/schema";
import { eq, and, desc, sql, gte } from "drizzle-orm";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

// UUID validation schema
const uuidSchema = z.string().uuid();

// ============================================================================
// Constants
// ============================================================================

/**
 * Number of preferences needed to reach "expert level" in AI learning
 * Used to calculate learning progress percentage
 */
export const PREFERENCES_FOR_MASTERY = 30;

// ============================================================================
// Types
// ============================================================================

/**
 * Review Draft with Review Details
 */
export type ReviewDraftData = {
  id: string;
  reviewId: string;
  locationId: string;
  draftReply: string;
  confidence: string | null;
  status: string;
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
  status: string;
  scheduledFor: string | null;
  topicType: string | null;
  createdAt: Date;
};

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
 * Uses React cache to prevent duplicate queries.
 * Verifies ownership through locations → google_accounts chain.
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
export const getDailyBriefData = cache(
  async (locationId: string): Promise<DailyBriefData | null> => {
    // 0. Validate UUID format to prevent malformed queries
    const validationResult = uuidSchema.safeParse(locationId);
    if (!validationResult.success) {
      console.error(
        "[getDailyBriefData] Invalid locationId format:",
        locationId,
      );
      return null;
    }

    // 1. Verify authentication
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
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
      return null; // Unauthorized
    }

    // 3. Calculate 24 hours ago timestamp
    const yesterday = new Date();
    yesterday.setHours(yesterday.getHours() - 24);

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
          .limit(20), // Limit to 20 most recent drafts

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
          .limit(10), // Limit to 10 most recent posts

        // Fetch quick stats for last 24 hours (newReviews, averageRating, urgentReviews)
        db
          .select({
            totalReviews: sql<number>`COUNT(*)::int`,
            averageRating: sql<number>`AVG(CAST(${reviews.starRating} AS DECIMAL))`,
            urgentReviews: sql<number>`COUNT(CASE WHEN ${reviews.starRating} <= 2 THEN 1 END)::int`,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.createdAt, yesterday),
            ),
          ),

        // Fetch pending replies count for ALL TIME (not just 24h)
        // This is needed for accurate onboarding detection
        db
          .select({
            pendingReplies: sql<number>`COUNT(*)::int`,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              eq(reviews.isReplied, false),
            ),
          ),
      ]);

    // 5. Transform data
    const reviewDraftsFormatted: ReviewDraftData[] = draftsData.map(
      (draft) => ({
        id: draft.id,
        reviewId: draft.reviewId,
        locationId: draft.locationId,
        draftReply: draft.draftReply,
        confidence: draft.confidence,
        status: draft.status,
        createdAt: draft.createdAt,
        review: draft.reviewerName
          ? {
              reviewerName: draft.reviewerName,
              starRating: draft.starRating,
              comment: draft.comment,
              reviewDate: draft.reviewDate,
            }
          : null,
      }),
    );

    const suggestedPostsFormatted: SuggestedPostData[] = postsData.map(
      (post) => ({
        id: post.id,
        locationId: post.locationId,
        content: post.content,
        imageUrl: post.imageUrl,
        imagePrompt: post.imagePrompt,
        status: post.status,
        scheduledFor: post.scheduledFor,
        topicType: post.topicType,
        createdAt: post.createdAt,
      }),
    );

    const stats24h = stats24hData[0] || {
      totalReviews: 0,
      averageRating: null,
      urgentReviews: 0,
    };

    const pendingRepliesCount = pendingRepliesData[0]?.pendingReplies || 0;

    const quickStats: QuickStats = {
      newReviews24h: stats24h.totalReviews,
      pendingReplies: pendingRepliesCount, // All time, not just 24h
      averageRating24h: stats24h.averageRating
        ? parseFloat(stats24h.averageRating.toFixed(2))
        : null,
      urgentReviews: stats24h.urgentReviews,
    };

    return {
      reviewDrafts: reviewDraftsFormatted,
      suggestedPosts: suggestedPostsFormatted,
      quickStats,
    };
  },
);

/**
 * Get AI Learning Statistics for a user
 *
 * Fetches learned preferences and calculates learning progress.
 * Shows how the AI is adapting to the user's editing patterns.
 *
 * Uses React cache to prevent duplicate queries.
 *
 * @param userId - The user UUID (optional - will use current user if not provided)
 * @returns {Promise<AiLearningStats | null>} Learning stats or null if unauthorized
 *
 * @example
 * ```tsx
 * // In a Server Component
 * const stats = await getAiLearningStats();
 * if (stats) {
 *   console.warn(`AI learned from ${stats.totalEditsLearned} edits`);
 * }
 * ```
 */
export const getAiLearningStats = cache(
  async (userId?: string): Promise<AiLearningStats | null> => {
    // 1. Verify authentication
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return null;
    }

    // Use provided userId or current user
    const targetUserId = userId || user.id;

    // 2. Security: Only allow users to view their own stats
    if (targetUserId !== user.id) {
      return null;
    }

    // 3. Fetch all preferences for this user
    const preferences = await db
      .select({
        preferenceKey: userPreferences.preferenceKey,
        preferenceValue: userPreferences.preferenceValue,
        confidence: userPreferences.confidence,
        learnedFromEdits: userPreferences.learnedFromEdits,
        updatedAt: userPreferences.updatedAt,
      })
      .from(userPreferences)
      .where(eq(userPreferences.userId, targetUserId))
      .orderBy(desc(userPreferences.updatedAt));

    // 4. Calculate stats
    const totalPreferences = preferences.length;
    const totalEdits = preferences.reduce(
      (sum, p) => sum + p.learnedFromEdits,
      0,
    );

    // Calculate accuracy score (weighted average of confidence scores)
    const accuracyScore =
      totalPreferences > 0
        ? Math.round(
            (preferences.reduce(
              (sum, p) => sum + parseFloat(p.confidence || "0"),
              0,
            ) /
              totalPreferences) *
              100,
          )
        : 0;

    // Learning progress based on total preferences
    // Formula: min(100, (totalPreferences / PREFERENCES_FOR_MASTERY) * 100)
    // Assumes "expert level" at 30+ preferences
    const learningProgress = Math.min(
      100,
      Math.round((totalPreferences / PREFERENCES_FOR_MASTERY) * 100),
    );

    // Transform preferences for display
    const learnedPreferences = preferences.slice(0, 10).map((p) => ({
      category: p.preferenceKey,
      observation: p.preferenceValue,
      confidence: parseFloat(p.confidence || "0"),
    }));

    return {
      accuracyScore,
      totalEdits,
      totalPreferences,
      learnedPreferences,
      learningProgress,
    };
  },
);
