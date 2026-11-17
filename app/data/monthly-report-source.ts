// app/data/monthly-report-source.ts
// Data Access Layer for the "Monthly report": Google's performance for two whole calendar months,
// reviews and posts from our database by their own dates, and the month's search terms. A source
// that fails becomes null and only its section is left out. Ownership is checked by getLocation.
import { and, eq, isNotNull, lt, gte, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { keywordPreferences, posts, reviews } from "@/lib/db/schema";
import { logger } from "@/lib/logger";
import { getLocation } from "@/app/data/locations";
import {
  getLocationPerformance,
  getSearchKeywords,
} from "@/lib/google/performance-service";
import {
  monthlyReportMonths,
  type MonthlyReportFacts,
  type PerformanceMonth,
  type ReportMonth,
  type ReviewMonth,
} from "@/lib/assistant/reports/monthly-report";

type Months = ReturnType<typeof monthlyReportMonths>;

function settle<T>(
  promise: Promise<T>,
  source: string,
  locationId: string,
): Promise<T | null> {
  return promise.catch((error: unknown) => {
    logger.warn({
      action: "monthlyReportFacts",
      source,
      locationId,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  });
}

// The month's calendar days, as the Performance tab asks Google for a custom range.
async function loadPerformance(
  locationId: string,
  month: ReportMonth,
): Promise<PerformanceMonth> {
  const result = await getLocationPerformance(
    locationId,
    new Date(`${month.firstDay}T00:00:00.000Z`),
    new Date(`${month.lastDay}T00:00:00.000Z`),
  );
  if (!result.success || result.data === undefined) {
    throw new Error(result.error ?? "performance not loaded");
  }
  const { views, actions, lastCompleteDate } = result.data;
  return {
    through: lastCompleteDate ?? null,
    views: views.total,
    viewsSearch: views.search_desktop + views.search_mobile,
    viewsMaps: views.maps_desktop + views.maps_mobile,
    calls: actions.calls,
    directions: actions.directions,
    website: actions.website,
    bookings: actions.bookings,
  };
}

// review_date and published_at are UTC timestamps without zone; ISO instants compare as UTC.
const within = (
  column: typeof reviews.reviewDate | typeof posts.publishedAt,
  month: ReportMonth,
) =>
  sql`${column} >= ${month.start.toISOString()}::timestamp and ${column} < ${month.end.toISOString()}::timestamp`;

function reviewStats(month: ReportMonth) {
  const inMonth = within(reviews.reviewDate, month);
  return {
    count: sql<number>`count(*) filter (where ${inMonth})::int`,
    average: sql<
      string | null
    >`avg(${reviews.starRating}) filter (where ${inMonth})`,
    replied: sql<number>`count(*) filter (where ${inMonth} and ${reviews.isReplied})::int`,
    // The app's low-star rule (1 to 3 stars).
    lowStar: sql<number>`count(*) filter (where ${inMonth} and ${reviews.starRating} <= 3)::int`,
  };
}

const toReviewMonth = (
  row:
    | {
        count: number;
        average: string | null;
        replied: number;
        lowStar: number;
      }
    | undefined,
): ReviewMonth => ({
  count: Number(row?.count ?? 0),
  average:
    row?.average === null || row?.average === undefined
      ? null
      : Number(row.average),
  replied: Number(row?.replied ?? 0),
  lowStar: Number(row?.lowStar ?? 0),
});

async function loadReviews(
  locationId: string,
  months: Months,
): Promise<{ current: ReviewMonth; previous: ReviewMonth }> {
  const [row] = await db
    .select({
      current: reviewStats(months.current),
      previous: reviewStats(months.previous),
    })
    .from(reviews)
    .where(
      and(
        eq(reviews.locationId, locationId),
        gte(reviews.reviewDate, months.previous.start),
        lt(reviews.reviewDate, months.current.end),
      ),
    );
  return {
    current: toReviewMonth(row?.current),
    previous: toReviewMonth(row?.previous),
  };
}

// Published posts as the Overview counts them: a published date and not rejected.
async function loadPosts(
  locationId: string,
  months: Months,
): Promise<{ current: number; previous: number }> {
  const [row] = await db
    .select({
      current: sql<number>`count(*) filter (where ${within(posts.publishedAt, months.current)})::int`,
      previous: sql<number>`count(*) filter (where ${within(posts.publishedAt, months.previous)})::int`,
    })
    .from(posts)
    .where(
      and(
        eq(posts.locationId, locationId),
        isNotNull(posts.publishedAt),
        ne(posts.state, "REJECTED"),
      ),
    );
  return {
    current: Number(row?.current ?? 0),
    previous: Number(row?.previous ?? 0),
  };
}

async function loadSearchTerms(
  locationId: string,
  month: ReportMonth,
): Promise<NonNullable<MonthlyReportFacts["searchTerms"]>> {
  const [year, m] = month.month.split("-").map(Number);
  const [result, prefs] = await Promise.all([
    // Never throws; a failed month is { success: false }.
    getSearchKeywords(locationId, year, m),
    db
      .select({ hidden: keywordPreferences.hiddenKeywords })
      .from(keywordPreferences)
      .where(eq(keywordPreferences.locationId, locationId))
      .limit(1),
  ]);
  if (!result.success) throw new Error(result.error ?? "terms not loaded");
  return {
    keywords: (result.data?.keywords ?? []).map((k) => ({
      keyword: k.keyword,
      impressions: k.impressions,
      isBelowThreshold: k.isBelowThreshold,
    })),
    hidden: prefs[0]?.hidden ?? [],
  };
}

function standing(location: {
  averageRating: string | null;
  totalReviewCount: number | null;
}): { rating: number | null; total: number } {
  const rating = parseFloat(location.averageRating ?? "");
  return {
    rating: rating > 0 ? rating : null,
    total: Number(location.totalReviewCount ?? 0),
  };
}

/** Null only when the location is not the signed-in user's. */
export async function getMonthlyReportFacts(
  locationId: string,
  now: Date = new Date(),
): Promise<MonthlyReportFacts | null> {
  const location = await getLocation(locationId);
  if (location === null) return null;
  const months = monthlyReportMonths(now);
  const run = <T>(promise: Promise<T>, source: string): Promise<T | null> =>
    settle(promise, source, locationId);

  const [current, previous, reviewMonths, postCounts, searchTerms] =
    await Promise.all([
      run(loadPerformance(locationId, months.current), "performance"),
      run(loadPerformance(locationId, months.previous), "performance_previous"),
      run(loadReviews(locationId, months), "reviews"),
      run(loadPosts(locationId, months), "posts"),
      run(loadSearchTerms(locationId, months.current), "search_terms"),
    ]);

  return {
    venue: location.locationName,
    month: months.current.month,
    previousMonth: months.previous.month,
    performance: current === null ? null : { current, previous },
    reviews:
      reviewMonths === null ? null : { ...reviewMonths, ...standing(location) },
    posts: postCounts,
    searchTerms,
  };
}
