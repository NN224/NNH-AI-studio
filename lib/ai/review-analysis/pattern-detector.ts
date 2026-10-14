/**
 * NNH AI Studio - Review Pattern Detector
 *
 * Detects recurring complaints, praises, and patterns across reviews
 * to help businesses identify systemic issues and strengths.
 */

import { db } from "@/lib/db";
import { reviewPatterns, type NewReviewPattern } from "@/lib/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { generateEmbedding } from "../embeddings";
import type { IssueCategory, SentimentAnalysis } from "./index";

// =============================================================================
// PATTERN DETECTION
// =============================================================================

/**
 * Detect pattern type from review content and sentiment
 */
export function detectPatternType(
  starRating: number,
  sentiment: SentimentAnalysis,
  issues: IssueCategory[],
): "complaint" | "praise" | "question" | "suggestion" {
  // Check for questions
  const questionIndicators = [
    "?",
    "do you",
    "can you",
    "is there",
    "what time",
    "how",
  ];
  const hasQuestion = questionIndicators.some((q) =>
    sentiment.aspects.some((a) =>
      a.mentions.some((m) => m.toLowerCase().includes(q)),
    ),
  );
  if (hasQuestion) return "question";

  // Check for suggestions
  const suggestionIndicators = [
    "should",
    "could",
    "would be nice",
    "suggestion",
    "recommend",
  ];
  const hasSuggestion = suggestionIndicators.some((s) =>
    sentiment.aspects.some((a) =>
      a.mentions.some((m) => m.toLowerCase().includes(s)),
    ),
  );
  if (hasSuggestion) return "suggestion";

  // Determine based on rating and sentiment
  if (starRating <= 2 || sentiment.score < -0.3 || issues.length > 0) {
    return "complaint";
  }

  if (starRating >= 4 || sentiment.score > 0.3) {
    return "praise";
  }

  return "complaint"; // Default to complaint for analysis
}

/**
 * Extract topic from issues and sentiment
 */
export function extractTopic(
  issues: IssueCategory[],
  sentiment: SentimentAnalysis,
): string {
  // Use first issue category if available
  if (issues.length > 0) {
    const issue = issues[0];
    const sub = issue.subcategory;
    return sub !== undefined && sub !== null && sub !== ""
      ? sub
      : issue.category;
  }

  // Extract from aspects
  const negativeAspects = sentiment.aspects.filter(
    (a) => a.sentiment === "negative",
  );
  if (negativeAspects.length > 0) {
    return negativeAspects[0].aspect;
  }

  const positiveAspects = sentiment.aspects.filter(
    (a) => a.sentiment === "positive",
  );
  if (positiveAspects.length > 0) {
    return positiveAspects[0].aspect;
  }

  return "general";
}

// =============================================================================
// TOPIC NORMALIZATION
// =============================================================================

/**
 * Map similar topic names to canonical forms
 * This ensures "food", "great_food", "cold_food" all map to "food_quality"
 */
const TOPIC_ALIASES: Record<string, string> = {
  // Food-related
  food: "food_quality",
  great_food: "food_quality",
  taste: "food_quality",
  cold_food: "food_quality",
  stale_food: "food_quality",
  fresh_ingredients: "food_quality",
  food_taste: "food_quality",
  delicious_food: "food_quality",
  poor_food: "food_quality",

  // Service-related
  service: "service_quality",
  fast_service: "service_quality",
  slow_service: "service_quality",
  quick_service: "service_quality",
  excellent_service: "service_quality",
  poor_service: "service_quality",

  // Staff-related
  friendly_staff: "staff_attitude",
  rude_staff: "staff_attitude",
  staff: "staff_attitude",
  helpful_staff: "staff_attitude",

  // Ambiance-related
  atmosphere: "ambiance",
  nice_ambiance: "ambiance",
  vibe: "ambiance",
  music_dj: "ambiance",
  music: "ambiance",

  // Cleanliness-related
  clean_environment: "cleanliness",
  dirty_tables: "cleanliness",
  dirty_bathroom: "cleanliness",
  hygiene: "cleanliness",

  // Pricing-related
  overpriced: "pricing",
  high_prices: "pricing",
  good_value: "pricing",
  expensive: "pricing",
  prices: "pricing",
  value: "pricing",

  // Wait time-related
  long_waiting_time: "wait_time",
  waiting_time: "wait_time",
  long_wait: "wait_time",
};

/**
 * Normalize a topic name to its canonical form
 */
function normalizeTopic(topic: string): string {
  const normalized = topic.toLowerCase().replace(/\s+/g, "_");
  return TOPIC_ALIASES[normalized] || normalized;
}

// =============================================================================
// PATTERN MANAGEMENT
// =============================================================================

/**
 * Create or update a pattern based on review analysis
 */
