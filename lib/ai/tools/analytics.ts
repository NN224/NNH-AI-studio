// lib/ai/tools/analytics.ts
// Analytics and insights tools

import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import { reviews } from "@/lib/db/schema";
import { eq, desc, sql, and, or, isNull } from "drizzle-orm";
import {
  GetUrgentAlertsSchema,
  type GetUrgentAlertsInput,
  type UrgentAlertsResult,
  type UrgentAlert,
} from "./types";
import { logError } from "@/lib/logger";

const DEFAULT_INSIGHTS_DAYS_BACK = 90;

export const analyticsTools = {
  get_performance_summary: tool({
    description: `Get performance metrics (profile views, search views, maps views, calls, directions, website clicks) comparing the last 7 or 30 days to the previous period.`,
    inputSchema: z.object({
      locationId: z.string().uuid("Invalid location ID"),
      days: z.union([z.literal(7), z.literal(30)]).default(7),
    }),
    execute: async (input) => {
      const { locationId, days = 7 } = input;
      try {
        const { getPerformanceComparison, getDateRange } =
          await import("@/lib/google/performance-service");
        const { calculatePerformanceSummary } =
          await import("@/lib/google/performance-summary");

        const currentRange = getDateRange(days === 30 ? "30d" : "7d");
        const previousEnd = new Date(currentRange.start.getTime() - 1);
        const previousStart = new Date(
          previousEnd.getTime() - days * 24 * 60 * 60 * 1000,
        );

        const comparisonResult = await getPerformanceComparison(
          locationId,
          currentRange.start,
          currentRange.end,
          previousStart,
          previousEnd,
        );

        if (!comparisonResult.success || !comparisonResult.data) {
          return {
            success: false,
            locationId,
            message:
              comparisonResult.error ||
              "Failed to retrieve performance comparison data",
          };
        }

        const summary = calculatePerformanceSummary(comparisonResult.data);

        return {
          success: true,
          locationId,
          days,
          ...summary,
        };
      } catch (error) {
        logError("[get_performance_summary] Error:", error);
        return {
          success: false,
          locationId,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  get_urgent_alerts: tool({
    description: `Get urgent alerts: negative reviews, reviews without replies for 24h+.`,
    inputSchema: GetUrgentAlertsSchema,
    execute: async (
      input: GetUrgentAlertsInput,
    ): Promise<UrgentAlertsResult> => {
      const { locationId } = input;
      const now = new Date();
      const twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);
      const alerts: UrgentAlert[] = [];

      const negativeReviews = await db
        .select({
          id: reviews.id,
          reviewerName: reviews.reviewerName,
          starRating: reviews.starRating,
          reviewDate: reviews.reviewDate,
          isReplied: reviews.isReplied,
        })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, locationId),
            sql`${reviews.starRating} <= 3`,
            sql`${reviews.reviewDate} >= ${twoDaysAgo.toISOString()}`,
            or(isNull(reviews.reply), eq(reviews.reply, "")),
          ),
        )
        .orderBy(desc(reviews.reviewDate));

      for (const review of negativeReviews) {
        const hoursAgo = Math.round(
          (now.getTime() - new Date(review.reviewDate).getTime()) /
            (1000 * 60 * 60),
        );
        alerts.push({
          type: "negative_review",
          severity:
            review.isReplied === true || (review.starRating ?? 0) === 3
              ? "medium"
              : "high",
          message:
            review.isReplied === true
              ? `${review.starRating}-star from ${review.reviewerName} (${hoursAgo}h ago) - replied`
              : (review.starRating ?? 0) <= 2
                ? `🚨 ${review.starRating}-star from ${review.reviewerName} needs response!`
                : `${review.starRating}-star from ${review.reviewerName} could use a follow-up`,
          reviewId: review.id,
          reviewerName:
            (review.reviewerName ?? "") !== ""
              ? (review.reviewerName ?? "")
              : "Anonymous",
          rating: review.starRating ?? 0,
          hoursAgo,
        });
      }

      const unrepliedOld = await db
        .select({
          id: reviews.id,
          reviewerName: reviews.reviewerName,
          starRating: reviews.starRating,
          reviewDate: reviews.reviewDate,
        })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, locationId),
            sql`${reviews.reviewDate} < ${twoDaysAgo.toISOString()}`,
            or(isNull(reviews.reply), eq(reviews.reply, "")),
            eq(reviews.isReplied, false),
          ),
        )
        .orderBy(desc(reviews.reviewDate))
        .limit(5);

      for (const review of unrepliedOld) {
        const daysAgo = Math.round(
          (now.getTime() - new Date(review.reviewDate).getTime()) /
            (1000 * 60 * 60 * 24),
        );
        alerts.push({
          type: "unreplied_review",
          severity: (review.starRating ?? 0) <= 3 ? "medium" : "low",
          message: `Review from ${review.reviewerName} waiting for reply (${daysAgo}d ago)`,
          reviewId: review.id,
          reviewerName:
            (review.reviewerName ?? "") !== ""
              ? (review.reviewerName ?? "")
              : "Anonymous",
          rating: review.starRating ?? 0,
          hoursAgo: daysAgo * 24,
        });
      }

      alerts.sort((a, b) => {
        const order = { high: 0, medium: 1, low: 2 };
        return order[a.severity] - order[b.severity];
      });

      return {
        success: true,
        locationId,
        alerts,
        hasUrgentItems: alerts.some((a) => a.severity === "high"),
        message:
          alerts.length === 0
            ? "No urgent items"
            : `${alerts.length} item(s) need attention`,
      };
    },
  }),

  get_sentiment_overview: tool({
    description: `Get the positive/neutral/negative split of reviews written in the last daysBack days (default 90). A zero total only means no reviews in that window, not that the location has no reviews.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      daysBack: z.number().int().min(7).max(365).optional(),
    }),
    execute: async (input) => {
      const daysBack = input.daysBack ?? DEFAULT_INSIGHTS_DAYS_BACK;
      try {
        const { getSentimentSummaryAction } =
          await import("@/app/actions/analytics");
        const result = await getSentimentSummaryAction({
          locationId: input.locationId,
          daysBack,
        });
        if (!result.success)
          return {
            success: false,
            message:
              (result.error ?? "") !== ""
                ? (result.error ?? "")
                : "Failed to get sentiment",
          };
        return {
          success: true,
          locationId: input.locationId,
          daysBack,
          sentiment: result.data,
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
