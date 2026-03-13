// lib/ai/review-analysis/template-router.ts
/**
 * Smart Template Router
 *
 * Routes reviews to the best matching template based on:
 * - Star rating (1-5)
 * - Sentiment (positive, negative, neutral)
 * - Language preference
 *
 * Matching Priority:
 * 1. Exact rating + sentiment match
 * 2. Rating range + sentiment match
 * 3. Rating range + "all" sentiment
 * 4. Global default template
 */

import { db } from "@/lib/db";
import {
  reviewTemplates,
  type ReviewTemplate,
  type TemplateContent,
} from "@/lib/db/schema";
import { eq, and, lte, gte, or, desc } from "drizzle-orm";
import { logger } from "@/lib/logger";
import {
  resolveTemplate,
  type TemplateVariables,
  type ResolveResult,
} from "@/lib/utils/template-resolver";
import type {
  SupportedLanguage,
  TargetSentiment,
} from "@/lib/validations/review-templates";
import type { EnhancedReviewAnalysis } from "./enhanced-analyzer";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TYPES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface TemplateRouteInput {
  // Required
  profileId: string;
  starRating: number;

  // Optional context
  locationId?: string;
  sentiment?: TargetSentiment;
  language?: SupportedLanguage;

  // Variables for resolution
  variables?: TemplateVariables;
}

