/**
 * NNH AI Studio - Smart Review Analysis System
 *
 * Advanced sentiment analysis, issue categorization, and priority scoring
 * for Google Business Profile reviews.
 */

import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import { db } from "@/lib/db";
import { reviews, type Review } from "@/lib/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { logError } from "@/lib/logger";

// =============================================================================
// TYPES
// =============================================================================

export interface SentimentAnalysis {
  score: number; // -1 (very negative) to 1 (very positive)
  label: "positive" | "negative" | "neutral" | "mixed";
  confidence: number; // 0-1
  emotions: string[]; // ['frustrated', 'disappointed', 'angry'] or ['happy', 'grateful', 'satisfied']
  aspects: AspectSentiment[]; // Sentiment per aspect (food, service, etc.)
}

export interface AspectSentiment {
  aspect: string; // 'food_quality', 'service', 'cleanliness', 'value', 'ambiance'
  sentiment: "positive" | "negative" | "neutral";
  mentions: string[]; // Extracted phrases
}

export interface IssueCategory {
  category: string; // Primary issue category
  subcategory?: string; // More specific issue
  severity: "critical" | "major" | "minor";
  quote?: string; // Relevant quote from review
}

export interface ReviewAnalysisResult {
  sentiment: SentimentAnalysis;
  issues: IssueCategory[];
  priority: "urgent" | "high" | "normal" | "low";
  suggestedResponseType:
    | "compensation"
    | "empathetic"
    | "professional"
    | "personal";
  keyInsights: string[];
}

// =============================================================================
// ISSUE CATEGORIES
// =============================================================================

export const ISSUE_CATEGORIES = {
  // Service Issues
  SERVICE: {
    name: "service",
    subcategories: [
      "slow_service",
      "rude_staff",
      "inattentive_staff",
      "wrong_order",
      "reservation_issues",
    ],
  },
  // Product/Quality Issues
  PRODUCT: {
    name: "product",
    subcategories: [
      "food_quality",
      "portion_size",
      "freshness",
      "taste",
      "presentation",
      "temperature",
    ],
  },
  // Facility Issues
  FACILITY: {
    name: "facility",
    subcategories: [
      "cleanliness",
      "noise_level",
      "parking",
      "accessibility",
      "ambiance",
      "temperature",
    ],
  },
  // Pricing Issues
  PRICING: {
    name: "pricing",
    subcategories: [
      "overpriced",
      "hidden_charges",
      "value_for_money",
      "billing_errors",
    ],
  },
  // Wait Time Issues
  WAIT_TIME: {
    name: "wait_time",
    subcategories: ["long_wait", "table_wait", "food_delay", "checkout_delay"],
  },
} as const;

// =============================================================================
// SENTIMENT ANALYSIS
// =============================================================================

const sentimentSchema = z.object({
  score: z.number().min(-1).max(1),
  label: z.enum(["positive", "negative", "neutral", "mixed"]),
  confidence: z.number().min(0).max(1),
  emotions: z.array(z.string()),
  aspects: z.array(
    z.object({
      aspect: z.string(),
      sentiment: z.enum(["positive", "negative", "neutral"]),
      mentions: z.array(z.string()),
    }),
  ),
});

/**
 * Analyze sentiment of a review using AI
 */
export async function analyzeSentiment(
  reviewText: string,
  starRating: number,
): Promise<SentimentAnalysis> {
  // Quick fallback for empty reviews
  if (!reviewText || reviewText.trim().length < 3) {
    return getDefaultSentiment(starRating);
  }

  try {
    const { object } = await generateObject({
      model: google("gemini-2.0-flash"),
      schema: sentimentSchema,
      prompt: `Analyze the sentiment of this customer review.

Review Text: "${reviewText}"
Star Rating: ${starRating}/5

Analyze:
1. Overall sentiment score (-1 to 1)
2. Sentiment label (positive/negative/neutral/mixed)
3. Confidence in analysis (0-1)
4. Emotions expressed (e.g., frustrated, happy, disappointed, grateful)
5. Aspect-level sentiment (service, food, cleanliness, value, ambiance)

Be thorough but concise. Focus on actionable insights.`,
    });

    return object;
  } catch (error) {
    logError("[SentimentAnalysis] Error:", error);
    return getDefaultSentiment(starRating);
  }
}

