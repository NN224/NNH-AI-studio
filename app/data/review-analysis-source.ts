// app/data/review-analysis-source.ts
// Data Access Layer for the "Review analysis" report: the most recent reviews with text (no
// reviewer names) and counts over every stored review of the location.
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import {
  REVIEW_ANALYSIS_LIMITS,
  type ReviewRow,
  type ReviewTotals,
} from "@/lib/assistant/reports/review-analysis";

interface ReviewAnalysisSource {
  rows: ReviewRow[];
  totals: ReviewTotals;
  /** The rating as stored on the location, or null when it has none. */
  rating: number | null;
}

const hasText = sql`btrim(coalesce(${reviews.comment}, '')) <> ''`;

async function loadTotals(locationId: string): Promise<ReviewTotals> {
  const star = (n: number) =>
    sql<number>`count(*) filter (where ${reviews.starRating} = ${n})::int`;
  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      withText: sql<number>`count(*) filter (where ${hasText})::int`,
      replied: sql<number>`count(*) filter (where ${reviews.isReplied})::int`,
      s1: star(1),
      s2: star(2),
      s3: star(3),
      s4: star(4),
      s5: star(5),
    })
    .from(reviews)
    .where(eq(reviews.locationId, locationId));
  const n = (value: number | undefined): number => Number(value ?? 0);
  return {
    total: n(row?.total),
    withText: n(row?.withText),
    replied: n(row?.replied),
    ratingCounts: {
      "1": n(row?.s1),
      "2": n(row?.s2),
      "3": n(row?.s3),
      "4": n(row?.s4),
      "5": n(row?.s5),
    },
  };
}

async function loadRecentRows(locationId: string): Promise<ReviewRow[]> {
  const rows = await db
    .select({
      starRating: reviews.starRating,
      comment: reviews.comment,
      reviewDate: reviews.reviewDate,
    })
    .from(reviews)
    .where(and(eq(reviews.locationId, locationId), hasText))
    .orderBy(desc(reviews.reviewDate))
    .limit(REVIEW_ANALYSIS_LIMITS.maxReviews);
  return rows.map((row) => ({ ...row, comment: row.comment ?? "" }));
}

/** Null when the location is not on an account of this user. */
export async function getReviewAnalysisSource(
  userId: string,
  locationId: string,
): Promise<ReviewAnalysisSource | null> {
  const [location] = await db
    .select({ rating: locations.averageRating })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(eq(locations.id, locationId), eq(googleAccounts.profileId, userId)),
    )
    .limit(1);
  if (location === undefined) return null;

  const [rows, totals] = await Promise.all([
    loadRecentRows(locationId),
    loadTotals(locationId),
  ]);
  const rating = parseFloat(location.rating ?? "");
  return { rows, totals, rating: rating > 0 ? rating : null };
}