export interface TemplateRouteResult {
  success: boolean;
  template: ReviewTemplate | null;
  resolvedContent: string | null;
  matchType:
    | "exact_sentiment"
    | "rating_sentiment"
    | "rating_all"
    | "default"
    | "none";
  languageUsed: SupportedLanguage | null;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TEMPLATE QUERY
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Find templates matching criteria
 *
 * Queries for templates that:
 * - Belong to the user (profileId)
 * - Optionally scoped to location
 * - Match the rating range
 * - Match sentiment OR have "all" sentiment
 */
async function findMatchingTemplates(
  profileId: string,
  starRating: number,
  sentiment: TargetSentiment | undefined,
  locationId?: string,
): Promise<ReviewTemplate[]> {
  // Build conditions
  const conditions = [
    eq(reviewTemplates.profileId, profileId),
    eq(reviewTemplates.isActive, true),
    lte(reviewTemplates.minRating, starRating),
    gte(reviewTemplates.maxRating, starRating),
  ];

  // Add sentiment condition if specified
  if (sentiment !== undefined && sentiment !== "all") {
    conditions.push(
      or(
        eq(reviewTemplates.targetSentiment, sentiment),
        eq(reviewTemplates.targetSentiment, "all"),
      )!,
    );
  }

  // Add location condition (match specific location OR null for global)
  if (locationId !== undefined) {
    conditions.push(
      or(
        eq(reviewTemplates.locationId, locationId),
        // @ts-expect-error - Drizzle types for null check
        eq(reviewTemplates.locationId, null),
      )!,
    );
  }

  const templates = await db
    .select()
    .from(reviewTemplates)
    .where(and(...conditions))
    .orderBy(
      // Priority: location-specific first, then by usage count
      desc(reviewTemplates.locationId),
      desc(reviewTemplates.isDefault),
      desc(reviewTemplates.usageCount),
    );

  return templates;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TEMPLATE SCORING
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

interface ScoredTemplate {
  template: ReviewTemplate;
  score: number;
  matchType: TemplateRouteResult["matchType"];
}

/**
 * Score templates based on match quality
 */
function scoreTemplates(
  templates: ReviewTemplate[],
  starRating: number,
  sentiment?: TargetSentiment,
  locationId?: string,
): ScoredTemplate[] {
  return templates.map((template) => {
    let score = 0;
    let matchType: TemplateRouteResult["matchType"] = "none";

    // Location match bonus
    if (locationId !== undefined && template.locationId === locationId) {
      score += 100;
    }

    // Sentiment match scoring
    if (sentiment !== undefined && sentiment !== "all") {
      if (template.targetSentiment === sentiment) {
        score += 50;
        matchType = "exact_sentiment";
      } else if (template.targetSentiment === "all") {
        score += 20;
        matchType = "rating_all";
      }
    } else {
      matchType = "rating_all";
      score += 25;
    }

    // Rating precision bonus (narrower range = better match)
    const ratingRange = template.maxRating - template.minRating;
    score += (4 - ratingRange) * 5; // 0-20 points

    // Exact rating match bonus
    if (
      template.minRating === starRating &&
      template.maxRating === starRating
    ) {
      score += 30;
    }

    // Default template bonus
    if (template.isDefault) {
      score += 10;
      if (matchType === "none") matchType = "default";
    }

    // Usage popularity (small bonus)
    score += Math.min(template.usageCount, 10);

    // Upgrade match type based on final analysis
    if (matchType === "none") {
      matchType =
        template.targetSentiment === sentiment
          ? "rating_sentiment"
          : "rating_all";
    }

    return { template, score, matchType };
  });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MAIN ROUTER
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Route a review to the best matching template
 *
 * Returns the template with resolved content ready to use
 */
export async function routeToTemplate(
  input: TemplateRouteInput,
): Promise<TemplateRouteResult> {
  const {
    profileId,
    starRating,
    locationId,
    sentiment,
    language = "en",
    variables = {},
  } = input;

  logger.info({
    action: "template-router",
    message: "Finding template for review",
    profileId,
    starRating,
    sentiment,
    language,
    locationId,
  });

  // Find matching templates
  const templates = await findMatchingTemplates(
    profileId,
    starRating,
    sentiment,
    locationId,
  );

  if (templates.length === 0) {
    logger.info({
      action: "template-router",
      message: "No matching templates found",
    });
    return {
      success: false,
      template: null,
      resolvedContent: null,
      matchType: "none",
      languageUsed: null,
    };
  }

  // Score and sort templates
  const scored = scoreTemplates(templates, starRating, sentiment, locationId);
  scored.sort((a, b) => b.score - a.score);

  const bestMatch = scored[0];

  logger.info({
    action: "template-router",
    message: "Selected template",
    templateId: bestMatch.template.id,
    templateName: bestMatch.template.name,
    matchType: bestMatch.matchType,
    score: bestMatch.score,
  });

  // Resolve template content
  const content = bestMatch.template.content as TemplateContent;
  const resolved: ResolveResult = resolveTemplate(content, {
    language,
    variables,
    fallbackLanguage: "en",
  });

  if (!resolved.success) {
    logger.warn({
      action: "template-router",
      message: "Template resolution failed",
      templateId: bestMatch.template.id,
    });
    return {
      success: false,
      template: bestMatch.template,
      resolvedContent: null,
      matchType: bestMatch.matchType,
      languageUsed: null,
    };
  }

  // Update usage count (fire and forget)
  void db
    .update(reviewTemplates)
    .set({
      usageCount: bestMatch.template.usageCount + 1,
      lastUsedAt: new Date(),
    })
    .where(eq(reviewTemplates.id, bestMatch.template.id));

  return {
    success: true,
    template: bestMatch.template,
    resolvedContent: resolved.content,
    matchType: bestMatch.matchType,
    languageUsed: resolved.languageUsed,
  };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// CONVENIENCE FUNCTION
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Get smart template response from review analysis
 *
 * Combines analysis results with template routing for a complete solution
 */
export async function getSmartTemplateResponse(
  profileId: string,
  analysis: EnhancedReviewAnalysis,
  reviewInput: {
    starRating: number;
    reviewerName?: string;
    businessName?: string;
    comment?: string;
  },
  locationId?: string,
): Promise<TemplateRouteResult> {
  // Build variables from analysis
  const variables: TemplateVariables = {
    reviewerName: reviewInput.reviewerName,
    firstName: reviewInput.reviewerName?.split(" ")[0],
    businessName: reviewInput.businessName,
    rating: reviewInput.starRating,
    stars: "⭐".repeat(reviewInput.starRating),
    reviewSnippet: analysis.reviewSummary,
    staffName: analysis.staffNames[0],
    reviewSummary: analysis.reviewSummary,
  };

  return routeToTemplate({
    profileId,
    starRating: reviewInput.starRating,
    locationId,
    sentiment: analysis.sentiment,
    language: analysis.language,
    variables,
  });
}
