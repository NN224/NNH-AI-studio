// app/data/overview-reasons.ts
// Data Access Layer for the Overview "How you're doing" metric explanations:
// real posting cadence and low-star review counts from stored tables.

import { redirect } from "next/navigation";
import { and, eq, isNotNull, lte, max, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  googleAccounts,
  locations,
  posts,
  profiles,
  reviews,
} from "@/lib/db/schema";
import { getCachedAuth } from "@/lib/auth";
import { logger } from "@/lib/logger";
import type { OverviewFacts } from "@/lib/overview/explain-metrics";
import { isValidUUID } from "@/lib/utils/validation";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toDaysSince(value: Date | string | null | undefined): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return Math.max(0, Math.floor((Date.now() - date.getTime()) / MS_PER_DAY));
}

async function queryPostFacts(locationId: string): Promise<{
  daysSinceLastPost: number | null;
  postsLast7: number;
  postsPrev7: number;
}> {
  const row = await db
    .select({
      lastPublishedAt: max(posts.publishedAt),
      postsLast7: sql<number>`count(*) filter (where ${posts.publishedAt} >= now() - interval '7 days')`,
      postsPrev7: sql<number>`count(*) filter (where ${posts.publishedAt} >= now() - interval '14 days' and ${posts.publishedAt} < now() - interval '7 days')`,
    })
    .from(posts)
    .where(
      and(
        eq(posts.locationId, locationId),
        isNotNull(posts.publishedAt),
        ne(posts.state, "REJECTED"),
      ),
    )
    .then((rows) => rows[0] ?? null);

  return {
    daysSinceLastPost: toDaysSince(row?.lastPublishedAt ?? null),
    postsLast7: Number(row?.postsLast7 ?? 0),
    postsPrev7: Number(row?.postsPrev7 ?? 0),
  };
}

async function queryReviewFacts(locationId: string): Promise<{
  newLowStarReviews7: number;
  unrepliedLowStar: number;
}> {
  const row = await db
    .select({
      newLowStarReviews7: sql<number>`count(*) filter (where ${reviews.reviewDate} >= now() - interval '7 days')`,
      unrepliedLowStar: sql<number>`count(*) filter (where ${reviews.isReplied} is not true)`,
    })
    .from(reviews)
    // Same "low-star" as the Reviews tab filter (1-3 stars), so both pages show one number.
    .where(and(eq(reviews.locationId, locationId), lte(reviews.starRating, 3)))
    .then((rows) => rows[0] ?? null);

  return {
    newLowStarReviews7: Number(row?.newLowStarReviews7 ?? 0),
    unrepliedLowStar: Number(row?.unrepliedLowStar ?? 0),
  };
}

/**
 * Loads real posting and low-star review facts for explaining 7-day metric drops
 * on the Overview tab. Redirects to sign-in when signed out; returns null when
 * the location does not belong to the signed-in user or a query fails.
 */
export async function getOverviewFacts(
  locationId: string,
): Promise<OverviewFacts | null> {
  if (!isValidUUID(locationId)) {
    return null;
  }

  // 1. Enforce authentication
  const { userId, isAuthenticated } = await getCachedAuth();
  if (isAuthenticated !== true || userId === null) {
    redirect("/sign-in");
  }

  try {
    // 2. Enforce ownership chain: locations -> googleAccounts -> profiles
    const location = await db
      .select({
        id: locations.id,
        phone: locations.phone,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
      .where(and(eq(locations.id, locationId), eq(profiles.id, userId)))
      .limit(1)
      .then((rows) => rows[0] ?? null);

    if (location === null) {
      return null;
    }

    // 3. Load post cadence and low-star review counts in parallel
    const [postFacts, reviewFacts] = await Promise.all([
      queryPostFacts(locationId),
      queryReviewFacts(locationId),
    ]);

    return {
      locationId: location.id,
      daysSinceLastPost: postFacts.daysSinceLastPost,
      postsLast7: postFacts.postsLast7,
      postsPrev7: postFacts.postsPrev7,
      newLowStarReviews7: reviewFacts.newLowStarReviews7,
      unrepliedLowStar: reviewFacts.unrepliedLowStar,
      hasPhone: (location.phone ?? "").trim() !== "",
    };
  } catch (error) {
    logger.error({
      action: "getOverviewFacts",
      locationId,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
