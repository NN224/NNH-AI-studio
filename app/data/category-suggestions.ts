// app/data/category-suggestions.ts
// Data Access Layer for the "additional categories worth adding" suggestions on the Profile tab.
// Ownership is checked by getLocation; the ranking itself is pure (lib/profile/category-suggestions.ts).

import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  googleCategories,
  keywordPreferences,
  locations,
} from "@/lib/db/schema";
import { getLocation } from "@/app/data/locations";
import { getSearchKeywords } from "@/lib/google/performance-service";
import { logError } from "@/lib/logger";
import {
  suggestCategories,
  type CategorySuggestion,
} from "@/lib/profile/category-suggestions";

const KEYWORDS_TIMEOUT_MS = 4000;

/** Last month's search terms; empty when Google is slow, expired or has none. */
async function loadKeywords(
  locationId: string,
): Promise<Array<{ keyword: string; relevance?: string }>> {
  const timeout = new Promise<null>((resolve) =>
    setTimeout(() => resolve(null), KEYWORDS_TIMEOUT_MS),
  );
  try {
    const result = await Promise.race([getSearchKeywords(locationId), timeout]);
    return result?.success === true ? (result.data?.keywords ?? []) : [];
  } catch (error) {
    logError("Category suggestions: search terms failed:", error);
    return [];
  }
}

/** Empty when the location is not the signed-in user's or nothing honest can be suggested. */
export async function getCategorySuggestions(
  locationId: string,
): Promise<CategorySuggestion[]> {
  const location = await getLocation(locationId);
  if (location === null) return [];
  const [attrRows, catalogue, prefRows, keywords] = await Promise.all([
    db
      .select({ attributes: locations.attributes })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1),
    db
      .select({
        name: googleCategories.name,
        displayName: googleCategories.displayName,
      })
      .from(googleCategories)
      .where(eq(googleCategories.languageCode, "en")),
    db
      .select({
        hiddenKeywords: keywordPreferences.hiddenKeywords,
        tagOverrides: keywordPreferences.tagOverrides,
      })
      .from(keywordPreferences)
      .where(eq(keywordPreferences.locationId, locationId))
      .limit(1),
    loadKeywords(locationId),
  ]);
  const current = (location.additionalCategories ?? []) as Array<{
    categoryId?: string;
  }>;
  const rawAttributes = attrRows[0]?.attributes;
  return suggestCategories({
    primaryCategoryId: location.primaryCategoryId,
    currentCategoryIds: current.map((c) => c.categoryId ?? ""),
    catalogue,
    keywords,
    hiddenKeywords: prefRows[0]?.hiddenKeywords ?? [],
    tagOverrides: prefRows[0]?.tagOverrides ?? {},
    attributes: Array.isArray(rawAttributes) ? rawAttributes : null,
  });
}
