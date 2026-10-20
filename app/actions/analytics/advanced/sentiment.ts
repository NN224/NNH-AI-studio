"use server";

/**
 * Advanced sentiment analytics actions
 * Provides sentiment analysis distribution and trends
 */

import { createSafeAction } from "@/lib/safe-action";
import { sentimentSummarySchema } from "../shared/schemas";
import type { SentimentSummary } from "../shared/types";
import { verifyLocationOwnership } from "../shared/helpers";
import { logError } from "@/lib/logger";
import { reviews } from "@/lib/db/schema";
import { eq, and, gte } from "drizzle-orm";
import { calculateSentimentSummary } from "../shared/sentiment-summary";

/**
 * Get sentiment summary for a location
 * Provides overall sentiment distribution and trends
 */
export const getSentimentSummaryAction = createSafeAction(
  sentimentSummarySchema,
  async (input, ctx) => {
    const { db, user, requestId } = ctx;
    const startTime = Date.now();

    try {
      // Verify ownership
      const { isOwner } = await verifyLocationOwnership(
        db,
        user.id,
        input.locationId,
      );

      if (!isOwner) {
        return {
          success: false,
          error: "Location not found or access denied",
          code: "UNAUTHORIZED",
        };
      }

      const now = new Date();
      const cutoffDate = new Date(
        now.getTime() - input.daysBack * 24 * 60 * 60 * 1000,
      );

      const reviewRows = await db
        .select({
          starRating: reviews.starRating,
          reviewDate: reviews.reviewDate,
          sentimentAnalysis: reviews.sentimentAnalysis,
        })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, input.locationId),
            gte(reviews.reviewDate, cutoffDate),
          ),
        );

      const summary = calculateSentimentSummary(reviewRows, {
        daysBack: input.daysBack,
        now,
      });

      return summary as SentimentSummary;
    } catch (error) {
      logError("❌ [Get Sentiment Summary] Failed", {
        requestId,
        userId: user.id,
        locationId: input.locationId,
        daysBack: input.daysBack,
        duration: `${Date.now() - startTime}ms`,
        error: error instanceof Error ? error.message : String(error),
      });
      return {
        success: false,
        error: "Failed to retrieve sentiment summary",
        code: "INTERNAL_ERROR",
        requestId,
      };
    }
  },
);
