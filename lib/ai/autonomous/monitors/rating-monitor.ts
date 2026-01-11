/**
 * NNH AI Studio - Rating Monitor
 *
 * Monitors rating changes and trends:
 * - Detects significant rating drops
 * - Identifies review volume changes
 * - Tracks sentiment trends
 */

import { db } from "@/lib/db";
import { reviews, type Location } from "@/lib/db/schema";
import { eq, and, avg, count, sql } from "drizzle-orm";
import type { SuggestedAction } from "../index";

interface RatingMonitorResult {
  suggestedActions: SuggestedAction[];
  metrics: {
    currentRating: number | null;
    previousRating: number | null;
    ratingChange: number;
    recentReviewCount: number;
    previousReviewCount: number;
  };
}

/**
 * Calculate average rating for a time period
 */
async function getAverageRating(
  locationId: string,
  startDate: Date,
  endDate: Date,
): Promise<{ average: number | null; count: number }> {
  // Use SQL template literals with ISO strings to avoid Date serialization issues
  // in Next.js standalone production builds where postgres.js doesn't handle Date objects correctly
  const result = await db
    .select({
      average: avg(reviews.starRating),
      count: count(),
    })
    .from(reviews)
    .where(
      and(
        eq(reviews.locationId, locationId),
        sql`${reviews.createdAt} >= ${startDate.toISOString()}::timestamp`,
        sql`${reviews.createdAt} <= ${endDate.toISOString()}::timestamp`,
      ),
    );

  return {
    average: result[0]?.average ? Number(result[0].average) : null,
    count: result[0]?.count ?? 0,
  };
}

/**
 * Run the rating monitor for a location
 */
export async function runRatingMonitor(
  location: Location,
): Promise<RatingMonitorResult> {
  const result: RatingMonitorResult = {
    suggestedActions: [],
    metrics: {
      currentRating: null,
      previousRating: null,
      ratingChange: 0,
      recentReviewCount: 0,
      previousReviewCount: 0,
    },
  };

  const now = new Date();

  // Current period: last 7 days
  const currentPeriodStart = new Date(now);
  currentPeriodStart.setDate(currentPeriodStart.getDate() - 7);

  // Previous period: 7-14 days ago
  const previousPeriodStart = new Date(now);
  previousPeriodStart.setDate(previousPeriodStart.getDate() - 14);
  const previousPeriodEnd = new Date(now);
  previousPeriodEnd.setDate(previousPeriodEnd.getDate() - 7);

  // Get metrics for both periods
  const currentMetrics = await getAverageRating(
    location.id,
    currentPeriodStart,
    now,
  );
  const previousMetrics = await getAverageRating(
    location.id,
    previousPeriodStart,
    previousPeriodEnd,
  );

  result.metrics.currentRating = currentMetrics.average;
  result.metrics.previousRating = previousMetrics.average;
  result.metrics.recentReviewCount = currentMetrics.count;
  result.metrics.previousReviewCount = previousMetrics.count;

  // Calculate rating change
  if (currentMetrics.average !== null && previousMetrics.average !== null) {
    result.metrics.ratingChange =
      currentMetrics.average - previousMetrics.average;
  }

  // Check for significant rating drop (more than 0.3 stars)
  if (result.metrics.ratingChange < -0.3 && currentMetrics.count >= 3) {
    result.suggestedActions.push({
      type: "send_alert",
      data: {
        alertType: "rating_drop",
        currentRating: currentMetrics.average?.toFixed(2),
        previousRating: previousMetrics.average?.toFixed(2),
        change: result.metrics.ratingChange.toFixed(2),
        reviewCount: currentMetrics.count,
      },
      reasoning: `📉 Rating Alert: Your rating dropped by ${Math.abs(result.metrics.ratingChange).toFixed(2)} stars in the last 7 days (from ${previousMetrics.average?.toFixed(2)} to ${currentMetrics.average?.toFixed(2)} stars). This significant drop requires your attention. When you approve this alert, you'll be notified about this trend.`,
      confidenceScore: 0.9,
    });
  }

  // Check for review surge (more than 3x normal volume)
  if (
    previousMetrics.count > 0 &&
    currentMetrics.count >= previousMetrics.count * 3
  ) {
    const isPositiveSurge = (currentMetrics.average ?? 0) >= 4;

    result.suggestedActions.push({
      type: "send_alert",
      data: {
        alertType: isPositiveSurge ? "review_surge_positive" : "review_surge",
        currentCount: currentMetrics.count,
        previousCount: previousMetrics.count,
        changePercent: Math.round(
          (currentMetrics.count / previousMetrics.count - 1) * 100,
        ),
        averageRating: currentMetrics.average?.toFixed(2),
      },
      reasoning: `Review volume increased by ${Math.round((currentMetrics.count / previousMetrics.count - 1) * 100)}% (${previousMetrics.count} → ${currentMetrics.count} reviews). ${isPositiveSurge ? "This is positive momentum!" : "Monitor for potential issues."}`,
      confidenceScore: 0.85,
    });
  }

  // Check for low rating period (average below 3.5 with enough samples)
  if (
    currentMetrics.average !== null &&
    currentMetrics.average < 3.5 &&
    currentMetrics.count >= 5
  ) {
    result.suggestedActions.push({
      type: "send_alert",
      data: {
        alertType: "low_rating_period",
        averageRating: currentMetrics.average.toFixed(2),
        reviewCount: currentMetrics.count,
        threshold: 3.5,
      },
      reasoning: `⚠️ تنبيه: التقييم المتوسط انخفض إلى ${currentMetrics.average.toFixed(2)} من 5 نجوم (بناءً على ${currentMetrics.count} مراجعة في الأسبوع الماضي). هذا أقل من المستوى الصحي المطلوب (3.5 نجوم). نوصي بمراجعة المراجعات الأخيرة لمعرفة سبب الانخفاض. عند الموافقة، سيتم إرسال إشعار بهذا التنبيه.`,
      confidenceScore: 0.88,
    });
  }

  return result;
}
