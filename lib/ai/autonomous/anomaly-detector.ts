/**
 * NNH AI Studio - Anomaly Detector
 *
 * Detects unusual patterns in business metrics:
 * - Rating drops
 * - Review surges
 * - Negative sentiment trends
 * - Unusual activity patterns
 */

import { db } from "@/lib/db";
import { reviews, reviewPatterns } from "@/lib/db/schema";
import { eq, and, count, avg, sql } from "drizzle-orm";

// Must match anomalyTypeEnum and anomalySeverityEnum in schema
export interface AnomalyResult {
  type:
    | "rating_drop"
    | "review_surge"
    | "negative_trend"
    | "competitor_change"
    | "response_delay";
  severity: "critical" | "warning" | "info";
  description: string;
  detectedValue: number;
  expectedValue: number;
  metadata?: Record<string, unknown>;
}

interface TimeSeriesPoint {
  date: Date;
  value: number;
}

/**
 * Calculate standard deviation (reserved for future use)
 */
function _calculateStdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const squaredDiffs = values.map((v) => Math.pow(v - mean, 2));
  return Math.sqrt(squaredDiffs.reduce((a, b) => a + b, 0) / values.length);
}

/**
 * Calculate z-score for anomaly detection (reserved for future use)
 */
function _calculateZScore(value: number, mean: number, stdDev: number): number {
  if (stdDev === 0) return 0;
  return (value - mean) / stdDev;
}

/**
 * Get daily review counts for the past N days
 */
async function getDailyReviewCounts(
  locationId: string,
  days: number,
): Promise<TimeSeriesPoint[]> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  // Use SQL template literals with ISO strings to avoid Date serialization issues
  // in Next.js standalone production builds
  const result = await db
    .select({
      count: count(),
    })
    .from(reviews)
    .where(
      and(
        eq(reviews.locationId, locationId),
        sql`${reviews.createdAt} >= ${startDate.toISOString()}::timestamp`,
      ),
    );

  // For simplicity, return total count divided by days as average
  const totalCount = result[0]?.count ?? 0;
  return [{ date: new Date(), value: totalCount / days }];
}

/**
 * Get daily average ratings for the past N days
 */
async function getDailyRatings(
  locationId: string,
  days: number,
): Promise<{ current: number | null; historical: number[] }> {
  const now = new Date();

  // Current period: last 3 days
  const currentStart = new Date(now);
  currentStart.setDate(currentStart.getDate() - 3);

  // Historical period: 3-30 days ago
  const historicalStart = new Date(now);
  historicalStart.setDate(historicalStart.getDate() - days);
  const historicalEnd = new Date(now);
  historicalEnd.setDate(historicalEnd.getDate() - 3);

  // Get current average - use SQL template literals with ISO strings
  const currentResult = await db
    .select({ average: avg(reviews.starRating) })
    .from(reviews)
    .where(
      and(
        eq(reviews.locationId, locationId),
        sql`${reviews.createdAt} >= ${currentStart.toISOString()}::timestamp`,
      ),
    );

  // Get historical average - use SQL template literals with ISO strings
  const historicalResult = await db
    .select({ average: avg(reviews.starRating) })
    .from(reviews)
    .where(
      and(
        eq(reviews.locationId, locationId),
        sql`${reviews.createdAt} >= ${historicalStart.toISOString()}::timestamp`,
        sql`${reviews.createdAt} <= ${historicalEnd.toISOString()}::timestamp`,
      ),
    );

  return {
    current: currentResult[0]?.average
      ? Number(currentResult[0].average)
      : null,
    historical: historicalResult[0]?.average
      ? [Number(historicalResult[0].average)]
      : [],
  };
}

/**
 * Check for unaddressed complaint patterns
 */
async function getUnaddressedComplaints(locationId: string): Promise<number> {
  const result = await db
    .select({ count: count() })
    .from(reviewPatterns)
    .where(
      and(
        eq(reviewPatterns.locationId, locationId),
        eq(reviewPatterns.patternType, "complaint"),
        eq(reviewPatterns.isAddressed, false),
      ),
    );

  return result[0]?.count ?? 0;
}

/**
 * Main anomaly detection function
 */
export async function checkForAnomalies(
  locationId: string,
): Promise<AnomalyResult[]> {
  const anomalies: AnomalyResult[] = [];

  // 1. Check for rating drops
  const ratings = await getDailyRatings(locationId, 30);
  if (ratings.current !== null && ratings.historical.length > 0) {
    const historicalAvg =
      ratings.historical.reduce((a, b) => a + b, 0) / ratings.historical.length;
    const ratingDrop = historicalAvg - ratings.current;

    if (ratingDrop > 0.5) {
      const severity: "critical" | "warning" | "info" =
        ratingDrop > 1 ? "critical" : "warning";
      anomalies.push({
        type: "rating_drop",
        severity,
        description: `Rating dropped by ${ratingDrop.toFixed(2)} stars compared to historical average`,
        detectedValue: ratings.current,
        expectedValue: historicalAvg,
        metadata: { historicalAverage: historicalAvg, dropAmount: ratingDrop },
      });
    }
  }

  // 2. Check for review volume anomalies
  const reviewCounts = await getDailyReviewCounts(locationId, 30);
  if (reviewCounts.length > 0) {
    // Get recent review count (last 24 hours)
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);

    const recentResult = await db
      .select({ count: count() })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, locationId),
          sql`${reviews.createdAt} >= ${oneDayAgo.toISOString()}::timestamp`,
        ),
      );

    const recentCount = recentResult[0]?.count ?? 0;
    const avgDaily = reviewCounts[0].value;

    // Surge detection: more than 3x average
    if (avgDaily > 0 && recentCount > avgDaily * 3) {
      anomalies.push({
        type: "review_surge",
        severity: recentCount > avgDaily * 5 ? "critical" : "warning",
        description: `Unusual review volume: ${recentCount} reviews in last 24 hours (average: ${avgDaily.toFixed(1)}/day)`,
        detectedValue: recentCount,
        expectedValue: avgDaily,
        metadata: { multiplier: recentCount / avgDaily },
      });
    }
  }

  // 3. Check for unaddressed complaints (response_delay)
  const unaddressedCount = await getUnaddressedComplaints(locationId);
  if (unaddressedCount >= 5) {
    anomalies.push({
      type: "response_delay",
      severity: unaddressedCount >= 10 ? "critical" : "warning",
      description: `${unaddressedCount} unaddressed complaint patterns detected. Consider reviewing and addressing recurring issues.`,
      detectedValue: unaddressedCount,
      expectedValue: 0,
      metadata: { threshold: 5 },
    });
  }

  // 4. Check for negative sentiment trend
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

  const negativeReviewsResult = await db
    .select({ count: count() })
    .from(reviews)
    .where(
      and(
        eq(reviews.locationId, locationId),
        sql`${reviews.reviewDate} >= ${oneWeekAgo.toISOString()}::timestamp`,
        eq(reviews.priority, "urgent"),
      ),
    );

  const negativeCount = negativeReviewsResult[0]?.count ?? 0;
  if (negativeCount >= 3) {
    anomalies.push({
      type: "negative_trend",
      severity: negativeCount >= 5 ? "critical" : "warning",
      description: `${negativeCount} high-priority negative reviews in the past week`,
      detectedValue: negativeCount,
      expectedValue: 1,
      metadata: { threshold: 3, period: "7 days" },
    });
  }

  return anomalies;
}
