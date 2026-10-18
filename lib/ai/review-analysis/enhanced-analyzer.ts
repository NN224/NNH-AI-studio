// lib/ai/review-analysis/enhanced-analyzer.ts
/**
 * Enhanced Review Analyzer
 *
 * AI-powered analysis for:
 * - Language detection (EN, AR, RU)
 * - Sentiment detection (positive, negative, neutral)
 * - Staff name extraction
 * - Review summary generation
 * - Key points extraction
 */

import { generateObject } from "ai";
import { AI_CONFIG } from "@/lib/ai/config";
import { z } from "zod";
import { logError, logger } from "@/lib/logger";
import {
  detectLanguage,
  detectTextSentiment,
  extractStaffNames,
  extractReviewSnippet,
} from "@/lib/utils/template-resolver";
import type {
  SupportedLanguage,
  TargetSentiment,
} from "@/lib/validations/review-templates";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TYPES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface EnhancedReviewAnalysis {
  // Language
  language: SupportedLanguage;
  languageConfidence: number;

  // Sentiment
  sentiment: TargetSentiment;
  sentimentScore: number; // -1 to 1

  // Extracted Info
  staffNames: string[];
  reviewSummary: string;
  keyPoints: string[];

  // Review characteristics
  hasQuestion: boolean;
  hasSuggestion: boolean;
  isEmotional: boolean;
  topics: string[];
}

