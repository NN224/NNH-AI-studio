// lib/analytics/stats.ts
import { eq, sql, and, gte, lt, count, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { reviews, locations, googleAccounts } from "@/lib/db/schema";

interface ReviewStats {
  totalReviews: number;
  previousMonthReviews: number;
  averageRating: number;
  previousMonthAverageRating: number;
  repliedCount: number;
  unrepliedCount: number;
}

interface RatingDistribution {
  rating: number;
  count: number;
}

interface DailyReviewCount {
  date: string;
  count: number;
}

/**
 * Get the start of a month
 */
function getMonthStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

/**
 * Get the start of the previous month
 */
function getPreviousMonthStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() - 1, 1);
}

/**
 * Get location IDs for a user
 */
async function getUserLocationIds(userId: string): Promise<string[]> {
  const googleAccount = await db
    .select({ id: googleAccounts.id })
    .from(googleAccounts)
    .where(eq(googleAccounts.profileId, userId))
    .limit(1);

  if (googleAccount.length === 0) {
    return [];
  }

  const userLocations = await db
    .select({ id: locations.id })
    .from(locations)
    .where(eq(locations.accountId, googleAccount[0].id));

  return userLocations.map((l) => l.id);
}

/**
 * Get comprehensive review statistics for a user
 */
export async function getReviewStats(userId: string): Promise<ReviewStats> {
  const defaultStats: ReviewStats = {
    totalReviews: 0,
    previousMonthReviews: 0,
    averageRating: 0,
    previousMonthAverageRating: 0,
    repliedCount: 0,
    unrepliedCount: 0,
  };

  try {
    const locationIds = await getUserLocationIds(userId);

    if (locationIds.length === 0) {
      return defaultStats;
    }

    const now = new Date();
    const currentMonthStart = getMonthStart(now);
    const previousMonthStart = getPreviousMonthStart(now);

    // Build location filter - for single location, use eq; for multiple, use inArray
    const locationFilter =
      locationIds.length === 1
        ? eq(reviews.locationId, locationIds[0])
        : inArray(reviews.locationId, locationIds);

    // Current month stats
    const currentMonthStats = await db
      .select({
        count: count(),
        avgRating: sql<number>`COALESCE(AVG(${reviews.starRating}), 0)`,
        repliedCount: sql<number>`SUM(CASE WHEN ${reviews.isReplied} = true THEN 1 ELSE 0 END)`,
      })
      .from(reviews)
      .where(
        and(
          locationFilter,
          gte(reviews.reviewDate, currentMonthStart)
        )
      );

    // Previous month stats
    const previousMonthStats = await db
      .select({
        count: count(),
        avgRating: sql<number>`COALESCE(AVG(${reviews.starRating}), 0)`,
      })
      .from(reviews)
      .where(
        and(
          locationFilter,
          gte(reviews.reviewDate, previousMonthStart),
          lt(reviews.reviewDate, currentMonthStart)
        )
      );

    // All-time stats for totals
    const allTimeStats = await db
      .select({
        count: count(),
        avgRating: sql<number>`COALESCE(AVG(${reviews.starRating}), 0)`,
        repliedCount: sql<number>`SUM(CASE WHEN ${reviews.isReplied} = true THEN 1 ELSE 0 END)`,
      })
      .from(reviews)
      .where(locationFilter);

    const _currentMonth = currentMonthStats[0];
    const previous = previousMonthStats[0];
    const allTime = allTimeStats[0];

    return {
      totalReviews: Number(allTime?.count ?? 0),
      previousMonthReviews: Number(previous?.count ?? 0),
      averageRating: Number(allTime?.avgRating ?? 0),
      previousMonthAverageRating: Number(previous?.avgRating ?? 0),
      repliedCount: Number(allTime?.repliedCount ?? 0),
      unrepliedCount: Number(allTime?.count ?? 0) - Number(allTime?.repliedCount ?? 0),
    };
  } catch (error) {
    console.error("[getReviewStats] Error fetching stats:", error);
    return defaultStats;
  }
}

/**
 * Get rating distribution (count of each star rating)
 */
export async function getRatingDistribution(
  userId: string
): Promise<RatingDistribution[]> {
  const locationIds = await getUserLocationIds(userId);

  if (locationIds.length === 0) {
    return [1, 2, 3, 4, 5].map((rating) => ({ rating, count: 0 }));
  }

  const locationFilter =
    locationIds.length === 1
      ? eq(reviews.locationId, locationIds[0])
      : inArray(reviews.locationId, locationIds);

  const distribution = await db
    .select({
      rating: reviews.starRating,
      count: count(),
    })
    .from(reviews)
    .where(locationFilter)
    .groupBy(reviews.starRating)
    .orderBy(reviews.starRating);

  // Ensure all ratings 1-5 are represented
  const ratingMap = new Map(distribution.map((d) => [d.rating, Number(d.count)]));
  
  return [1, 2, 3, 4, 5].map((rating) => ({
    rating,
    count: ratingMap.get(rating) ?? 0,
  }));
}

/**
 * Get daily review counts for the last N days
 */
export async function getDailyReviewCounts(
  userId: string,
  days: number = 30
): Promise<DailyReviewCount[]> {
  const locationIds = await getUserLocationIds(userId);

  if (locationIds.length === 0) {
    return generateEmptyDailyData(days);
  }

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  const locationFilter =
    locationIds.length === 1
      ? eq(reviews.locationId, locationIds[0])
      : inArray(reviews.locationId, locationIds);

  const dailyCounts = await db
    .select({
      date: sql<string>`DATE(${reviews.reviewDate})`,
      count: count(),
    })
    .from(reviews)
    .where(
      and(
        locationFilter,
        gte(reviews.reviewDate, startDate)
      )
    )
    .groupBy(sql`DATE(${reviews.reviewDate})`)
    .orderBy(sql`DATE(${reviews.reviewDate})`);

  // Create a map of existing data
  const countMap = new Map(
    dailyCounts.map((d) => [d.date, Number(d.count)])
  );

  // Generate all dates in range with counts
  const result: DailyReviewCount[] = [];
  const currentDate = new Date(startDate);
  const today = new Date();

  while (currentDate <= today) {
    const dateStr = currentDate.toISOString().split("T")[0];
    result.push({
      date: dateStr,
      count: countMap.get(dateStr) ?? 0,
    });
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return result;
}

/**
 * Generate empty daily data for charts
 */
function generateEmptyDailyData(days: number): DailyReviewCount[] {
  const result: DailyReviewCount[] = [];
  const currentDate = new Date();
  currentDate.setDate(currentDate.getDate() - days);

  for (let i = 0; i <= days; i++) {
    result.push({
      date: currentDate.toISOString().split("T")[0],
      count: 0,
    });
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return result;
}

/**
 * Calculate percentage change between two values
 */
export function calculatePercentageChange(
  current: number,
  previous: number
): number {
  if (previous === 0) {
    return current > 0 ? 100 : 0;
  }
  return ((current - previous) / previous) * 100;
}

/**
 * Format percentage change for display
 */
export function formatTrend(change: number): {
  text: string;
  isPositive: boolean;
  isNeutral: boolean;
} {
  if (change === 0) {
    return { text: "No change", isPositive: false, isNeutral: true };
  }

  const isPositive = change > 0;
  const absChange = Math.abs(change).toFixed(1);
  const text = `${isPositive ? "+" : "-"}${absChange}%`;

  return { text, isPositive, isNeutral: false };
}
