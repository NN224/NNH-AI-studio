// lib/ai/tools/analytics.ts
// Analytics and insights tools

import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import { reviews, knowledgeBase, businessDna } from "@/lib/db/schema";
import { eq, desc, sql, and, or, ilike, isNull } from "drizzle-orm";
import {
  GetActivitySummarySchema,
  GetUrgentAlertsSchema,
  type GetActivitySummaryInput,
  type GetUrgentAlertsInput,
  type ActivitySummaryResult,
  type UrgentAlertsResult,
  type UrgentAlert,
} from "./types";
import { logError } from "@/lib/logger";

/**
 * Default number of days to look back for insights
 */
const DEFAULT_INSIGHTS_DAYS_BACK = 30;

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

  get_activity_summary: tool({
    description: `Get a comprehensive summary of recent business activity for greeting context.`,
    inputSchema: GetActivitySummarySchema,
    execute: async (
      input: GetActivitySummaryInput,
    ): Promise<ActivitySummaryResult> => {
      const { locationId } = input;
      const now = new Date();
      const todayStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
      );
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const [overallStats, todayReviews, weekReviews, pendingReplies] =
        await Promise.all([
          db
            .select({
              count: sql<number>`count(*)`,
              avgRating: sql<number>`avg(${reviews.starRating})`,
            })
            .from(reviews)
            .where(eq(reviews.locationId, locationId)),
          db
            .select({ count: sql<number>`count(*)` })
            .from(reviews)
            .where(
              and(
                eq(reviews.locationId, locationId),
                sql`${reviews.reviewDate} >= ${todayStart.toISOString()}`,
              ),
            ),
          db
            .select({
              count: sql<number>`count(*)`,
              positive: sql<number>`count(*) filter (where ${reviews.starRating} >= 4)`,
              negative: sql<number>`count(*) filter (where ${reviews.starRating} <= 3)`,
            })
            .from(reviews)
            .where(
              and(
                eq(reviews.locationId, locationId),
                sql`${reviews.reviewDate} >= ${weekAgo.toISOString()}`,
              ),
            ),
          db
            .select({ count: sql<number>`count(*)` })
            .from(reviews)
            .where(
              and(
                eq(reviews.locationId, locationId),
                eq(reviews.isReplied, false),
                or(isNull(reviews.reply), eq(reviews.reply, "")),
              ),
            ),
        ]);

      const totalReviews = Number(overallStats[0]?.count || 0);
      const averageRating =
        Math.round(Number(overallStats[0]?.avgRating || 0) * 10) / 10;
      const newToday = Number(todayReviews[0]?.count || 0);
      const newThisWeek = Number(weekReviews[0]?.count || 0);
      const recentPositive = Number(weekReviews[0]?.positive || 0);
      const recentNegative = Number(weekReviews[0]?.negative || 0);
      const pending = Number(pendingReplies[0]?.count || 0);

      const insights: string[] = [];
      if (newToday > 0)
        insights.push(
          `📬 ${newToday} new review${newToday > 1 ? "s" : ""} today!`,
        );
      if (recentNegative > 0)
        insights.push(
          `⚠️ ${recentNegative} negative review${recentNegative > 1 ? "s" : ""} this week`,
        );
      if (pending > 0)
        insights.push(
          `💬 ${pending} review${pending > 1 ? "s" : ""} waiting for reply`,
        );
      if (recentPositive > 3)
        insights.push(`🌟 Great week! ${recentPositive} positive reviews`);
      if (averageRating >= 4.5)
        insights.push(`⭐ Excellent rating: ${averageRating} stars`);

      const hour = now.getHours();
      const timeGreeting =
        hour < 12
          ? "Good morning"
          : hour < 17
            ? "Good afternoon"
            : "Good evening";
      const greeting =
        newToday > 0
          ? `${timeGreeting}! You have ${newToday} new review${newToday > 1 ? "s" : ""}.`
          : `${timeGreeting}! Here's your overview.`;

      return {
        success: true,
        locationId,
        summary: {
          totalReviews,
          averageRating,
          newReviewsToday: newToday,
          newReviewsThisWeek: newThisWeek,
          pendingReplies: pending,
          recentPositive,
          recentNegative,
        },
        insights,
        greeting,
      };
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
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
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
            eq(reviews.isReplied, false),
            sql`${reviews.reviewDate} <= ${oneDayAgo.toISOString()}`,
            sql`${reviews.reviewDate} >= ${twoDaysAgo.toISOString()}`,
            or(isNull(reviews.reply), eq(reviews.reply, "")),
          ),
        )
        .orderBy(desc(reviews.reviewDate));

      for (const review of unrepliedOld) {
        const hoursAgo = Math.round(
          (now.getTime() - new Date(review.reviewDate).getTime()) /
            (1000 * 60 * 60),
        );
        if (!alerts.find((a) => a.reviewId === review.id)) {
          alerts.push({
            type: "no_reply_24h",
            severity: "medium",
            message: `Review from ${review.reviewerName} (${review.starRating}★) waiting ${hoursAgo}h`,
            reviewId: review.id,
            reviewerName: review.reviewerName || "Anonymous",
            rating: review.starRating || 0,
            hoursAgo,
          });
        }
      }

      alerts.sort((a, b) => {
        if (a.severity === "high" && b.severity !== "high") return -1;
        if (a.severity !== "high" && b.severity === "high") return 1;
        return (b.hoursAgo ?? 0) - (a.hoursAgo ?? 0);
      });
      const limitedAlerts = alerts.slice(0, 5);
      return {
        success: true,
        locationId,
        alerts: limitedAlerts,
        hasUrgentItems: alerts.some((a) => a.severity === "high"),
        message:
          alerts.length > 0
            ? `Found ${alerts.length} item(s) needing attention`
            : "No urgent items",
      };
    },
  }),

  get_business_insights: tool({
    description: `Get AI-generated business insights including sentiment and top issues.`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => {
      const { locationId } = input;
      try {
        // Simplified - just return basic stats
        const [stats] = await db
          .select({
            totalReviews: sql<number>`count(*)::int`,
            avgRating: sql<number>`COALESCE(avg(${reviews.starRating}), 0)`,
            positiveCount: sql<number>`count(*) FILTER (WHERE ${reviews.starRating} >= 4)::int`,
            negativeCount: sql<number>`count(*) FILTER (WHERE ${reviews.starRating} <= 3)::int`,
          })
          .from(reviews)
          .where(eq(reviews.locationId, locationId));

        return {
          success: true,
          locationId,
          insights: {
            totalReviews: stats?.totalReviews ?? 0,
            averageRating: Math.round(Number(stats?.avgRating ?? 0) * 10) / 10,
            positiveCount: stats?.positiveCount ?? 0,
            negativeCount: stats?.negativeCount ?? 0,
            sentimentRatio:
              (stats?.totalReviews ?? 0) > 0
                ? Math.round(
                    ((stats?.positiveCount ?? 0) / (stats?.totalReviews ?? 1)) *
                      100,
                  )
                : 0,
          },
        };
      } catch (error) {
        logError("[get_business_insights] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  search_knowledge_base: tool({
    description: `Search business FAQ and knowledge base for relevant information.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      query: z.string().min(3).max(500),
      limit: z.number().min(1).max(10).default(5).optional(),
    }),
    execute: async (input) => {
      const { locationId, query, limit = 5 } = input;
      try {
        const [dna] = await db
          .select({ id: businessDna.id })
          .from(businessDna)
          .where(eq(businessDna.locationId, locationId))
          .limit(1);
        if (dna === undefined)
          return {
            success: true,
            query,
            results: [],
            count: 0,
            message: "No knowledge base found",
          };
        const results = await db
          .select({
            id: knowledgeBase.id,
            question: knowledgeBase.question,
            answer: knowledgeBase.answer,
            category: knowledgeBase.category,
          })
          .from(knowledgeBase)
          .where(
            and(
              eq(knowledgeBase.dnaId, dna.id),
              or(
                ilike(knowledgeBase.question, `%${query}%`),
                ilike(knowledgeBase.answer, `%${query}%`),
              ),
            ),
          )
          .limit(limit);
        return {
          success: true,
          query,
          results,
          count: results.length,
          message:
            results.length > 0
              ? `Found ${results.length} entries`
              : "No matching entries",
        };
      } catch (error) {
        logError("[search_knowledge_base] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  detect_anomalies: tool({
    description: `Detect rating anomalies and unusual patterns.`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => {
      try {
        const { detectRatingAnomaliesAction } =
          await import("@/app/actions/analytics");
        const result = await detectRatingAnomaliesAction({
          locationId: input.locationId,
          sensitivity: 2,
        });
        if (!result.success)
          return {
            success: false,
            message:
              (result.error ?? "") !== ""
                ? (result.error ?? "")
                : "Detection failed",
          };
        return {
          success: true,
          locationId: input.locationId,
          anomalies: result.data,
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  get_ai_insights: tool({
    description: `Get AI-generated insights for a location.`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => {
      try {
        const { getLocationInsightsAction } =
          await import("@/app/actions/analytics");
        const result = await getLocationInsightsAction({
          locationId: input.locationId,
          daysBack: DEFAULT_INSIGHTS_DAYS_BACK,
        });
        if (!result.success)
          return {
            success: false,
            message:
              (result.error ?? "") !== ""
                ? (result.error ?? "")
                : "Failed to get insights",
          };
        return {
          success: true,
          locationId: input.locationId,
          insights: result.data,
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  get_sentiment_overview: tool({
    description: `Get sentiment overview for reviews.`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => {
      try {
        const { getSentimentSummaryAction } =
          await import("@/app/actions/analytics");
        const result = await getSentimentSummaryAction({
          locationId: input.locationId,
          daysBack: DEFAULT_INSIGHTS_DAYS_BACK,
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

  get_top_issues: tool({
    description: `Get top issues from reviews.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      limit: z.number().min(1).max(10).default(5).optional(),
    }),
    execute: async (input) => {
      try {
        const { getTopIssuesAction } = await import("@/app/actions/analytics");
        const result = await getTopIssuesAction({
          locationId: input.locationId,
          daysBack: DEFAULT_INSIGHTS_DAYS_BACK,
          maxIssues:
            input.limit !== undefined &&
            input.limit !== null &&
            !Number.isNaN(input.limit)
              ? input.limit
              : 5,
        });
        if (!result.success)
          return {
            success: false,
            message:
              (result.error ?? "") !== ""
                ? (result.error ?? "")
                : "Failed to get issues",
          };
        return {
          success: true,
          locationId: input.locationId,
          issues: result.data,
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