export interface ReviewInput {
  comment: string | null;
  starRating: number;
  reviewerName?: string;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// AI SCHEMA
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const enhancedAnalysisSchema = z.object({
  sentiment: z.enum(["positive", "negative", "neutral"]),
  sentimentScore: z.number().min(-1).max(1),
  staffNames: z.array(z.string()),
  reviewSummary: z.string(),
  keyPoints: z.array(z.string()),
  hasQuestion: z.boolean(),
  hasSuggestion: z.boolean(),
  isEmotional: z.boolean(),
  topics: z.array(z.string()),
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// QUICK ANALYSIS (Rule-based, no AI)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Quick analysis using rule-based detection
 * Use for simple cases or as fallback
 */
export function analyzeReviewQuick(
  review: ReviewInput,
): EnhancedReviewAnalysis {
  const text = review.comment ?? "";

  // Language detection
  const language = detectLanguage(text);

  // Sentiment detection
  const textSentiment = detectTextSentiment(text, review.starRating);
  const sentiment: TargetSentiment = textSentiment;

  // Calculate sentiment score from rating + text
  let sentimentScore = (review.starRating - 3) / 2; // Maps 1-5 to -1 to 1
  if (textSentiment === "positive")
    sentimentScore = Math.max(sentimentScore, 0.3);
  if (textSentiment === "negative")
    sentimentScore = Math.min(sentimentScore, -0.3);

  // Extract staff names
  const staffNames = extractStaffNames(text);

  // Generate summary
  const reviewSummary = extractReviewSnippet(text, 100);

  // Detect questions and suggestions
  const hasQuestion =
    text.includes("?") ||
    /\b(do you|can you|is there|what|how|when|where|why)\b/i.test(text);
  const hasSuggestion =
    /\b(should|could|would be nice|suggestion|recommend|please add)\b/i.test(
      text,
    );

  // Detect emotional content
  const emotionalWords = [
    "love",
    "hate",
    "amazing",
    "terrible",
    "worst",
    "best",
    "disgusting",
    "incredible",
    "awful",
    "fantastic",
  ];
  const isEmotional = emotionalWords.some((word) =>
    text.toLowerCase().includes(word),
  );

  return {
    language,
    languageConfidence: 0.8, // Rule-based confidence
    sentiment,
    sentimentScore,
    staffNames,
    reviewSummary,
    keyPoints: [],
    hasQuestion,
    hasSuggestion,
    isEmotional,
    topics: [],
  };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// AI ANALYSIS (Full AI-powered analysis)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Full AI-powered review analysis
 * Use for complex reviews or when detailed insights are needed
 */
export async function analyzeReviewWithAI(
  review: ReviewInput,
): Promise<EnhancedReviewAnalysis> {
  const text = review.comment ?? "";

  // Empty or very short reviews - use quick analysis
  if (!text || text.trim().length < 10) {
    return analyzeReviewQuick(review);
  }

  // Detect language first (rule-based is reliable)
  const language = detectLanguage(text);

  try {
    const { object } = await generateObject({
      model: AI_CONFIG.chatModel,
      providerOptions: AI_CONFIG.providerOptions,
      maxOutputTokens: AI_CONFIG.maxOutputTokens.analysis,
      schema: enhancedAnalysisSchema,
      prompt: `Analyze this customer review for a business.

Review Text: "${text}"
Star Rating: ${review.starRating}/5
${
  review.reviewerName !== undefined && review.reviewerName !== ""
    ? `Reviewer: ${review.reviewerName}`
    : ""
}

Extract the following:

1. **Sentiment**: Is the overall tone positive, negative, or neutral?
2. **Sentiment Score**: Rate from -1 (very negative) to 1 (very positive)
3. **Staff Names**: Any employee/staff names mentioned (e.g., "Ahmed", "Sarah")
4. **Review Summary**: A 1-sentence summary of the main point (max 100 chars)
5. **Key Points**: 1-3 bullet points of the main feedback
6. **Has Question**: Does the review ask any questions?
7. **Has Suggestion**: Does the review make any suggestions for improvement?
8. **Is Emotional**: Is the review highly emotional (very positive or very negative language)?
9. **Topics**: What topics are discussed? (e.g., "food", "service", "cleanliness", "price")

Be concise and accurate. Extract only what's explicitly mentioned.`,
    });

    return {
      language,
      languageConfidence: 0.95, // AI-backed
      sentiment: object.sentiment as TargetSentiment,
      sentimentScore: object.sentimentScore,
      staffNames: object.staffNames,
      reviewSummary: object.reviewSummary,
      keyPoints: object.keyPoints,
      hasQuestion: object.hasQuestion,
      hasSuggestion: object.hasSuggestion,
      isEmotional: object.isEmotional,
      topics: object.topics,
    };
  } catch (error) {
    logError(
      "[EnhancedAnalyzer] AI analysis failed, using quick analysis:",
      error,
    );
    return analyzeReviewQuick(review);
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SMART ANALYSIS (Hybrid approach)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Smart analysis that decides whether to use AI or rules
 *
 * Uses AI only when:
 * - Review has substantial text (>50 chars)
 * - Rating is mid-range (3 stars) - ambiguous sentiment
 * - Text contains complex patterns
 *
 * Otherwise uses fast rule-based analysis
 */
export async function analyzeReviewSmart(
  review: ReviewInput,
  options: { forceAI?: boolean; skipAI?: boolean } = {},
): Promise<EnhancedReviewAnalysis> {
  const text = review.comment ?? "";

  // Force modes
  if (options.skipAI === true) {
    return analyzeReviewQuick(review);
  }
  if (options.forceAI === true && text.length >= 10) {
    return analyzeReviewWithAI(review);
  }

  // Decision logic for smart routing
  const textLength = text.trim().length;
  const isAmbiguousRating = review.starRating === 3;
  const hasComplexContent =
    text.includes("but") ||
    text.includes("however") ||
    (text.includes("?") && text.length > 30);

  // Use AI for complex cases
  if (textLength > 50 && (isAmbiguousRating || hasComplexContent)) {
    logger.info({
      action: "review-analysis",
      message: "Using AI analysis for complex review",
      textLength,
      rating: review.starRating,
    });
    return analyzeReviewWithAI(review);
  }

  // Use quick analysis for simple cases
  return analyzeReviewQuick(review);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// UTILITY: Convert Analysis to Template Variables
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

import type { TemplateVariables } from "@/lib/utils/template-resolver";

/**
 * Convert review analysis to template variables
 * for use with the template resolver
 */
export function analysisToTemplateVariables(
  analysis: EnhancedReviewAnalysis,
  reviewInput: ReviewInput,
  businessName?: string,
): TemplateVariables {
  return {
    reviewerName: reviewInput.reviewerName,
    firstName: reviewInput.reviewerName?.split(" ")[0],
    businessName,
    rating: reviewInput.starRating,
    stars: "⭐".repeat(reviewInput.starRating),
    reviewSnippet: extractReviewSnippet(reviewInput.comment ?? "", 50),
    staffName:
      analysis.staffNames.length > 0 ? analysis.staffNames[0] : undefined,
    reviewSummary: analysis.reviewSummary,
  };
}