export async function upsertPattern(
  locationId: string,
  reviewId: string,
  topic: string,
  patternType: "complaint" | "praise" | "question" | "suggestion",
  quote: string | null,
  severity?: "critical" | "major" | "minor",
): Promise<void> {
  // Normalize topic to canonical form
  const normalizedTopic = normalizeTopic(topic);

  // Check if pattern already exists. review_ids grows with every review, so
  // membership is checked in SQL instead of reading the array.
  const [existingPattern] = await db
    .select({
      id: reviewPatterns.id,
      occurrenceCount: reviewPatterns.occurrenceCount,
      sampleQuotes: reviewPatterns.sampleQuotes,
      severity: reviewPatterns.severity,
      hasReview: sql<boolean>`${reviewPatterns.reviewIds} @> jsonb_build_array(${reviewId}::text)`,
    })
    .from(reviewPatterns)
    .where(
      and(
        eq(reviewPatterns.locationId, locationId),
        eq(reviewPatterns.topic, normalizedTopic),
        eq(reviewPatterns.patternType, patternType),
      ),
    )
    .limit(1);

  if (existingPattern !== undefined && existingPattern !== null) {
    // Update existing pattern
    const existingQuotes = Array.isArray(existingPattern.sampleQuotes)
      ? (existingPattern.sampleQuotes as string[])
      : [];

    // Avoid duplicates
    if (!existingPattern.hasReview) {
      const quoteValid = quote !== undefined && quote !== null && quote !== "";
      const updatedQuotes =
        quoteValid && existingQuotes.length < 5
          ? [...existingQuotes, quote]
          : existingQuotes;

      await db
        .update(reviewPatterns)
        .set({
          occurrenceCount: existingPattern.occurrenceCount + 1,
          reviewIds: sql`${reviewPatterns.reviewIds} || jsonb_build_array(${reviewId}::text)`,
          sampleQuotes: updatedQuotes,
          lastSeenAt: new Date(),
          updatedAt: new Date(),
          // Update severity if more critical
          ...(severity !== undefined &&
          severity !== null &&
          (existingPattern.severity === undefined ||
            existingPattern.severity === null ||
            getSeverityWeight(severity) >
              getSeverityWeight(existingPattern.severity as string))
            ? { severity }
            : {}),
        })
        .where(eq(reviewPatterns.id, existingPattern.id));
    }
  } else {
    // Create new pattern
    const embedding = await generateEmbedding(
      `${patternType}: ${normalizedTopic}`,
    );

    const newPattern: NewReviewPattern = {
      locationId,
      patternType,
      topic: normalizedTopic,
      occurrenceCount: 1,
      reviewIds: [reviewId],
      sampleQuotes:
        quote !== undefined && quote !== null && quote !== "" ? [quote] : [],
      severity,
      embedding,
      isAddressed: false,
      firstSeenAt: new Date(),
      lastSeenAt: new Date(),
    };

    await db.insert(reviewPatterns).values(newPattern);
  }
}

function getSeverityWeight(severity: string): number {
  switch (severity) {
    case "critical":
      return 3;
    case "major":
      return 2;
    case "minor":
      return 1;
    default:
      return 0;
  }
}

/**
 * Mark a pattern as addressed
 */
export async function markPatternAddressed(
  patternId: string,
  resolutionNotes?: string,
): Promise<void> {
  await db
    .update(reviewPatterns)
    .set({
      isAddressed: true,
      addressedAt: new Date(),
      resolutionNotes,
      updatedAt: new Date(),
    })
    .where(eq(reviewPatterns.id, patternId));
}

// =============================================================================
// PATTERN QUERIES
// =============================================================================

/**
 * Get top unaddressed complaints for a location
 */
export async function getTopUnaddressedComplaints(
  locationId: string,
  limit: number = 10,
): Promise<
  Array<{
    id: string;
    topic: string;
    occurrenceCount: number;
    severity: string | null;
    sampleQuotes: string[];
  }>
> {
  const patterns = await db
    .select({
      id: reviewPatterns.id,
      topic: reviewPatterns.topic,
      occurrenceCount: reviewPatterns.occurrenceCount,
      severity: reviewPatterns.severity,
      sampleQuotes: reviewPatterns.sampleQuotes,
    })
    .from(reviewPatterns)
    .where(
      and(
        eq(reviewPatterns.locationId, locationId),
        eq(reviewPatterns.patternType, "complaint"),
        eq(reviewPatterns.isAddressed, false),
      ),
    )
    .orderBy(desc(reviewPatterns.occurrenceCount))
    .limit(limit);

  return patterns.map((p) => ({
    ...p,
    sampleQuotes: Array.isArray(p.sampleQuotes)
      ? (p.sampleQuotes as string[])
      : [],
  }));
}

/**
 * Get pattern summary for location dashboard
 */
export async function getPatternSummary(locationId: string): Promise<{
  totalPatterns: number;
  unaddressedComplaints: number;
  topComplaints: string[];
  topPraises: string[];
}> {
  const patterns = await db
    .select({
      patternType: reviewPatterns.patternType,
      topic: reviewPatterns.topic,
      occurrenceCount: reviewPatterns.occurrenceCount,
      isAddressed: reviewPatterns.isAddressed,
    })
    .from(reviewPatterns)
    .where(eq(reviewPatterns.locationId, locationId));

  const complaints = patterns.filter((p) => p.patternType === "complaint");
  const praises = patterns.filter((p) => p.patternType === "praise");
  const unaddressed = complaints.filter((p) => !p.isAddressed);

  return {
    totalPatterns: patterns.length,
    unaddressedComplaints: unaddressed.length,
    topComplaints: complaints
      .sort((a, b) => b.occurrenceCount - a.occurrenceCount)
      .slice(0, 5)
      .map((p) => p.topic),
    topPraises: praises
      .sort((a, b) => b.occurrenceCount - a.occurrenceCount)
      .slice(0, 5)
      .map((p) => p.topic),
  };
}
