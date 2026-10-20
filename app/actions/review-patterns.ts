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
