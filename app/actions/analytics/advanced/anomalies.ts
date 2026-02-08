"use server";

/**
 * Anomaly detection analytics actions
 * Detects unusual patterns in ratings and provides comprehensive insights
 */

import { createSafeAction } from "@/lib/safe-action";
import { sql } from "drizzle-orm";
import {
  anomalyDetectionSchema,
  locationInsightsSchema,
} from "../shared/schemas";
import type {
  RatingAnomaly,
  VolumeAnomaly,
  NegativeCluster,
  LocationInsights,
  SentimentSummary,
  WeeklyComparisonMetric,
  TopIssue,
} from "../shared/types";
import { verifyLocationOwnership } from "../shared/helpers";
import { isValidUUID } from "@/lib/utils/validation";
import { logError } from '@/lib/logger/newrelic';

/**
 * Constants for anomaly detection queries
 */
const SENTIMENT_DAYS = 30;
const TOP_ISSUES_DAYS = 30;
const TOP_ISSUES_LIMIT = 5;
const RATING_ANOMALY_WINDOW = 2;
const VOLUME_ANOMALY_WINDOW = 2;
const NEGATIVE_CLUSTER_HOURS = 48;
const NEGATIVE_CLUSTER_THRESHOLD = 3;

/**
 * Type for raw SQL query results
 */
interface RawSQLResult {
  rows?: unknown[];
  rowCount?: number;
}

/**
 * Shared helper to parse rating anomalies from raw SQL rows
 * Used by both detectRatingAnomaliesAction and getLocationInsightsAction
 */
function parseRatingAnomalies(rows: unknown[]): RatingAnomaly[] {
  return rows.map((row) => {
    const r = row as Record<string, unknown>;
    return {
      anomalyDate: new Date(r.anomaly_date as string),
      dailyRating: Number(r.daily_rating) || 0,
      expectedRating: Number(r.expected_rating) || 0,
      deviation: Number(r.deviation) || 0,
      anomalyType:
        (r.anomaly_type as "rating_drop" | "rating_spike") || "rating_drop",
      severity: (r.severity as "critical" | "warning" | "info") || "info",
    };
  });
}

/**
 * Detect rating anomalies
 * Identifies unusual spikes or drops in daily ratings
 */
export const detectRatingAnomaliesAction = createSafeAction(
  anomalyDetectionSchema,
  async (input, ctx) => {
    const { db, user, requestId } = ctx;
    const startTime = Date.now();

    try {
      // Validate UUID format
      if (!isValidUUID(input.locationId)) {
        return {
          success: false,
          error: "Invalid location ID format",
          code: "INVALID_INPUT",
        };
      }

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

      const result = (await db.execute(sql`
        SELECT * FROM detect_rating_anomalies(
          ${input.locationId}::uuid,
          ${input.sensitivity}
        )
      `)) as unknown as RawSQLResult;

      return parseRatingAnomalies(result.rows || []);
    } catch (error) {
      logError("❌ [Detect Rating Anomalies] Failed", {
        requestId,
        userId: user.id,
        locationId: input.locationId,
        sensitivity: input.sensitivity,
        duration: `${Date.now() - startTime}ms`,
        error: error instanceof Error ? error.message : String(error),
      });
      return {
        success: false,
        error: "Failed to detect rating anomalies",
        code: "INTERNAL_ERROR",
        requestId,
      };
    }
  },
);

/**
 * Get comprehensive location insights
 * Combines sentiment, trends, issues, and anomalies into one report
 */
