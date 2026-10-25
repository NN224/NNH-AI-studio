// app/data/media.ts
// Data Access Layer for a location's photo gallery (the Photos section of the Profile tab).

import { redirect } from "next/navigation";
import {
  and,
  desc,
  eq,
  isNotNull,
  isNull,
  ne,
  notInArray,
  or,
} from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations, media, profiles } from "@/lib/db/schema";
import { getCachedAuth } from "@/lib/auth";

export interface MediaRow {
  id: string;
  googleMediaId: string;
  googleUrl: string;
  category: string | null;
  mediaFormat: string | null;
  description: string | null;
  createdAt: string;
}

/**
 * Up to 200 gallery photos for a location the current user owns, newest first.
 * Logo, cover and profile images are excluded (they live in the branding block).
 * Redirects to sign-in when signed out; null when the location is not the user's.
 */
export async function getLocationMedia(
  locationId: string,
): Promise<MediaRow[] | null> {
  // 1. Enforce authentication
  const { userId, isAuthenticated } = await getCachedAuth();
  if (!isAuthenticated || userId === null) {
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

  if (!location) {
    return null;
  }

  // 3. Load media rows with a non-empty googleUrl, excluding LOGO, COVER, PROFILE
  const mediaRows = await db
    .select({
      id: media.id,
      googleMediaId: media.googleMediaId,
      googleUrl: media.googleUrl,
      category: media.category,
      mediaFormat: media.mediaFormat,
      description: media.description,
      createdAt: media.createdAt,
    })
    .from(media)
    .where(
      and(
        eq(media.locationId, locationId),
        isNotNull(media.googleUrl),
        ne(media.googleUrl, ""),
        or(
          isNull(media.category),
          notInArray(media.category, ["LOGO", "COVER", "PROFILE"]),
        ),
      ),
    )
    .orderBy(desc(media.createdAt))
    .limit(200);

  return mediaRows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
  }));
}
