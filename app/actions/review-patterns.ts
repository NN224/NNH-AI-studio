// app/actions/review-patterns.ts
"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import {
  getPatternSummary,
  getTopUnaddressedComplaints,
} from "@/lib/ai/review-analysis/pattern-detector";
import { db } from "@/lib/db";
import { reviewPatterns, reviews } from "@/lib/db/schema";
import { eq, desc, and, gte, sql, count } from "drizzle-orm";

// =============================================================================
// EMOJI MAPPING (internal use only - cannot export objects from "use server")
// =============================================================================

/**
 * Map pattern topics to emojis for visual representation
 */
const TOPIC_EMOJI_MAP: Record<string, string> = {
  // Complaint Topics
  long_waiting_time: "⏰",
  slow_service: "🐌",
  rude_staff: "😤",
  cold_food: "🥶",
  wrong_order: "❌",
  overpriced: "💰",
  high_prices: "💰",
  dirty_tables: "🪑",
  dirty_bathroom: "🚽",
  parking_issues: "🅿️",
  noise_level: "🔊",
  small_portions: "🤏",
  stale_food: "🍞",
  poor_quality: "👎",
  billing_issues: "💳",
  reservation_problems: "📅",
  staff_attitude: "😤",

  // Praise Topics
  friendly_staff: "😊",
  fast_service: "⚡",
  great_food: "🍽️",
  good_value: "💎",
  clean_environment: "✨",
  nice_ambiance: "🎵",
  atmosphere: "✨",
  generous_portions: "🍱",
  fresh_ingredients: "🥬",
  quick_delivery: "🚀",
  helpful_management: "👑",
  vip_experience: "👑",
  music_dj: "🎵",

  // Question Topics
  hours_inquiry: "🕐",
  menu_options: "📋",
  dietary_options: "🥗",
  reservation_policy: "📝",
  parking_availability: "🅿️",
  delivery_options: "📦",
  group_accommodations: "👥",

  // Fallback
  general: "📌",
};

/**
 * Get emoji for a topic, with fallback to general emoji
 */
function getTopicEmoji(topic: string): string {
  // Normalize topic: lowercase, replace spaces with underscores
  const normalizedTopic = topic.toLowerCase().replace(/\s+/g, "_");
  return TOPIC_EMOJI_MAP[normalizedTopic] || TOPIC_EMOJI_MAP.general || "📌";
}

/**
 * Display names for normalized topics
 */
const TOPIC_DISPLAY_NAMES: Record<string, string> = {
  food_quality: "Food Quality",
  service_quality: "Service Quality",
  staff_attitude: "Staff Attitude",
  ambiance: "Ambiance",
  noise_level: "Noise Level",
  cleanliness: "Cleanliness",
  pricing: "Pricing & Value",
  reservation_problems: "Reservations",
  wait_time: "Wait Time",
  parking_issues: "Parking",
  small_portions: "Portion Size",
  billing_issues: "Billing",
};

/**
 * Format topic name for display (e.g., "slow_service" -> "Slow Service")
 */
function formatTopicName(topic: string): string {
  const normalized = topic.toLowerCase().replace(/\s+/g, "_");
  return (
    TOPIC_DISPLAY_NAMES[normalized] ||
    topic
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ")
  );
}

// =============================================================================
// TYPES (internal - cannot export types from "use server" files)
// =============================================================================

interface ReviewTopic {
  emoji: string;
  name: string;
  count: number;
  sentiment: "positive" | "negative" | "neutral";
}

interface ReviewTopicsResult {
  hurtingTopics: ReviewTopic[];
  helpingTopics: ReviewTopic[];
}

// =============================================================================
// SCHEMAS
// =============================================================================

const getReviewTopicsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

// =============================================================================
// ACTIONS
// =============================================================================

/**
 * Get review topics (hurting & helping) for a location
 * Uses pattern analysis data from review_patterns table
 */
