// app/data/audit.ts
// Data Access Layer for the per-location audit report.

import { and, avg, count, eq, max, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/lib/db";
import {
  googleAccounts,
  locations,
  media,
  posts,
  reviews,
} from "@/lib/db/schema";
import { getCachedAuth } from "@/lib/auth/cached-auth";
import { isValidUUID } from "@/lib/utils/validation";
import {
  calculateProfileScore,
  type LocationData,
  type ProfileScoreResult,
} from "@/lib/profile/score-calculator";
import {
  buildActivitySignals,
  buildReviewSignals,
  summariseAudit,
  type AuditSignal,
  type AuditSummary,
} from "@/lib/audit/signals";

/**
 * One audit read for a location.
 *
 * The app already knew all of this — the profile score engine, the reply
 * backlog, how long since anything was posted — but every piece of it was
 * reachable only through the AI chat or scattered across tabs. This composes
 * them into the single answer the report needs: what is wrong here, ranked.
 *
 * Deliberately limited to the deterministic signals. The six SQL analytics
 * functions load separately, so a failure in any one of them cannot take the
 * whole report down with it.
 */

export interface LocationAudit {
  locationId: string;
  locationName: string;
  /** The existing 5-section completeness score, unchanged. */
  profileScore: ProfileScoreResult;
  activitySignals: AuditSignal[];
  reviewSignals: AuditSignal[];
  summary: AuditSummary;
}

export const getLocationAudit = cache(
  async (locationId: string): Promise<LocationAudit | null> => {
    if (!isValidUUID(locationId)) {
      return null;
    }

    const { userId, isAuthenticated } = await getCachedAuth();
    if (isAuthenticated !== true || (userId ?? "").trim() === "") {
      return null;
    }
    const uid = userId as string;

    // Ownership is enforced by the join, so a location belonging to another
    // account simply returns no row rather than leaking its existence.
    const locationRows = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
        primaryCategory: locations.primaryCategory,
        additionalCategories: locations.additionalCategories,
        phone: locations.phone,
        websiteUrl: locations.websiteUrl,
        description: locations.description,
        address: locations.address,
        latitude: locations.latitude,
        longitude: locations.longitude,
        serviceArea: locations.serviceArea,
        socialProfiles: locations.socialProfiles,
        metadata: locations.metadata,
        lastSyncAt: locations.lastSyncAt,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(eq(locations.id, locationId), eq(googleAccounts.profileId, uid)),
      )
      .limit(1);

    const location = locationRows[0];
    if (location === undefined) {
      return null;
    }

    const [postRows, photoRows, reviewRows] = await Promise.all([
      // publishedAt is null for posts pulled from Google that carry no publish
      // date, so fall back to when the sync first recorded them.
      //
      // mapWith borrows the column's decoder: a bare sql`...` aggregate has no
      // column type, so the driver returns text and any Date method on it
      // throws at runtime while the type annotation still claims a Date.
      db
        .select({
          lastAt:
            sql<Date | null>`MAX(COALESCE(${posts.publishedAt}, ${posts.createdAt}))`.mapWith(
              posts.createdAt,
            ),
        })
        .from(posts)
        .where(eq(posts.locationId, locationId)),
      db
        .select({ lastAt: max(media.createdAt) })
        .from(media)
        .where(eq(media.locationId, locationId)),
      db
        .select({
          total: count(),
          unreplied: count(
            sql`CASE WHEN ${reviews.isReplied} = false THEN 1 END`,
          ),
          negative: count(sql`CASE WHEN ${reviews.starRating} <= 2 THEN 1 END`),
          averageRating: avg(reviews.starRating),
        })
        .from(reviews)
        .where(eq(reviews.locationId, locationId)),
    ]);

    const reviewStats = reviewRows[0];
    const totalReviews = Number(reviewStats?.total ?? 0);
    const rawAverage = reviewStats?.averageRating;

    const activitySignals = buildActivitySignals({
      lastPostAt: postRows[0]?.lastAt ?? null,
      lastPhotoAt: photoRows[0]?.lastAt ?? null,
      lastSyncAt: location.lastSyncAt,
    });

    const reviewSignals = buildReviewSignals({
      totalReviews,
      unrepliedCount: Number(reviewStats?.unreplied ?? 0),
      negativeCount: Number(reviewStats?.negative ?? 0),
      averageRating:
        rawAverage === null || rawAverage === undefined
          ? null
          : Number(rawAverage),
    });

    // These four are jsonb, which Drizzle surfaces as `unknown`. The score
    // calculator already treats every field as optional and null-checks it, so
    // naming the expected shape here is the honest boundary cast.
    const profileScore = calculateProfileScore({
      locationName: location.locationName,
      primaryCategory: location.primaryCategory,
      additionalCategories:
        location.additionalCategories as LocationData["additionalCategories"],
      phone: location.phone,
      websiteUrl: location.websiteUrl,
      description: location.description,
      address: location.address as LocationData["address"],
      latitude: location.latitude,
      longitude: location.longitude,
      serviceArea: location.serviceArea,
      socialProfiles: location.socialProfiles as LocationData["socialProfiles"],
      metadata: location.metadata as LocationData["metadata"],
    });

    return {
      locationId: location.id,
      locationName: location.locationName,
      profileScore,
      activitySignals,
      reviewSignals,
      summary: summariseAudit([...activitySignals, ...reviewSignals]),
    };
  },
);