export const getLocationInsightsAction = createSafeAction(
  locationInsightsSchema,
  async (input, ctx) => {
    const { db, user, requestId } = ctx;
    const startTime = Date.now();

    try {
      // Validate UUID format
      if (!isValidUUID(input.locationId)) {
        return {
          success: false,
          error: "Invalid location ID format",
          code: "INVALID_INPUT",
        };
      }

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

      // Run all queries in parallel for maximum performance
      const [
        sentimentResult,
        weeklyResult,
        issuesResult,
        ratingAnomaliesResult,
        volumeAnomaliesResult,
        clustersResult,
      ] = (await Promise.all([
        db.execute(
          sql`SELECT * FROM get_sentiment_summary(${input.locationId}::uuid, ${SENTIMENT_DAYS})`,
        ),
        db.execute(
          sql`SELECT * FROM get_weekly_comparison(${input.locationId}::uuid)`,
        ),
        db.execute(
          sql`SELECT * FROM get_top_issues(${input.locationId}::uuid, ${TOP_ISSUES_DAYS}, ${TOP_ISSUES_LIMIT})`,
        ),
        db.execute(
          sql`SELECT * FROM detect_rating_anomalies(${input.locationId}::uuid, ${RATING_ANOMALY_WINDOW})`,
        ),
        db.execute(
          sql`SELECT * FROM detect_volume_anomalies(${input.locationId}::uuid, ${VOLUME_ANOMALY_WINDOW})`,
        ),
        db.execute(
          sql`SELECT * FROM detect_negative_clusters(${input.locationId}::uuid, ${NEGATIVE_CLUSTER_HOURS}, ${NEGATIVE_CLUSTER_THRESHOLD})`,
        ),
      ])) as unknown as RawSQLResult[];

      // Parse sentiment summary
      const sentimentRow = sentimentResult.rows?.[0] as
        | Record<string, unknown>
        | undefined;
      const sentimentSummary: SentimentSummary = sentimentRow
        ? {
            totalReviews: Number(sentimentRow.total_reviews) || 0,
            positiveCount: Number(sentimentRow.positive_count) || 0,
            neutralCount: Number(sentimentRow.neutral_count) || 0,
            negativeCount: Number(sentimentRow.negative_count) || 0,
            avgSentiment:
              sentimentRow.avg_sentiment !== null
                ? Number(sentimentRow.avg_sentiment)
                : null,
            sentimentTrend:
              sentimentRow.sentiment_trend !== null
                ? Number(sentimentRow.sentiment_trend)
                : null,
          }
        : {
            totalReviews: 0,
            positiveCount: 0,
            neutralCount: 0,
            negativeCount: 0,
            avgSentiment: null,
            sentimentTrend: null,
          };

      // Parse weekly comparison
      const weeklyComparison = (weeklyResult.rows || []).map((r) => {
        const row = r as Record<string, unknown>;
        return {
          metricName: String(row.metric_name),
          thisWeek: row.this_week !== null ? Number(row.this_week) : null,
          lastWeek: row.last_week !== null ? Number(row.last_week) : null,
          changePercent:
            row.change_percent !== null ? Number(row.change_percent) : null,
          changeDirection:
            (row.change_direction as "up" | "down" | "stable") || "stable",
        };
      }) as WeeklyComparisonMetric[];

      // Parse top issues
      const topIssues = (issuesResult.rows || []).map((r) => {
        const row = r as Record<string, unknown>;
        return {
          issueCategory: String(row.issue_category),
          occurrenceCount: Number(row.occurrence_count) || 0,
          avgStarRating: Number(row.avg_star_rating) || 0,
          sampleReviewId: String(row.sample_review_id),
        };
      }) as TopIssue[];

      // Parse rating anomalies
      const ratingAnomalies = parseRatingAnomalies(
        ratingAnomaliesResult.rows || [],
      );

      // Parse volume anomalies
      const volumeAnomalies = (volumeAnomaliesResult.rows || []).map((r) => {
        const row = r as Record<string, unknown>;
        return {
          anomalyDate: new Date(row.anomaly_date as string),
          reviewCount: Number(row.review_count) || 0,
          expectedCount: Number(row.expected_count) || 0,
          deviationPercent: Number(row.deviation_percent) || 0,
          anomalyType:
            (row.anomaly_type as "review_surge" | "review_drop") ||
            "review_surge",
          severity: (row.severity as "critical" | "warning" | "info") || "info",
        };
      }) as VolumeAnomaly[];

      // Parse negative clusters
      const negativeClusters = (clustersResult.rows || []).map((r) => {
        const row = r as Record<string, unknown>;
        return {
          clusterStart: new Date(row.cluster_start as string),
          clusterEnd: new Date(row.cluster_end as string),
          negativeCount: Number(row.negative_count) || 0,
          avgSentiment: Number(row.avg_sentiment) || 0,
          reviewIds: (row.review_ids as string[]) || [],
        };
      }) as NegativeCluster[];

      return {
        sentimentSummary,
        weeklyComparison,
        topIssues,
        ratingAnomalies,
        volumeAnomalies,
        negativeClusters,
      } as LocationInsights;
    } catch (error) {
      logError("❌ [Get Location Insights] Failed", {
        requestId,
        userId: user.id,
        locationId: input.locationId,
        duration: `${Date.now() - startTime}ms`,
        error: error instanceof Error ? error.message : String(error),
      });
      return {
        success: false,
        error: "Failed to retrieve location insights",
        code: "INTERNAL_ERROR",
        requestId,
      };
    }
  },
);