export const getReviewTopicsAction = createSafeAction(
  getReviewTopicsSchema,
  async (input, ctx): Promise<ReviewTopicsResult> => {
    // Verify location ownership
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) {
      throw new Error("You don't have access to this location");
    }

    // Get all patterns for this location
    const patterns = await db
      .select({
        id: reviewPatterns.id,
        topic: reviewPatterns.topic,
        patternType: reviewPatterns.patternType,
        occurrenceCount: reviewPatterns.occurrenceCount,
        severity: reviewPatterns.severity,
        isAddressed: reviewPatterns.isAddressed,
      })
      .from(reviewPatterns)
      .where(eq(reviewPatterns.locationId, input.locationId))
      .orderBy(desc(reviewPatterns.occurrenceCount));

    // Separate complaints and praises
    const complaints = patterns.filter((p) => p.patternType === "complaint");
    const praises = patterns.filter((p) => p.patternType === "praise");

    // Map to ReviewTopic format - Top 5 for each
    const hurtingTopics: ReviewTopic[] = complaints.slice(0, 5).map((p) => ({
      emoji: getTopicEmoji(p.topic),
      name: formatTopicName(p.topic),
      count: p.occurrenceCount,
      sentiment: "negative" as const,
    }));

    const helpingTopics: ReviewTopic[] = praises.slice(0, 5).map((p) => ({
      emoji: getTopicEmoji(p.topic),
      name: formatTopicName(p.topic),
      count: p.occurrenceCount,
      sentiment: "positive" as const,
    }));

    return { hurtingTopics, helpingTopics };
  },
);

/**
 * Get pattern summary for dashboard widgets
 */
const getPatternSummarySchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

export const getPatternSummaryAction = createSafeAction(
  getPatternSummarySchema,
  async (input, ctx) => {
    // Verify location ownership
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) {
      throw new Error("You don't have access to this location");
    }

    return getPatternSummary(input.locationId);
  },
);

/**
 * Get top unaddressed complaints for action items
 */
const getUnaddressedComplaintsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  limit: z.number().int().min(1).max(20).default(10),
});

export const getUnaddressedComplaintsAction = createSafeAction(
  getUnaddressedComplaintsSchema,
  async (input, ctx) => {
    // Verify location ownership
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) {
      throw new Error("You don't have access to this location");
    }

    const complaints = await getTopUnaddressedComplaints(
      input.locationId,
      input.limit,
    );

    // Add emoji mapping to results
    return complaints.map((c) => ({
      ...c,
      emoji: getTopicEmoji(c.topic),
      displayName: formatTopicName(c.topic),
    }));
  },
);

// =============================================================================
// GET SENTIMENT FROM STAR RATINGS (Simple fallback without SQL functions)
// =============================================================================

const getSentimentFromRatingsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

/**
 * Get sentiment distribution from star ratings
 * Simple calculation that doesn't require SQL functions:
 * - 4-5 stars = Positive
 * - 3 stars = Neutral
 * - 1-2 stars = Negative
 */
export const getSentimentFromRatingsAction = createSafeAction(
  getSentimentFromRatingsSchema,
  async (input, ctx) => {
    // Verify location ownership
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) {
      throw new Error("You don't have access to this location");
    }

    // Get ALL reviews for this location (no date filter)
    const reviewsData = await db
      .select({
        starRating: reviews.starRating,
      })
      .from(reviews)
      .where(eq(reviews.locationId, input.locationId));

    // Count by sentiment based on star rating
    let positiveCount = 0;
    let neutralCount = 0;
    let negativeCount = 0;

    reviewsData.forEach((r) => {
      const rating = r.starRating ?? 0;
      if (rating >= 4) {
        positiveCount++;
      } else if (rating === 3) {
        neutralCount++;
      } else {
        negativeCount++;
      }
    });

    return {
      totalReviews: reviewsData.length,
      positiveCount,
      neutralCount,
      negativeCount,
    };
  },
);

