import { cache } from "react";
import { db } from "@/lib/db";
import {
  posts,
  locations,
  googleAccounts,
  media,
  suggestedPosts,
} from "@/lib/db/schema";
import { eq, and, desc, isNotNull, or, isNull, gte, sql } from "drizzle-orm";
import { getCachedAuth } from "@/lib/auth";
import { isValidUUID } from "@/lib/utils/validation";

// ============================================================================
// Types
// ============================================================================

export interface LocationPostDisplayItem {
  id: string;
  summary: string;
  state: "LIVE" | "SCHEDULED" | "EXPIRED" | "REJECTED" | "PROCESSING";
  topicType: "STANDARD" | "EVENT" | "OFFER";
  searchUrl: string | null;
  callToAction: {
    actionType: string;
    url?: string;
  } | null;
  event: {
    title: string;
    startDate: string;
    startTime?: string;
    endDate?: string;
    endTime?: string;
  } | null;
  offer: {
    couponCode?: string;
    redeemOnlineUrl?: string;
    termsConditions?: string;
  } | null;
  imageUrl: string | null;
  publishedAt: string | null;
  createdAt: string;
}

export interface PostImageChoice {
  id: string;
  googleUrl: string;
  description: string | null;
  category: string | null;
}

export interface PendingSuggestionItem {
  id: string;
  content: string;
  createdAt: string;
}

// ============================================================================
// Helper: Verify Location Ownership
// ============================================================================

async function verifyUserLocation(locationId: string): Promise<boolean> {
  if (!isValidUUID(locationId)) {
    return false;
  }

  const { userId, isAuthenticated } = await getCachedAuth();
  if (isAuthenticated !== true || (userId ?? "").trim() === "") {
    return false;
  }

  const locationRows = await db
    .select({ id: locations.id })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(
        eq(locations.id, locationId),
        eq(googleAccounts.profileId, userId as string),
      ),
    )
    .limit(1);

  return locationRows.length > 0;
}

// ============================================================================
// Data Access Layer
// ============================================================================

/**
 * Get up to 100 newest posts for a location (display columns only)
 */
export const getLocationPosts = cache(
  async (locationId: string): Promise<LocationPostDisplayItem[]> => {
    const isAuthorized = await verifyUserLocation(locationId);
    if (!isAuthorized) {
      return [];
    }

    const rows = await db
      .select({
        id: posts.id,
        summary: posts.summary,
        state: posts.state,
        topicType: posts.topicType,
        searchUrl: posts.searchUrl,
        callToAction: posts.callToAction,
        event: posts.event,
        offer: posts.offer,
        mediaItems: posts.mediaItems,
        publishedAt: posts.publishedAt,
        createdAt: posts.createdAt,
      })
      .from(posts)
      .where(eq(posts.locationId, locationId))
      .orderBy(desc(sql`COALESCE(${posts.publishedAt}, ${posts.createdAt})`))
      .limit(100);

    return rows.map((row) => {
      const firstMedia =
        Array.isArray(row.mediaItems) && row.mediaItems.length > 0
          ? row.mediaItems[0]
          : null;

      const topicType: "STANDARD" | "EVENT" | "OFFER" =
        row.topicType === "EVENT"
          ? "EVENT"
          : row.topicType === "OFFER"
            ? "OFFER"
            : "STANDARD";

      const event =
        row.event && row.event.schedule
          ? {
              title: row.event.title,
              startDate: row.event.schedule.startDate,
              ...(row.event.schedule.startTime
                ? { startTime: row.event.schedule.startTime }
                : {}),
              ...(row.event.schedule.endDate
                ? { endDate: row.event.schedule.endDate }
                : {}),
              ...(row.event.schedule.endTime
                ? { endTime: row.event.schedule.endTime }
                : {}),
            }
          : null;

      const offer = row.offer
        ? {
            ...(row.offer.couponCode
              ? { couponCode: row.offer.couponCode }
              : {}),
            ...(row.offer.redeemOnlineUrl
              ? { redeemOnlineUrl: row.offer.redeemOnlineUrl }
              : {}),
            ...(row.offer.termsConditions
              ? { termsConditions: row.offer.termsConditions }
              : {}),
          }
        : null;

      return {
        id: row.id,
        summary: row.summary,
        state: row.state,
        topicType,
        searchUrl: row.searchUrl ?? null,
        callToAction: row.callToAction ?? null,
        event,
        offer,
        imageUrl: firstMedia?.googleUrl ?? null,
        publishedAt: row.publishedAt?.toISOString() ?? null,
        createdAt: row.createdAt.toISOString(),
      };
    });
  },
);

/**
 * Get up to 30 newest Google photos from media table with non-null googleUrl
 */
export const getPostImageChoices = cache(
  async (locationId: string): Promise<PostImageChoice[]> => {
    const isAuthorized = await verifyUserLocation(locationId);
    if (!isAuthorized) {
      return [];
    }

    const rows = await db
      .select({
        id: media.id,
        googleUrl: media.googleUrl,
        description: media.description,
        category: media.category,
      })
      .from(media)
      .where(
        and(
          eq(media.locationId, locationId),
          isNotNull(media.googleUrl),
          or(eq(media.mediaFormat, "PHOTO"), isNull(media.mediaFormat)),
        ),
      )
      .orderBy(desc(media.createdAt))
      .limit(30);

    return rows.map((row) => ({
      id: row.id,
      googleUrl: row.googleUrl,
      description: row.description ?? null,
      category: row.category ?? null,
    }));
  },
);

/**
 * Get pending suggested_posts from the last 14 days (max 5), text only
 */
export const getPendingSuggestions = cache(
  async (
    locationId: string,
    includeId?: string,
  ): Promise<PendingSuggestionItem[]> => {
    const isAuthorized = await verifyUserLocation(locationId);
    if (!isAuthorized) {
      return [];
    }

    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

    const rows = await db
      .select({
        id: suggestedPosts.id,
        content: suggestedPosts.content,
        createdAt: suggestedPosts.createdAt,
      })
      .from(suggestedPosts)
      .where(
        and(
          eq(suggestedPosts.locationId, locationId),
          eq(suggestedPosts.status, "pending"),
          gte(suggestedPosts.createdAt, fourteenDaysAgo),
        ),
      )
      .orderBy(desc(suggestedPosts.createdAt))
      .limit(5);

    // "Open in Posts" from Overview may point at a suggestion outside the
    // latest five; load it so the composer can still prefill.
    const needsExtra =
      includeId !== undefined && !rows.some((row) => row.id === includeId);
    const extra = needsExtra
      ? await db
          .select({
            id: suggestedPosts.id,
            content: suggestedPosts.content,
            createdAt: suggestedPosts.createdAt,
          })
          .from(suggestedPosts)
          .where(
            and(
              eq(suggestedPosts.id, includeId),
              eq(suggestedPosts.locationId, locationId),
              eq(suggestedPosts.status, "pending"),
            ),
          )
          .limit(1)
      : [];

    return [...extra, ...rows].map((row) => ({
      id: row.id,
      content: row.content,
      createdAt: row.createdAt.toISOString(),
    }));
  },
);
