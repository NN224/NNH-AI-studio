/**
 * NNH AI Studio - Review Monitor
 *
 * Monitors new reviews and suggests appropriate actions:
 * - Auto-reply to positive reviews (if enabled)
 * - Flag negative reviews for attention
 * - Create tickets for issues requiring follow-up
 */

import { db } from "@/lib/db";
import { reviews, type Location, type Review } from "@/lib/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { generateText } from "ai";
import { AI_CONFIG } from "@/lib/ai/config";
import type { SuggestedAction, AutonomousSettings } from "../index";
import { logError } from '@/lib/logger/newrelic';

interface ReviewMonitorResult {
  reviewId?: string;
  suggestedActions: SuggestedAction[];
  reviewsChecked: number;
}

/**
 * Find unprocessed reviews (reviews without agent action)
 */
async function getUnprocessedReviews(locationId: string): Promise<Review[]> {
  // Get reviews from last 24 hours that haven't been replied to
  const oneDayAgo = new Date();
  oneDayAgo.setDate(oneDayAgo.getDate() - 1);

  // Use SQL template literals with ISO strings to avoid Date serialization issues
  // in Next.js standalone production builds
  return db
    .select()
    .from(reviews)
    .where(
      and(
        eq(reviews.locationId, locationId),
        eq(reviews.isReplied, false),
        sql`${reviews.createdAt} >= ${oneDayAgo.toISOString()}::timestamp`,
      ),
    )
    .orderBy(desc(reviews.starRating)); // Process low ratings first
}

/**
 * Generate a reply suggestion for a review
 */
async function generateReplySuggestion(
  review: Review,
  location: Location,
): Promise<{ reply: string; confidence: number }> {
  const isPositive = (review.starRating ?? 0) >= 4;
  const isNegative = (review.starRating ?? 0) <= 2;
  const businessName = location.locationName || "this business";

  const prompt = `You are an AI assistant for "${businessName}".
Generate a ${isPositive ? "grateful and warm" : isNegative ? "empathetic and professional" : "balanced and professional"} reply to this review.

Review Details:
- Rating: ${review.starRating}/5 stars
- Reviewer: ${review.reviewerName}
- Comment: "${review.comment || "No comment provided"}"

Guidelines:
- Keep it concise (2-3 sentences max)
- Be genuine and personal
- ${isNegative ? "Acknowledge the issue, apologize if appropriate, and offer to make things right" : "Express appreciation for the feedback"}
- Don't be overly formal or robotic
- Write in the same language as the review

Reply:`;

  try {
    const result = await generateText({
      model: AI_CONFIG.chatModel,
      prompt,
      temperature: 0.7,
    });

    return {
      reply: result.text.trim(),
      confidence: isPositive ? 0.85 : 0.7, // Lower confidence for negative reviews
    };
  } catch (error) {
    logError("[ReviewMonitor] Error generating reply:", error);
    return {
      reply: "",
      confidence: 0,
    };
  }
}

/**
 * Run the review monitor for a location
 */
export async function runReviewMonitor(
  location: Location,
  settings: AutonomousSettings,
): Promise<ReviewMonitorResult> {
  const result: ReviewMonitorResult = {
    suggestedActions: [],
    reviewsChecked: 0,
  };

  // Get unprocessed reviews
  const unprocessedReviews = await getUnprocessedReviews(location.id);
  result.reviewsChecked = unprocessedReviews.length;

  if (unprocessedReviews.length === 0) {
    return result;
  }

  // Process the most important review (lowest rating first)
  const review = unprocessedReviews[0];
  result.reviewId = review.id;

  const isPositive = (review.starRating ?? 0) >= 4;
  const isNegative = (review.starRating ?? 0) <= 2;

  // Check if we should auto-reply
  const shouldAutoReply = isPositive
    ? settings.autoReplyPositive
    : isNegative
      ? settings.autoReplyNegative
      : false;

  if (shouldAutoReply || !isPositive) {
    // Generate reply suggestion
    const suggestion = await generateReplySuggestion(review, location);

    if (suggestion.reply) {
      result.suggestedActions.push({
        type: "reply_to_review",
        data: {
          reviewId: review.id,
          reviewerName: review.reviewerName,
          starRating: review.starRating,
          originalComment: review.comment,
          suggestedReply: suggestion.reply,
        },
        reasoning: isNegative
          ? `Negative ${review.starRating}-star review from ${review.reviewerName} requires attention. AI generated an empathetic response.`
          : `${review.starRating}-star review from ${review.reviewerName}. AI generated a personalized thank you.`,
        confidenceScore: suggestion.confidence,
      });
    }
  }

  // Create ticket for negative reviews if enabled
  if (isNegative && settings.createTickets) {
    const issueCategory = review.issueCategories?.[0] || "other";

    result.suggestedActions.push({
      type: "create_ticket",
      data: {
        reviewId: review.id,
        title: `Follow up: ${review.starRating}-star review from ${review.reviewerName}`,
        description: `Customer left a ${review.starRating}-star review that may need follow-up.\n\nReview: "${review.comment?.slice(0, 500) || "No comment"}"`,
        category: issueCategory,
        priority: review.starRating === 1 ? "urgent" : "high",
      },
      reasoning: `${review.starRating}-star review indicates customer dissatisfaction. Creating ticket for follow-up.`,
      confidenceScore: 0.9,
    });
  }

  return result;
}
