/**
 * NNH AI Studio - Review Pattern Detector
 *
 * Detects recurring complaints, praises, and patterns across reviews
 * to help businesses identify systemic issues and strengths.
 */

import { db } from "@/lib/db";
import { reviewPatterns, type NewReviewPattern } from "@/lib/db/schema";
import { eq, and, desc, gte } from "drizzle-orm";
import { logWarn } from "@/lib/logger";
import { generateEmbedding, cosineSimilarity } from "../embeddings";
import type { IssueCategory, SentimentAnalysis } from "./index";

// =============================================================================
// TYPES
// =============================================================================

export interface PatternMatch {
  patternId: string;
  topic: string;
  patternType: "complaint" | "praise" | "question" | "suggestion";
  similarity: number;
  occurrenceCount: number;
}

export interface DetectedPattern {
  topic: string;
  patternType: "complaint" | "praise" | "question" | "suggestion";
  severity?: "critical" | "major" | "minor";
  reviewIds: string[];
  sampleQuotes: string[];
  firstSeen: Date;
  lastSeen: Date;
}

// =============================================================================
// PATTERN TOPICS
// =============================================================================

export const PATTERN_TOPICS = {
  // Complaint Topics
  complaints: [
    "long_waiting_time",
    "slow_service",
    "rude_staff",
    "cold_food",
    "wrong_order",
    "overpriced",
    "dirty_tables",
    "dirty_bathroom",
    "parking_issues",
    "noise_level",
    "small_portions",
    "stale_food",
    "poor_quality",
    "billing_issues",
    "reservation_problems",
  ],
  // Praise Topics
  praises: [
    "friendly_staff",
    "fast_service",
    "great_food",
    "good_value",
    "clean_environment",
    "nice_ambiance",
    "generous_portions",
    "fresh_ingredients",
    "quick_delivery",
    "helpful_management",
  ],
  // Question Topics
  questions: [
    "hours_inquiry",
    "menu_options",
    "dietary_options",
    "reservation_policy",
    "parking_availability",
    "delivery_options",
    "group_accommodations",
  ],
} as const;

// =============================================================================
// PATTERN DETECTION
// =============================================================================

/**
 * Find matching patterns for a review based on semantic similarity
 */
export async function findMatchingPatterns(
  locationId: string,
  reviewText: string,
  threshold: number = 0.7,
): Promise<PatternMatch[]> {
  if (!reviewText || reviewText.length < 10) return [];

  // Generate embedding for review
  const reviewEmbedding = await generateEmbedding(reviewText);

  // Get all patterns for location with embeddings
  const patterns = await db
    .select()
    .from(reviewPatterns)
    .where(eq(reviewPatterns.locationId, locationId));

  // Calculate similarities
  const matches: PatternMatch[] = [];
  for (const pattern of patterns) {
    if (!pattern.embedding) continue;

    const patternEmbedding = pattern.embedding as number[];

    // Validate dimensions match before calculating similarity
    if (
      patternEmbedding.length === 0 ||
      reviewEmbedding.length !== patternEmbedding.length
    ) {
      logWarn(
        `[PatternDetector] Dimension mismatch for pattern ${pattern.id}: review=${reviewEmbedding.length}, pattern=${patternEmbedding.length}`,
      );
      continue;
    }

    const similarity = cosineSimilarity(reviewEmbedding, patternEmbedding);
    if (similarity >= threshold) {
      matches.push({
        patternId: pattern.id,
        topic: pattern.topic,
        patternType: pattern.patternType as PatternMatch["patternType"],
        similarity,
        occurrenceCount: pattern.occurrenceCount,
      });
    }
  }

  return matches.sort((a, b) => b.similarity - a.similarity);
}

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
  // Check if pattern already exists
  const [existingPattern] = await db
    .select()
    .from(reviewPatterns)
    .where(
      and(
        eq(reviewPatterns.locationId, locationId),
        eq(reviewPatterns.topic, topic),
        eq(reviewPatterns.patternType, patternType),
      ),
    )
    .limit(1);

  if (existingPattern !== undefined && existingPattern !== null) {
    // Update existing pattern
    const existingReviewIds = Array.isArray(existingPattern.reviewIds)
      ? (existingPattern.reviewIds as string[])
      : [];
    const existingQuotes = Array.isArray(existingPattern.sampleQuotes)
      ? (existingPattern.sampleQuotes as string[])
      : [];

    // Avoid duplicates
    if (!existingReviewIds.includes(reviewId)) {
      const updatedReviewIds = [...existingReviewIds, reviewId];
      const quoteValid = quote !== undefined && quote !== null && quote !== "";
      const updatedQuotes =
        quoteValid && existingQuotes.length < 5
          ? [...existingQuotes, quote]
          : existingQuotes;

      await db
        .update(reviewPatterns)
        .set({
          occurrenceCount: existingPattern.occurrenceCount + 1,
          reviewIds: updatedReviewIds,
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
    const embedding = await generateEmbedding(`${patternType}: ${topic}`);

    const newPattern: NewReviewPattern = {
      locationId,
      patternType,
      topic,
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
 * Get trending patterns (patterns with increased frequency recently)
 */
export async function getTrendingPatterns(
  locationId: string,
  daysSince: number = 7,
): Promise<
  Array<{
    id: string;
    topic: string;
    patternType: string;
    recentCount: number;
    totalCount: number;
  }>
> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysSince);

  const patterns = await db
    .select()
    .from(reviewPatterns)
    .where(
      and(
        eq(reviewPatterns.locationId, locationId),
        gte(reviewPatterns.lastSeenAt, cutoffDate),
      ),
    )
    .orderBy(desc(reviewPatterns.lastSeenAt));

  return patterns.map((p) => {
    const reviewIds = Array.isArray(p.reviewIds)
      ? (p.reviewIds as string[])
      : [];
    // Estimate recent count (would need timestamps per review for accuracy)
    const recentCount = Math.ceil(reviewIds.length * 0.3); // Rough estimate

    return {
      id: p.id,
      topic: p.topic,
      patternType: p.patternType,
      recentCount,
      totalCount: p.occurrenceCount,
    };
  });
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
    .select()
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