// =============================================================================
// TOPIC NORMALIZATION MIGRATION
// =============================================================================

/**
 * Topic aliases for normalization (must match pattern-detector.ts)
 */
const TOPIC_ALIASES: Record<string, string> = {
  food: "food_quality",
  great_food: "food_quality",
  taste: "food_quality",
  cold_food: "food_quality",
  stale_food: "food_quality",
  fresh_ingredients: "food_quality",
  food_taste: "food_quality",
  delicious_food: "food_quality",
  poor_food: "food_quality",
  service: "service_quality",
  fast_service: "service_quality",
  slow_service: "service_quality",
  quick_service: "service_quality",
  excellent_service: "service_quality",
  poor_service: "service_quality",
  friendly_staff: "staff_attitude",
  rude_staff: "staff_attitude",
  staff: "staff_attitude",
  helpful_staff: "staff_attitude",
  atmosphere: "ambiance",
  nice_ambiance: "ambiance",
  vibe: "ambiance",
  music_dj: "ambiance",
  music: "ambiance",
  clean_environment: "cleanliness",
  dirty_tables: "cleanliness",
  dirty_bathroom: "cleanliness",
  hygiene: "cleanliness",
  overpriced: "pricing",
  high_prices: "pricing",
  good_value: "pricing",
  expensive: "pricing",
  prices: "pricing",
  value: "pricing",
  long_waiting_time: "wait_time",
  waiting_time: "wait_time",
  long_wait: "wait_time",
};

function normalizeTopicName(topic: string): string {
  const normalized = topic.toLowerCase().replace(/\s+/g, "_");
  return TOPIC_ALIASES[normalized] || normalized;
}

const normalizeExistingPatternsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

/**
 * Normalize existing patterns in the database
 * Merges duplicate topics (e.g., "food" + "food_quality" -> "food_quality")
 */
export const normalizeExistingPatternsAction = createSafeAction(
  normalizeExistingPatternsSchema,
  async (input, ctx) => {
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) {
      throw new Error("You don't have access to this location");
    }

    // Get all patterns for this location
    const patterns = await db
      .select()
      .from(reviewPatterns)
      .where(eq(reviewPatterns.locationId, input.locationId));

    // Group patterns by normalized topic + patternType
    const patternGroups = new Map<string, Array<(typeof patterns)[0]>>();

    for (const pattern of patterns) {
      const normalizedTopic = normalizeTopicName(pattern.topic);
      const key = `${normalizedTopic}:${pattern.patternType}`;

      if (!patternGroups.has(key)) {
        patternGroups.set(key, []);
      }
      patternGroups.get(key)!.push(pattern);
    }

    let mergedCount = 0;
    let updatedCount = 0;

    // Process each group
    for (const [key, group] of patternGroups) {
      const [normalizedTopic] = key.split(":");

      if (group.length === 1) {
        // Single pattern - just update topic name if needed
        const pattern = group[0];
        if (pattern.topic !== normalizedTopic) {
          await db
            .update(reviewPatterns)
            .set({
              topic: normalizedTopic,
              updatedAt: new Date(),
            })
            .where(eq(reviewPatterns.id, pattern.id));
          updatedCount++;
        }
      } else {
        // Multiple patterns need merging
        // Keep the one with highest occurrence count, merge others into it
        const sorted = group.sort(
          (a, b) => b.occurrenceCount - a.occurrenceCount,
        );
        const primary = sorted[0];
        const toMerge = sorted.slice(1);

        // Collect all review IDs and quotes
        const allReviewIds = new Set<string>(
          Array.isArray(primary.reviewIds)
            ? (primary.reviewIds as string[])
            : [],
        );
        const allQuotes = new Set<string>(
          Array.isArray(primary.sampleQuotes)
            ? (primary.sampleQuotes as string[])
            : [],
        );

        for (const pattern of toMerge) {
          const reviewIds = Array.isArray(pattern.reviewIds)
            ? (pattern.reviewIds as string[])
            : [];
          const quotes = Array.isArray(pattern.sampleQuotes)
            ? (pattern.sampleQuotes as string[])
            : [];

          reviewIds.forEach((id) => allReviewIds.add(id));
          quotes.forEach((q) => allQuotes.add(q));
        }

        // Update primary pattern
        await db
          .update(reviewPatterns)
          .set({
            topic: normalizedTopic,
            occurrenceCount: allReviewIds.size,
            reviewIds: Array.from(allReviewIds),
            sampleQuotes: Array.from(allQuotes).slice(0, 5),
            updatedAt: new Date(),
          })
          .where(eq(reviewPatterns.id, primary.id));

        // Delete merged patterns
        for (const pattern of toMerge) {
          await db
            .delete(reviewPatterns)
            .where(eq(reviewPatterns.id, pattern.id));
        }

        mergedCount += toMerge.length;
        updatedCount++;
      }
    }

    return {
      success: true,
      mergedCount,
      updatedCount,
      totalPatterns: patterns.length,
    };
  },
);

