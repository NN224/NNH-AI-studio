"use server";

/**
 * Advanced sentiment analytics actions
 * Provides sentiment analysis and issue detection
 */

import { createSafeAction } from "@/lib/safe-action";
import { sql } from "drizzle-orm";
import { sentimentSummarySchema, topIssuesSchema } from "../shared/schemas";
import type { SentimentSummary, TopIssue } from "../shared/types";
import { verifyLocationOwnership } from "../shared/helpers";

/**
 * Type for raw SQL query results
 */
interface RawSQLResult {
  rows?: unknown[];
  rowCount?: number;
}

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
        throw new Error("Location not found or access denied");
      }

      const result = (await db.execute(sql`
        SELECT * FROM get_sentiment_summary(${input.locationId}::uuid, ${input.daysBack})
      `)) as unknown as RawSQLResult;

      const row = result.rows?.[0] as Record<string, unknown> | undefined;

      if (!row) {
        return {
          totalReviews: 0,
          positiveCount: 0,
          neutralCount: 0,
          negativeCount: 0,
          avgSentiment: null,
          sentimentTrend: null,
        } as SentimentSummary;
      }

      return {
        totalReviews: Number(row.total_reviews) || 0,
        positiveCount: Number(row.positive_count) || 0,
        neutralCount: Number(row.neutral_count) || 0,
        negativeCount: Number(row.negative_count) || 0,
        avgSentiment:
          row.avg_sentiment !== null ? Number(row.avg_sentiment) : null,
        sentimentTrend:
          row.sentiment_trend !== null ? Number(row.sentiment_trend) : null,
      } as SentimentSummary;
    } catch (error) {
      console.error("❌ [Get Sentiment Summary] Failed", {
        requestId,
        userId: user.id,
        locationId: input.locationId,
        daysBack: input.daysBack,
        duration: `${Date.now() - startTime}ms`,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  },
);

/**
 * Get top issues mentioned in reviews
 * Identifies most common problems or complaints
 */
export const getTopIssuesAction = createSafeAction(
  topIssuesSchema,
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
        throw new Error("Location not found or access denied");
      }

      const result = (await db.execute(sql`
        SELECT * FROM get_top_issues(
          ${input.locationId}::uuid,
          ${input.daysBack},
          ${input.maxIssues}
        )
      `)) as unknown as RawSQLResult;

      return (result.rows || []).map((row) => {
        const r = row as Record<string, unknown>;
        return {
          issueCategory: String(r.issue_category),
          occurrenceCount: Number(r.occurrence_count) || 0,
          avgStarRating: Number(r.avg_star_rating) || 0,
          sampleReviewId: String(r.sample_review_id),
        };
      }) as TopIssue[];
    } catch (error) {
      console.error("❌ [Get Top Issues] Failed", {
        requestId,
        userId: user.id,
        locationId: input.locationId,
        daysBack: input.daysBack,
        maxIssues: input.maxIssues,
        duration: `${Date.now() - startTime}ms`,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  },
);
