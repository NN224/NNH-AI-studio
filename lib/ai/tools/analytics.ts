// lib/ai/tools/analytics.ts
// Analytics and insights tools

import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import { reviews, knowledgeBase } from "@/lib/db/schema";
import { eq, desc, sql, and, gte } from "drizzle-orm";
import { generateEmbedding } from "../adapter";
import {
  GetActivitySummarySchema,
  GetUrgentAlertsSchema,
  GetPendingActionsSchema,
  type GetActivitySummaryInput,
  type GetUrgentAlertsInput,
  type GetPendingActionsInput,
  type ActivitySummaryResult,
  type UrgentAlertsResult,
  type PendingActionsResult,
} from "./types";

export const analyticsTools = {
  /**
   * Tool 6: Get Activity Summary
   * Provides a comprehensive summary of recent business activity
   */
  get_activity_summary: tool({
    description: `Get a comprehensive summary of recent business activity.
Perfect for greeting the user with context when they start a conversation.`,
    inputSchema: GetActivitySummarySchema,
    execute: async (
      input: GetActivitySummaryInput,
    ): Promise<ActivitySummaryResult> => {
      const { locationId } = input;

      try {
        const now = new Date();
        const todayStart = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
        );
        const weekStart = new Date(
          todayStart.getTime() - 7 * 24 * 60 * 60 * 1000,
        );

        const [stats] = await db
          .select({
            totalReviews: sql<number>`count(*)::int`,
            avgRating: sql<number>`COALESCE(avg(${reviews.starRating}), 0)`,
            pendingReplies: sql<number>`count(*) FILTER (WHERE ${reviews.isReplied} = false)::int`,
            todayCount: sql<number>`count(*) FILTER (WHERE ${reviews.reviewDate} >= ${todayStart.toISOString()})::int`,
            weekCount: sql<number>`count(*) FILTER (WHERE ${reviews.reviewDate} >= ${weekStart.toISOString()})::int`,
            weekPositive: sql<number>`count(*) FILTER (WHERE ${reviews.reviewDate} >= ${weekStart.toISOString()} AND ${reviews.starRating} >= 4)::int`,
            weekNegative: sql<number>`count(*) FILTER (WHERE ${reviews.reviewDate} >= ${weekStart.toISOString()} AND ${reviews.starRating} <= 2)::int`,
          })
          .from(reviews)
          .where(eq(reviews.locationId, locationId));

        const insights: string[] = [];
        if ((stats?.weekPositive || 0) > (stats?.weekNegative || 0) * 2) {
          insights.push(
            "Great week! Positive reviews outnumber negative ones.",
          );
        }
        if ((stats?.pendingReplies || 0) > 5) {
          insights.push(`${stats?.pendingReplies} reviews need replies.`);
        }

        return {
          success: true,
          locationId,
          summary: {
            totalReviews: stats?.totalReviews || 0,
            averageRating: Math.round((stats?.avgRating || 0) * 10) / 10,
            newReviewsToday: stats?.todayCount || 0,
            newReviewsThisWeek: stats?.weekCount || 0,
            pendingReplies: stats?.pendingReplies || 0,
            recentPositive: stats?.weekPositive || 0,
            recentNegative: stats?.weekNegative || 0,
          },
          insights,
          greeting: `You have ${stats?.totalReviews || 0} total reviews with ${(stats?.avgRating || 0).toFixed(1)}⭐ average.`,
        };
      } catch (error) {
        console.error("[get_activity_summary] Error:", error);
        return {
          success: false,
          locationId,
          summary: {
            totalReviews: 0,
            averageRating: 0,
            newReviewsToday: 0,
            newReviewsThisWeek: 0,
            pendingReplies: 0,
            recentPositive: 0,
            recentNegative: 0,
          },
          insights: [],
          greeting: "Unable to fetch activity summary.",
        };
      }
    },
  }),

  /**
   * Tool 7: Get Urgent Alerts
   * Returns urgent items that need immediate attention
   */
  get_urgent_alerts: tool({
    description: `Returns urgent items that need immediate attention.
Negative reviews, reviews without replies for 24h+, trending issues.`,
    inputSchema: GetUrgentAlertsSchema,
    execute: async (
      input: GetUrgentAlertsInput,
    ): Promise<UrgentAlertsResult> => {
      const { locationId } = input;

      try {
        const alerts: UrgentAlertsResult["alerts"] = [];
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

        // Get negative unreplied reviews
        const negativeReviews = await db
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
              sql`${reviews.starRating} <= 2`,
            ),
          )
          .orderBy(desc(reviews.reviewDate))
          .limit(5);

        for (const review of negativeReviews) {
          const hoursAgo = Math.floor(
            (Date.now() - new Date(review.reviewDate!).getTime()) /
              (1000 * 60 * 60),
          );
          alerts.push({
            type: "negative_review",
            severity: "high",
            message: `${review.starRating}⭐ review from ${review.reviewerName} needs attention`,
            reviewId: review.id,
            reviewerName: review.reviewerName || undefined,
            rating: review.starRating || undefined,
            hoursAgo,
          });
        }

        // Get old unreplied reviews (24h+)
        const [oldUnreplied] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              eq(reviews.isReplied, false),
              sql`${reviews.reviewDate} < ${twentyFourHoursAgo.toISOString()}`,
            ),
          );

        if ((oldUnreplied?.count || 0) > 0) {
          alerts.push({
            type: "no_reply_24h",
            severity: "medium",
            message: `${oldUnreplied?.count} reviews waiting 24+ hours for reply`,
          });
        }

        return {
          success: true,
          locationId,
          alerts,
          hasUrgentItems: alerts.some((a) => a.severity === "high"),
          message:
            alerts.length > 0
              ? `${alerts.length} items need attention`
              : "No urgent items",
        };
      } catch (error) {
        console.error("[get_urgent_alerts] Error:", error);
        return {
          success: false,
          locationId,
          alerts: [],
          hasUrgentItems: false,
          message: `Failed to get alerts: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 8: Get Pending Actions
   * Returns a list of reviews that need replies, prioritized by urgency
   */
  get_pending_actions: tool({
    description: `Returns a list of reviews that need replies, prioritized by urgency.`,
    inputSchema: GetPendingActionsSchema,
    execute: async (
      input: GetPendingActionsInput,
    ): Promise<PendingActionsResult> => {
      const { locationId } = input;

      try {
        const pendingReviews = await db
          .select({
            id: reviews.id,
            reviewerName: reviews.reviewerName,
            starRating: reviews.starRating,
            comment: reviews.comment,
            reviewDate: reviews.reviewDate,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              eq(reviews.isReplied, false),
            ),
          )
          .orderBy(reviews.starRating, desc(reviews.reviewDate))
          .limit(20);

        const actions = pendingReviews.map((review) => {
          const daysSince = Math.floor(
            (Date.now() - new Date(review.reviewDate!).getTime()) /
              (1000 * 60 * 60 * 24),
          );
          const rating = review.starRating || 3;
          let priority: "high" | "medium" | "low" = "low";
          if (rating <= 2 || daysSince >= 3) priority = "high";
          else if (rating === 3 || daysSince >= 1) priority = "medium";

          return {
            type: rating <= 2 ? "low_rating_unreplied" : "needs_reply",
            reviewId: review.id,
            reviewerName: review.reviewerName || "Anonymous",
            rating,
            comment: review.comment || "",
            daysSinceReview: daysSince,
            priority,
          } as const;
        });

        return {
          success: true,
          locationId,
          actions,
          totalPending: actions.length,
          message:
            actions.length > 0
              ? `${actions.length} reviews need replies`
              : "All reviews have been replied to!",
        };
      } catch (error) {
        console.error("[get_pending_actions] Error:", error);
        return {
          success: false,
          locationId,
          actions: [],
          totalPending: 0,
          message: `Failed to get pending actions: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 12: Search Knowledge Base
   * Semantic search on business FAQ and knowledge base
   */
  search_knowledge_base: tool({
    description: `Semantic search on business FAQ and knowledge base.
Use this to find relevant information to answer customer questions.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location ID"),
      query: z.string().min(3).max(500).describe("Search query"),
      limit: z
        .number()
        .min(1)
        .max(10)
        .default(5)
        .optional()
        .describe("Max results"),
    }),
    execute: async (input) => {
      const { locationId, query, limit = 5 } = input;

      try {
        // Get the DNA ID for this location first
        const { businessDna } = await import("@/lib/db/schema");

        const [dna] = await db
          .select({ id: businessDna.id })
          .from(businessDna)
          .where(eq(businessDna.locationId, locationId))
          .limit(1);

        if (!dna) {
          return {
            success: true,
            query,
            results: [],
            count: 0,
            message: "No knowledge base found for this location",
          };
        }

        const results = await db
          .select({
            id: knowledgeBase.id,
            question: knowledgeBase.question,
            answer: knowledgeBase.answer,
            category: knowledgeBase.category,
          })
          .from(knowledgeBase)
          .where(eq(knowledgeBase.dnaId, dna.id))
          .limit(limit);

        return {
          success: true,
          query,
          results,
          count: results.length,
          message:
            results.length > 0
              ? `Found ${results.length} relevant entries`
              : "No matching entries found",
        };
      } catch (error) {
        console.error("[search_knowledge_base] Error:", error);
        return {
          success: false,
          message: `Failed to search knowledge base: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