// =============================================================================
// RATING DISTRIBUTION (from database, not loaded reviews)
// =============================================================================

const getRatingDistributionSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

/**
 * Get rating distribution by counting all reviews in the database
 * This returns accurate counts for all reviews, not just loaded ones
 */
export const getRatingDistributionAction = createSafeAction(
  getRatingDistributionSchema,
  async (input, ctx) => {
    // Verify location ownership
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) {
      throw new Error("You don't have access to this location");
    }

    const results = await db
      .select({
        starRating: reviews.starRating,
        count: count(),
      })
      .from(reviews)
      .where(eq(reviews.locationId, input.locationId))
      .groupBy(reviews.starRating);

    const distribution: Record<1 | 2 | 3 | 4 | 5, number> = {
      5: 0,
      4: 0,
      3: 0,
      2: 0,
      1: 0,
    };

    results.forEach((r) => {
      const rating = r.starRating ?? 0;
      if (rating >= 1 && rating <= 5) {
        distribution[rating as 1 | 2 | 3 | 4 | 5] = Number(r.count);
      }
    });

    return distribution;
  },
);

// =============================================================================
// RATING TREND (month-over-month comparison from database)
// =============================================================================

const getRatingTrendSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

/**
 * Get rating trend comparing this month vs last month
 * Calculates from all reviews in the database, not just loaded ones
 */
export const getRatingTrendAction = createSafeAction(
  getRatingTrendSchema,
  async (input, ctx) => {
    // Verify location ownership
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) {
      throw new Error("You don't have access to this location");
    }

    const now = new Date();
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    // This month average
    const [thisMonth] = await db
      .select({
        avg: sql<number>`COALESCE(AVG(${reviews.starRating}), 0)`,
        count: count(),
      })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, input.locationId),
          gte(reviews.reviewDate, startOfThisMonth),
        ),
      );

    // Last month average
    const [lastMonth] = await db
      .select({
        avg: sql<number>`COALESCE(AVG(${reviews.starRating}), 0)`,
        count: count(),
      })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, input.locationId),
          gte(reviews.reviewDate, startOfLastMonth),
          sql`${reviews.reviewDate} <= ${endOfLastMonth.toISOString()}`,
        ),
      );

    const thisMonthAvg =
      Number(thisMonth?.count) > 0 ? Number(thisMonth.avg) : null;
    const lastMonthAvg =
      Number(lastMonth?.count) > 0 ? Number(lastMonth.avg) : null;

    const change =
      thisMonthAvg !== null && lastMonthAvg !== null
        ? Number((thisMonthAvg - lastMonthAvg).toFixed(1))
        : 0;

    return { ratingChange: change, thisMonthAvg, lastMonthAvg };
  },
);
