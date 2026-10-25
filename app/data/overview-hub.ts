// app/data/overview-hub.ts
// Data Access Layer for the Overview summary hub: unreplied total, the newest ready post
// suggestion with a picture, and the location's cover / logo photos.

import { redirect } from "next/navigation";
import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  googleAccounts,
  locations,
  media,
  profiles,
  reviews,
  suggestedPosts,
} from "@/lib/db/schema";
import { getCachedAuth } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { isValidUUID } from "@/lib/utils/validation";

export interface OverviewHubData {
  unreplied: number;
  suggestion: {
    id: string;
    content: string;
    imageUrl: string | null;
    /** True when the picture is one of the location's own photos, not part of the suggestion. */
    imageFromPhotos: boolean;
  } | null;
  coverUrl: string | null;
  logoUrl: string | null;
}

interface MediaRow {
  category: string | null;
  url: string;
}

const POST_PHOTO_CATEGORIES = ["INTERIOR", "EXTERIOR", "ADDITIONAL", "COVER"];

function pickByCategory(rows: MediaRow[], category: string): string | null {
  return rows.find((r) => r.category === category)?.url ?? null;
}

function pickPostPhoto(rows: MediaRow[]): string | null {
  for (const category of POST_PHOTO_CATEGORIES) {
    const url = pickByCategory(rows, category);
    if (url !== null) return url;
  }
  return null;
}

/**
 * Loads what the hub cards need beyond the shared overview facts. Redirects to
 * sign-in when signed out; null when the location is not the user's or a query fails.
 */
export async function getOverviewHubData(
  locationId: string,
): Promise<OverviewHubData | null> {
  if (!isValidUUID(locationId)) {
    return null;
  }

  const { userId, isAuthenticated } = await getCachedAuth();
  if (isAuthenticated !== true || userId === null) {
    redirect("/sign-in");
  }

  try {
    const owned = await db
      .select({ id: locations.id })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
      .where(and(eq(locations.id, locationId), eq(profiles.id, userId)))
      .limit(1)
      .then((rows) => rows[0] ?? null);

    if (owned === null) {
      return null;
    }

    const [unrepliedRow, suggestionRow, mediaRows] = await Promise.all([
      db
        .select({ n: sql<number>`count(*)` })
        .from(reviews)
        .where(
          and(eq(reviews.locationId, locationId), eq(reviews.isReplied, false)),
        )
        .then((rows) => rows[0] ?? null),
      db
        .select({
          id: suggestedPosts.id,
          content: suggestedPosts.content,
          imageUrl: suggestedPosts.imageUrl,
        })
        .from(suggestedPosts)
        .where(
          and(
            eq(suggestedPosts.locationId, locationId),
            eq(suggestedPosts.status, "pending"),
          ),
        )
        .orderBy(desc(suggestedPosts.createdAt))
        .limit(1)
        .then((rows) => rows[0] ?? null),
      db
        .select({
          category: media.category,
          supabaseUrl: media.supabaseUrl,
          googleUrl: media.googleUrl,
        })
        .from(media)
        .where(
          and(
            eq(media.locationId, locationId),
            eq(media.mediaFormat, "PHOTO"),
            isNotNull(media.googleUrl),
          ),
        )
        .orderBy(desc(media.createdAt))
        .limit(60)
        .then((rows) =>
          rows.map((r) => ({
            category: r.category,
            url: r.supabaseUrl ?? r.googleUrl,
          })),
        ),
    ]);

    return {
      unreplied: Number(unrepliedRow?.n ?? 0),
      suggestion:
        suggestionRow === null
          ? null
          : {
              id: suggestionRow.id,
              content: suggestionRow.content,
              imageUrl: suggestionRow.imageUrl ?? pickPostPhoto(mediaRows),
              imageFromPhotos: suggestionRow.imageUrl === null,
            },
      coverUrl: pickByCategory(mediaRows, "COVER"),
      logoUrl: pickByCategory(mediaRows, "LOGO"),
    };
  } catch (error) {
    logger.error({
      action: "getOverviewHubData",
      locationId,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
