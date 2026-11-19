// app/data/audit-report-facts.ts
// Data Access Layer for the "Profile audit" report: loads the facts buildAudit grades, each
// through the loader its own tab uses, so the audit shows the tab's number. A source that
// fails becomes null and its area is left out; the audit itself never fails because of one.
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { keywordPreferences } from "@/lib/db/schema";
import { logger } from "@/lib/logger";
import { getProfileCompleteness } from "@/app/data/profile-completeness";
import { getOverviewHubData } from "@/app/data/overview-hub";
import { getOverviewFacts } from "@/app/data/overview-reasons";
import { getOverviewPerformance } from "@/app/data/overview";
import { getLocationListings } from "@/app/data/listings";
import { getKeywordProfileTexts } from "@/app/data/keyword-profile-texts";
import type { LocationDetail } from "@/app/data/locations";
import type { AuditInput } from "@/lib/assistant/reports/audit";
import { decideBusinessType } from "@/lib/business-dna/business-type";
import { storedLocationToGoogle } from "@/lib/business-dna/stored-location";
import { getSearchKeywords } from "@/lib/google/performance-service";
import { matchSearchTerms } from "@/lib/insights/match-search-terms";
import {
  addressPlaces,
  resolveEffectiveRelevance,
} from "@/lib/insights/keyword-relevance";
import { listingProgress, platformsFor } from "@/lib/listings/platforms";
import { explainMetrics } from "@/lib/overview/explain-metrics";

/** The first page of the Performance tab's search terms list. */
const TOP_SEARCH_TERMS = 10;

function settle<T>(
  promise: Promise<T>,
  source: string,
  locationId: string,
): Promise<T | null> {
  return promise.catch((error: unknown) => {
    logger.warn({
      action: "auditReportFacts",
      source,
      locationId,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  });
}

// Same category words as the Performance tab (insights/page.tsx) matches search terms against.
export function categoryTexts(location: LocationDetail): string[] {
  const words = (cat: unknown): string[] => {
    if (typeof cat === "string") return [cat.trim()];
    if (cat === null || typeof cat !== "object") return [];
    const c = cat as {
      displayName?: string;
      name?: string;
      categoryId?: string;
    };
    const id =
      c.categoryId?.startsWith("gcid:") === true
        ? c.categoryId.slice(5).replace(/_/g, " ")
        : "";
    return [(c.displayName ?? c.name ?? "").trim(), id];
  };
  return [
    location.primaryCategory ?? "",
    ...(location.additionalCategories ?? []).flatMap(words),
  ].filter((text) => text !== "");
}

/** The Performance tab's top search terms, hidden ones left out, each marked when it is the
 * venue's own name (the tab's tag, user override first); null when Google has none. */
export async function loadSearchTerms(
  location: LocationDetail,
): Promise<AuditInput["searchTerms"]> {
  const [result, prefs, texts] = await Promise.all([
    getSearchKeywords(location.id),
    db
      .select({
        hidden: keywordPreferences.hiddenKeywords,
        overrides: keywordPreferences.tagOverrides,
      })
      .from(keywordPreferences)
      .where(eq(keywordPreferences.locationId, location.id))
      .limit(1),
    getKeywordProfileTexts(location.id),
  ]);
  if (result.success !== true || result.data === undefined) return null;
  // Hidden terms are keyed like keywordKey() in the tab: trimmed, lower case.
  const hidden = new Set(prefs[0]?.hidden ?? []);
  const top = result.data.keywords
    .filter((k) => !hidden.has(k.keyword.trim().toLowerCase()))
    .slice(0, TOP_SEARCH_TERMS);
  const categories = categoryTexts(location);
  const overrides = new Map(Object.entries(prefs[0]?.overrides ?? {}));
  const places = addressPlaces(location.address);
  return matchSearchTerms(top, { ...texts, categories }).map((m, i) => ({
    keyword: m.keyword,
    inProfile: m.foundIn.length > 0,
    brand:
      resolveEffectiveRelevance(
        m.keyword.trim().toLowerCase(),
        m.keyword,
        top[i].relevance,
        overrides,
        location.locationName,
        categories,
        places,
      ) === "brand",
  }));
}

function listingsFact(
  location: LocationDetail,
  doneIds: readonly string[],
): AuditInput["listings"] {
  const businessType = decideBusinessType({
    categories: storedLocationToGoogle(location, location.googleLocationId)
      .categories,
    title: location.locationName,
  });
  return listingProgress(platformsFor(businessType), doneIds);
}

function reviewsFact(
  location: LocationDetail,
  unreplied: number | null,
  unrepliedLowStar: number | null,
): AuditInput["reviews"] {
  if (unreplied === null || unrepliedLowStar === null) return null;
  const rating = parseFloat(location.averageRating ?? "");
  return {
    total: Number(location.totalReviewCount ?? 0),
    rating: rating > 0 ? rating : null,
    unreplied,
    unrepliedLowStar,
  };
}

/** Null only when the location is not the signed-in user's. */
export async function getAuditReportFacts(
  locationId: string,
): Promise<AuditInput | null> {
  const profile = await settle(
    getProfileCompleteness(locationId),
    "completeness",
    locationId,
  );
  if (profile === null) return null;
  const { location } = profile;

  const [hub, facts, listings, performance, searchTerms] = await Promise.all([
    settle(getOverviewHubData(locationId), "hub", locationId),
    settle(getOverviewFacts(locationId), "facts", locationId),
    settle(getLocationListings(locationId), "listings", locationId),
    settle(getOverviewPerformance(locationId), "performance", locationId),
    settle(loadSearchTerms(location), "search_terms", locationId),
  ]);

  const views =
    performance === null
      ? null
      : explainMetrics(performance.comparison, null, [], locationId).views;

  return {
    completeness: profile.completeness,
    photoCount: profile.facts.photoCount,
    reviews: reviewsFact(
      location,
      hub?.unreplied ?? null,
      facts?.unrepliedLowStar ?? null,
    ),
    posts:
      facts === null ? null : { daysSinceLastPost: facts.daysSinceLastPost },
    listings:
      listings === null
        ? null
        : listingsFact(
            location,
            listings.map((l) => l.platform),
          ),
    performance:
      views === null
        ? null
        : { views: views.value, changePct: views.changePct },
    searchTerms,
  };
}
