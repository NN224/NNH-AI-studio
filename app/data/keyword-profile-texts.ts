// app/data/keyword-profile-texts.ts
// Data Access Layer: the profile texts search terms are matched against (description and
// recent posts). Categories come with the page. Empty when the location is not the user's.

import { and, desc, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations, posts } from "@/lib/db/schema";
import { getCachedAuth } from "@/lib/auth";
import { isValidUUID } from "@/lib/utils/validation";

const RECENT_POSTS = 30;

export interface KeywordProfileTexts {
  description: string | null;
  postTexts: string[];
}

export async function getKeywordProfileTexts(
  locationId: string,
): Promise<KeywordProfileTexts> {
  const empty = { description: null, postTexts: [] };
  if (!isValidUUID(locationId)) return empty;
  const { userId, isAuthenticated } = await getCachedAuth();
  if (isAuthenticated !== true || userId === null) return empty;

  const owned = await db
    .select({ description: locations.description })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(eq(locations.id, locationId), eq(googleAccounts.profileId, userId)),
    )
    .limit(1)
    .then((rows) => rows[0] ?? null);
  if (owned === null) return empty;

  const recent = await db
    .select({ summary: posts.summary })
    .from(posts)
    .where(and(eq(posts.locationId, locationId), ne(posts.state, "REJECTED")))
    .orderBy(desc(posts.createdAt))
    .limit(RECENT_POSTS);

  return {
    description: owned.description,
    postTexts: recent.map((row) => row.summary),
  };
}
