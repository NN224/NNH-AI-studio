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
import { eq, desc } from "drizzle-orm";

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
 * Format topic name for display (e.g., "slow_service" -> "Slow Service")
 */
function formatTopicName(topic: string): string {
  return topic
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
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
