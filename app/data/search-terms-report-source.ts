// app/data/search-terms-report-source.ts
// Data Access Layer for the "Search terms guests use" report: Google's search terms for the last
// three full months, each month loaded on its own, with the Performance tab's hidden terms, tags
// and profile texts. Ownership is checked by getLocation.
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { keywordPreferences } from "@/lib/db/schema";
import { getLocation, type LocationDetail } from "@/app/data/locations";
import { getKeywordProfileTexts } from "@/app/data/keyword-profile-texts";
import { categoryTexts } from "@/app/data/audit-report-facts";
// The tab's own tag rule (user override, then the venue's name, then category and name match).
import {
  addressPlaces,
  resolveEffectiveRelevance,
} from "@/lib/insights/keyword-relevance";
import { getSearchKeywords } from "@/lib/google/performance-service";
import type { SearchKeywordsResult } from "@/lib/google/types/performance";
import {
  buildSearchTerms,
  lastFullMonths,
  SEARCH_TERMS_LIMITS,
  type SearchTermsInput,
} from "@/lib/assistant/reports/search-terms";
import type { SearchTermsReportContent } from "@/lib/assistant/reports/types";

type SearchTermsSource =
  | { status: "ok"; content: SearchTermsReportContent }
  /** failed: at least one month errored and none had terms; empty: Google has none to show. */
  | { status: "failed" | "empty" };

type Overrides = Parameters<typeof resolveEffectiveRelevance>[3];

function toMonths(
  data: readonly SearchKeywordsResult[],
  location: LocationDetail,
  overrides: Overrides,
): SearchTermsInput["months"] {
  const categories = categoryTexts(location);
  const places = addressPlaces(location.address);
  return data.map((d) => ({
    month: d.month,
    keywords: d.keywords.map((k) => ({
      keyword: k.keyword,
      impressions: k.impressions,
      isBelowThreshold: k.isBelowThreshold,
      group: resolveEffectiveRelevance(
        k.keyword.trim().toLowerCase(),
        k.keyword,
        k.relevance,
        overrides,
        location.locationName,
        categories,
        places,
      ),
    })),
  }));
}

/** Null only when the location is not the signed-in user's. */
export async function getSearchTermsReportSource(
  locationId: string,
): Promise<SearchTermsSource | null> {
  const location = await getLocation(locationId);
  if (location === null) return null;

  const months = lastFullMonths(new Date(), SEARCH_TERMS_LIMITS.months);
  const [results, prefs, texts] = await Promise.all([
    // getSearchKeywords never throws; a failed month is { success: false }.
    Promise.all(
      months.map((m) => getSearchKeywords(locationId, m.year, m.month)),
    ),
    db
      .select({
        hidden: keywordPreferences.hiddenKeywords,
        overrides: keywordPreferences.tagOverrides,
      })
      .from(keywordPreferences)
      .where(eq(keywordPreferences.locationId, locationId))
      .limit(1),
    getKeywordProfileTexts(locationId),
  ]);

  const withData = results.flatMap((r) =>
    r.success && r.data !== undefined && r.data.keywords.length > 0
      ? [r.data]
      : [],
  );
  const failed = results.some((r) => !r.success);
  const content = buildSearchTerms({
    months: toMonths(
      withData,
      location,
      new Map(Object.entries(prefs[0]?.overrides ?? {})),
    ),
    hidden: prefs[0]?.hidden ?? [],
    profile: { ...texts, categories: categoryTexts(location) },
  });
  // Every term hidden counts as nothing to show.
  if (content === null) return { status: failed ? "failed" : "empty" };
  return { status: "ok", content };
}