/**
 * Get default sentiment based on star rating
 */
function getDefaultSentiment(starRating: number): SentimentAnalysis {
  const score = (starRating - 3) / 2; // Maps 1-5 to -1 to 1
  const label =
    starRating >= 4 ? "positive" : starRating <= 2 ? "negative" : "neutral";

  return {
    score,
    label,
    confidence: 0.5,
    emotions: [],
    aspects: [],
  };
}

// =============================================================================
// ISSUE CATEGORIZATION
// =============================================================================

const issueSchema = z.object({
  issues: z.array(
    z.object({
      category: z.string(),
      subcategory: z.string().optional(),
      severity: z.enum(["critical", "major", "minor"]),
      quote: z.string().optional(),
    }),
  ),
  keyInsights: z.array(z.string()),
});

/**
 * Categorize issues mentioned in a review
 */
export async function categorizeIssues(
  reviewText: string,
  starRating: number,
): Promise<{ issues: IssueCategory[]; keyInsights: string[] }> {
  if (!reviewText || reviewText.trim().length < 10 || starRating >= 4) {
    return { issues: [], keyInsights: [] };
  }

  try {
    const { object } = await generateObject({
      model: google("gemini-2.0-flash"),
      schema: issueSchema,
      prompt: `Extract issues and complaints from this negative review.

Review Text: "${reviewText}"
Star Rating: ${starRating}/5

Categories to consider:
- service: slow_service, rude_staff, inattentive_staff, wrong_order, reservation_issues
- product: food_quality, portion_size, freshness, taste, presentation
- facility: cleanliness, noise_level, parking, accessibility, ambiance
- pricing: overpriced, hidden_charges, value_for_money, billing_errors
- wait_time: long_wait, table_wait, food_delay, checkout_delay

For each issue:
1. Identify the category and subcategory
2. Rate severity: critical (needs immediate action), major (important), minor (nice to fix)
3. Extract a relevant quote if present

Also provide 1-3 key insights for the business owner.`,
    });

    return object;
  } catch (error) {
    logError("[IssueCategorizaton] Error:", error);
    return { issues: [], keyInsights: [] };
  }
}

// =============================================================================
// PRIORITY SCORING
// =============================================================================

/**
 * Calculate review priority based on multiple factors
 */
export function calculatePriority(
  starRating: number,
  sentiment: SentimentAnalysis,
  issues: IssueCategory[],
  hasReply: boolean,
): "urgent" | "high" | "normal" | "low" {
  let score = 0;

  // Star rating factor (1-2 stars = high priority)
  if (starRating === 1) score += 40;
  else if (starRating === 2) score += 30;
  else if (starRating === 3) score += 15;
  else if (starRating === 4) score += 5;
  // 5 stars = 0 points

  // Sentiment factor
  if (sentiment.score < -0.5) score += 20;
  else if (sentiment.score < 0) score += 10;

  // Issue severity factor
  const criticalIssues = issues.filter((i) => i.severity === "critical").length;
  const majorIssues = issues.filter((i) => i.severity === "major").length;
  score += criticalIssues * 15;
  score += majorIssues * 8;

  // Emotional intensity
  const negativeEmotions = [
    "angry",
    "furious",
    "disgusted",
    "outraged",
    "livid",
  ];
  const hasIntenseEmotion = sentiment.emotions.some((e) =>
    negativeEmotions.includes(e.toLowerCase()),
  );
  if (hasIntenseEmotion) score += 15;

  // Already replied = lower priority
  if (hasReply) score -= 20;

  // Calculate priority
  if (score >= 60) return "urgent";
  if (score >= 40) return "high";
  if (score >= 20) return "normal";
  return "low";
}

