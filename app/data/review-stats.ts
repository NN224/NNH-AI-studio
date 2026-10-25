// app/data/review-stats.ts
// Data Access Layer for the Reviews tab side column (star distribution and top templates).

import { redirect } from "next/navigation";
import { and, asc, desc, eq, gt, isNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  googleAccounts,
  locations,
  profiles,
  reviews,
  reviewTemplates,
} from "@/lib/db/schema";
import { getCachedAuth } from "@/lib/auth";
import { isValidUUID } from "@/lib/utils/validation";

export interface LocationReviewStats {
  starCounts: Record<1 | 2 | 3 | 4 | 5, number>;
  topTemplates: Array<{
    id: string;
    name: string;
    usageCount: number;
  }>;
}

async function queryStarCounts(
  locationId: string,
): Promise<Record<1 | 2 | 3 | 4 | 5, number>> {
  const row = await db
    .select({
      star5: sql<number>`count(*) filter (where ${reviews.starRating} = 5)`,
      star4: sql<number>`count(*) filter (where ${reviews.starRating} = 4)`,
      star3: sql<number>`count(*) filter (where ${reviews.starRating} = 3)`,
      star2: sql<number>`count(*) filter (where ${reviews.starRating} = 2)`,
      star1: sql<number>`count(*) filter (where ${reviews.starRating} = 1)`,
    })
    .from(reviews)
    .where(eq(reviews.locationId, locationId))
    .then((rows) => rows[0] ?? null);

  return {
    5: Number(row?.star5 ?? 0),
    4: Number(row?.star4 ?? 0),
    3: Number(row?.star3 ?? 0),
    2: Number(row?.star2 ?? 0),
    1: Number(row?.star1 ?? 0),
  };
}

async function queryTopTemplates(
  userId: string,
  locationId: string,
): Promise<LocationReviewStats["topTemplates"]> {
  return db
    .select({
      id: reviewTemplates.id,
      name: reviewTemplates.name,
      usageCount: reviewTemplates.usageCount,
    })
    .from(reviewTemplates)
    .where(
      and(
        eq(reviewTemplates.profileId, userId),
        or(
          eq(reviewTemplates.locationId, locationId),
          isNull(reviewTemplates.locationId),
        ),
        eq(reviewTemplates.isActive, true),
        gt(reviewTemplates.usageCount, 0),
      ),
    )
    .orderBy(
      desc(reviewTemplates.usageCount),
      desc(reviewTemplates.lastUsedAt),
      asc(reviewTemplates.name),
    )
    .limit(3);
}

/**
 * Star distribution (5 down to 1) across all stored reviews for a location,
 * plus the three most used active reply templates available to this location.
 * Redirects to sign-in when signed out; null when the location is not the user's.
 */
export async function getLocationReviewStats(
  locationId: string,
): Promise<LocationReviewStats | null> {
  if (!isValidUUID(locationId)) {
    return null;
  }

  // 1. Enforce authentication
  const { userId, isAuthenticated } = await getCachedAuth();
  if (isAuthenticated !== true || userId === null) {
    redirect("/sign-in");
  }

  // 2. Enforce ownership chain
  const location = await db
    .select({ id: locations.id })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
    .where(and(eq(locations.id, locationId), eq(profiles.id, userId)))
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (location === null) {
    return null;
  }

  // 3. Load star distribution and most used reply templates in parallel
  const [starCounts, topTemplates] = await Promise.all([
    queryStarCounts(locationId),
    queryTopTemplates(userId, locationId),
  ]);

  return {
    starCounts,
    topTemplates,
  };
}
