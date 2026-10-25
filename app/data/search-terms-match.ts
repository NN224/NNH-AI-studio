// app/data/search-terms-match.ts
// Data Access Layer for the Overview "What people search" card: last month's top
// search terms matched against the profile text. Null on any failure (card hides).

import { redirect } from "next/navigation";
import { and, desc, eq, isNotNull } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  googleAccounts,
  keywordPreferences,
  locations,
  posts,
  profiles,
} from "@/lib/db/schema";
import { getCachedAuth } from "@/lib/auth";
import { isValidUUID } from "@/lib/utils/validation";
import { getSearchKeywords } from "@/lib/google/performance-service";
import { logger } from "@/lib/logger";
import {
  matchSearchTerms,
  type MatchedSearchTerm,
} from "@/lib/overview/match-search-terms";

const TOP_TERMS = 5;
const RECENT_POSTS = 10;

function categoryNames(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((c: unknown) =>
    typeof c === "object" &&
    c !== null &&
    typeof (c as { displayName?: unknown }).displayName === "string"
      ? [(c as { displayName: string }).displayName]
      : [],
  );
}

/**
 * Top 5 search terms of the last full month with where each one already appears
 * in the profile. Redirects when signed out; null when not the user's location
 * or when Google data is unavailable.
 */
export async function getSearchTermsMatch(
  locationId: string,
): Promise<MatchedSearchTerm[] | null> {
  if (!isValidUUID(locationId)) return null;

  const { userId, isAuthenticated } = await getCachedAuth();
  if (isAuthenticated !== true || userId === null) {
    redirect("/sign-in");
  }

  try {
    const location = await db
      .select({
        description: locations.description,
        primaryCategory: locations.primaryCategory,
        additionalCategories: locations.additionalCategories,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
      .where(and(eq(locations.id, locationId), eq(profiles.id, userId)))
      .limit(1)
      .then((rows) => rows[0] ?? null);
    if (location === null) return null;

    const [keywords, prefs, recentPosts] = await Promise.all([
      getSearchKeywords(locationId),
      db
        .select({
          hidden: keywordPreferences.hiddenKeywords,
          overrides: keywordPreferences.tagOverrides,
        })
        .from(keywordPreferences)
        .where(eq(keywordPreferences.locationId, locationId))
        .limit(1)
        .then((rows) => rows[0] ?? null),
      db
        .select({ summary: posts.summary })
        .from(posts)
        .where(
          and(eq(posts.locationId, locationId), isNotNull(posts.publishedAt)),
        )
        .orderBy(desc(posts.publishedAt))
        .limit(RECENT_POSTS),
    ]);

    if (
      keywords.success !== true ||
      keywords.data === undefined ||
      keywords.data === null
    ) {
      return null;
    }

    const hidden = new Set((prefs?.hidden ?? []).map((k) => k.toLowerCase()));
    const kept = keywords.data.keywords
      .filter((k) => {
        const key = k.keyword.toLowerCase();
        const tag = prefs?.overrides[key] ?? k.relevance;
        // Competitor names are never advice to add to the profile.
        return !hidden.has(key) && tag !== "irrelevant" && tag !== "competitor";
      })
      .slice(0, TOP_TERMS);

    return matchSearchTerms(kept, {
      description: location.description,
      categories: [
        ...(location.primaryCategory !== null
          ? [location.primaryCategory]
          : []),
        ...categoryNames(location.additionalCategories),
      ],
      postTexts: recentPosts.map((p) => p.summary),
    });
  } catch (error) {
    logger.error({
      action: "getSearchTermsMatch",
      locationId,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