// =============================================================================
// RESPONSE TYPE SUGGESTION
// =============================================================================

/**
 * Suggest the best response type based on analysis
 */
export function suggestResponseType(
  starRating: number,
  sentiment: SentimentAnalysis,
  issues: IssueCategory[],
): "compensation" | "empathetic" | "professional" | "personal" {
  // 1-2 stars with critical issues = compensation offer might be needed
  if (starRating <= 2 && issues.some((i) => i.severity === "critical")) {
    return "compensation";
  }

  // Emotional review = empathetic response
  const emotionalWords = ["disappointed", "frustrated", "upset", "sad", "hurt"];
  if (
    sentiment.emotions.some((e) => emotionalWords.includes(e.toLowerCase()))
  ) {
    return "empathetic";
  }

  // Service-related issues = personal response
  if (issues.some((i) => i.category === "service")) {
    return "personal";
  }

  // Default to professional
  return "professional";
}

// =============================================================================
// FULL ANALYSIS PIPELINE
// =============================================================================

/**
 * Run complete analysis on a review
 */
export async function analyzeReview(review: {
  comment: string | null;
  starRating: number;
  isReplied: boolean;
}): Promise<ReviewAnalysisResult> {
  const text = review.comment ?? "";

  // Run sentiment analysis
  const sentiment = await analyzeSentiment(text, review.starRating);

  // Categorize issues (only for negative reviews)
  const { issues, keyInsights } = await categorizeIssues(
    text,
    review.starRating,
  );

  // Calculate priority
  const priority = calculatePriority(
    review.starRating,
    sentiment,
    issues,
    review.isReplied,
  );

  // Suggest response type
  const suggestedResponseType = suggestResponseType(
    review.starRating,
    sentiment,
    issues,
  );

  return {
    sentiment,
    issues,
    priority,
    suggestedResponseType,
    keyInsights,
  };
}

// =============================================================================
// DATABASE OPERATIONS
// =============================================================================

/**
 * Analyze a review and save results to database
 */
export async function analyzeAndSaveReview(
  reviewId: string,
): Promise<ReviewAnalysisResult | null> {
  // Fetch review
  const [review] = await db
    .select()
    .from(reviews)
    .where(eq(reviews.id, reviewId))
    .limit(1);

  if (review === undefined || review === null) {
    logError(`[AnalyzeReview] Review not found: ${reviewId}`);
    return null;
  }

  // Run analysis
  const analysis = await analyzeReview({
    comment: review.comment,
    starRating: review.starRating,
    isReplied: review.isReplied ?? false,
  });

  // Save to database
  await db
    .update(reviews)
    .set({
      sentimentAnalysis: analysis.sentiment as unknown as Record<
        string,
        unknown
      >,
      issueCategories: analysis.issues.map((i) => i.category),
      priority: analysis.priority,
      analyzedAt: new Date(),
    })
    .where(eq(reviews.id, reviewId));

  return analysis;
}

/**
 * Batch analyze multiple reviews
 */
export async function batchAnalyzeReviews(
  reviewIds: string[],
): Promise<Map<string, ReviewAnalysisResult>> {
  const results = new Map<string, ReviewAnalysisResult>();

  for (const reviewId of reviewIds) {
    try {
      const analysis = await analyzeAndSaveReview(reviewId);
      if (analysis) {
        results.set(reviewId, analysis);
      }
    } catch (error) {
      logError(`[BatchAnalyze] Error analyzing review ${reviewId}:`, error);
    }
  }

  return results;
}

/**
 * Get unanalyzed reviews for a location
 */
export async function getUnanalyzedReviews(
  locationId: string,
  limit: number = 50,
): Promise<Review[]> {
  return db
    .select()
    .from(reviews)
    .where(
      and(
        eq(reviews.locationId, locationId),
        sql`${reviews.analyzedAt} IS NULL`,
      ),
    )
    .limit(limit);
}
