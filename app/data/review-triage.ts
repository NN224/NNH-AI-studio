// app/data/review-triage.ts
// Counts for the Reviews tab verdict and the star-only group (unreplied ratings with no comment).

import { and, desc, eq, isNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  googleAccounts,
  locations,
  reviews,
  reviewTemplates,
} from "@/lib/db/schema";
import { getCachedAuth } from "@/lib/auth";
import { isValidUUID } from "@/lib/utils/validation";
import { BULK_THANKS_MAX, pickThanksTemplate } from "@/lib/reviews/star-only";
import { starOnlyUnreplied } from "@/lib/reviews/star-only-sql";

export interface StarOnlyReview {
  id: string;
  reviewerName: string;
  starRating: number;
  createTime: string;
}

export interface ReviewTriage {
  unreplied: number;
  lowStarUnreplied: number;
  starOnly: {
    count: number;
    /** Star-only 1-2 star reviews: they stay in the list for a personal reply. */
    lowStarCount: number;
    breakdown: Record<3 | 4 | 5, number>;
    rows: StarOnlyReview[];
    defaultThanks: string | null;
  };
}

/** Null when signed out or the location is not the user's. */
export async function getReviewTriage(
  locationId: string,
  locale: string,
): Promise<ReviewTriage | null> {
  if (!isValidUUID(locationId)) return null;
  const { userId, isAuthenticated } = await getCachedAuth();
  if (isAuthenticated !== true || (userId ?? "").trim() === "") return null;
  const uid = userId as string;

  const owned = await db
    .select({ id: locations.id })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(and(eq(locations.id, locationId), eq(googleAccounts.profileId, uid)))
    .limit(1);
  if (owned.length === 0) return null;

  const [counts, rows, templates] = await Promise.all([
    db
      .select({
        unreplied: sql<number>`count(*) filter (where ${reviews.isReplied} is not true)`,
        lowStar: sql<number>`count(*) filter (where ${reviews.isReplied} is not true and ${reviews.starRating} <= 3)`,
        star3: sql<number>`count(*) filter (where ${starOnlyUnreplied} and ${reviews.starRating} = 3)`,
        star4: sql<number>`count(*) filter (where ${starOnlyUnreplied} and ${reviews.starRating} = 4)`,
        star5: sql<number>`count(*) filter (where ${starOnlyUnreplied} and ${reviews.starRating} = 5)`,
        lowStarOnly: sql<number>`count(*) filter (where ${reviews.isReplied} is not true and coalesce(btrim(${reviews.comment}), '') = '' and ${reviews.starRating} < 3)`,
      })
      .from(reviews)
      .where(eq(reviews.locationId, locationId))
      .then((r) => r[0]),
    db
      .select({
        id: reviews.id,
        reviewerName: reviews.reviewerName,
        starRating: reviews.starRating,
        reviewDate: reviews.reviewDate,
      })
      .from(reviews)
      .where(and(eq(reviews.locationId, locationId), starOnlyUnreplied))
      .orderBy(desc(reviews.reviewDate))
      .limit(BULK_THANKS_MAX),
    db
      .select({
        locationId: reviewTemplates.locationId,
        minRating: reviewTemplates.minRating,
        maxRating: reviewTemplates.maxRating,
        targetSentiment: reviewTemplates.targetSentiment,
        content: reviewTemplates.content,
      })
      .from(reviewTemplates)
      .where(
        and(
          eq(reviewTemplates.profileId, uid),
          eq(reviewTemplates.isActive, true),
          eq(reviewTemplates.isDefault, true),
          or(
            eq(reviewTemplates.locationId, locationId),
            isNull(reviewTemplates.locationId),
          ),
        ),
      ),
  ]);

  const breakdown = {
    3: Number(counts?.star3 ?? 0),
    4: Number(counts?.star4 ?? 0),
    5: Number(counts?.star5 ?? 0),
  };
  return {
    unreplied: Number(counts?.unreplied ?? 0),
    lowStarUnreplied: Number(counts?.lowStar ?? 0),
    starOnly: {
      count: breakdown[3] + breakdown[4] + breakdown[5],
      lowStarCount: Number(counts?.lowStarOnly ?? 0),
      breakdown,
      rows: rows.map((r) => ({
        id: r.id,
        reviewerName: r.reviewerName ?? "Anonymous",
        starRating: r.starRating ?? 5,
        createTime: r.reviewDate?.toISOString() ?? "",
      })),
      defaultThanks: pickThanksTemplate(templates, locationId, locale),
    },
  };
}
