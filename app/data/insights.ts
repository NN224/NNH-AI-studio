// app/data/insights.ts
// Data Access Layer for Location Insights
// Provides optimized, cached data access with proper authentication and type safety

import { db } from "@/lib/db";
import {
  keywords,
  rankHistory,
  locations,
  googleAccounts,
} from "@/lib/db/schema";
import { eq, and, desc, gte, inArray } from "drizzle-orm";
import { cache } from "react";
import { getCachedAuth } from "@/lib/auth";
import { getTranslations } from "next-intl/server";
import { isValidUUID } from "@/lib/utils/validation";
import {
  getLocationPerformance,
  getPerformanceComparison,
  getDateRange,
} from "@/lib/google/performance-service";
import { logError, logWarn } from "@/lib/logger";

// ============================================================================
// Constants
// ============================================================================

/**
 * Ranking thresholds used for calculating insights statistics
 */
const RANKING_THRESHOLDS = {
  /** Positions considered "top" (1, 2, 3) - highest visibility in search results */
  TOP_POSITIONS: 3,
  /** Maximum rank to consider as "ranking" - beyond this is not meaningful */
  MAX_VISIBLE_RANK: 100,
  /** First position - best possible rank */
  FIRST_POSITION: 1,
} as const;

/**
 * Engagement thresholds for generating alerts
 */
const ENGAGEMENT_THRESHOLDS = {
  /** Combined directions + calls below this triggers a "low engagement" alert */
  LOW_ENGAGEMENT: 50,
} as const;

// ============================================================================
// Types
// ============================================================================

/**
 * Keyword data with history
 */
export type KeywordData = {
  id: string;
  term: string;
  currentRank: number | null;
  previousRank: number | null;
  lastCheck: Date | null;
  /** Grid coverage percentage (0-100) from geo-grid results */
  gridCoverage?: number;
  history: {
    rank: number;
    date: Date;
  }[];
};

/**
 * Insights statistics
 */
export type InsightsStats = {
  avgPosition: number;
  top3Count: number;
  profileViews: number;
  profileViewsChange: number;
  totalActions: number;
  totalActionsChange: number;
  improved: number;
  declined: number;
};

/**
 * Analytics data (time series)
 */
export type AnalyticsData = {
  views: { date: string; value: number }[];
  searches: { date: string; value: number }[];
  actions: {
    directions: number;
    calls: number;
    website: number;
    bookings: number;
  };
};

/**
 * Alert data
 */
export type InsightsAlert = {
  type: "warning" | "success" | "info";
  title: string;
  description: string;
};

/**
 * Complete location insights result
 */
export type LocationInsightsResult = {
  location: {
    id: string;
    name: string;
    mapsUri: string | null;
    latitude: string | null;
    longitude: string | null;
  };
  stats: InsightsStats;
  keywords: KeywordData[];
  analytics: AnalyticsData;
  alerts: InsightsAlert[];
};

/**
 * Options for getting location insights
 */
export type LocationInsightsOptions = {
  locationId: string;
  days?: number;
};

// ============================================================================
// Data Access Layer Functions
// ============================================================================

/**
 * Get comprehensive insights for a location with keywords, rankings, and analytics
 *
 * Uses React cache to prevent duplicate queries within the same request.
 * Verifies ownership through the locations → google_accounts relationship.
 *
 * @param options - Query options (locationId, days)
 * @returns {Promise<LocationInsightsResult | null>} Location insights data, or null if not found/unauthorized
 *
 * @example
 * ```tsx
 * // In a Server Component
 * const insights = await getLocationInsights({
 *   locationId: "123",
 *   days: 30
 * });
 * if (!insights) {
 *   notFound(); // Handle 404
 * }
 * ```
 */
export const getLocationInsights = cache(
  async (
    options: LocationInsightsOptions,
  ): Promise<LocationInsightsResult | null> => {
    const { locationId, days = 30 } = options;

    if (!isValidUUID(locationId)) {
      return null;
    }

    try {
      // 1. Verify authentication (cached per request)
      const { userId, isAuthenticated } = await getCachedAuth();
      if (isAuthenticated !== true || (userId ?? "").trim() === "") {
        return null;
      }
      const uid = userId as string;

      // 2. Verify ownership via JOIN (Security: Only fetch if location belongs to user's Google account)
      const ownershipCheck = await db
        .select({
          id: locations.id,
          locationName: locations.locationName,
          metadata: locations.metadata,
          latitude: locations.latitude,
          longitude: locations.longitude,
        })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .where(
          and(eq(locations.id, locationId), eq(googleAccounts.profileId, uid)),
        )
        .limit(1);

      if (ownershipCheck.length === 0) {
        return null; // Not found or unauthorized
      }
      const [ownedLocation] = ownershipCheck;
      type LocationMetadata = { mapsUri?: string | null };
      const locationMetadata =
        ownedLocation.metadata as LocationMetadata | null;
      const mapsUri = locationMetadata?.mapsUri ?? null;

      const t = await getTranslations("insights");
      const normalizedDays =
        Number.isFinite(days ?? 0) === true && (days ?? 0) > 0
          ? (days ?? 30)
          : 30;
      const endDate = new Date();
      const end = new Date(
        endDate.getFullYear(),
        endDate.getMonth(),
        endDate.getDate(),
      );
      const range =
        normalizedDays === 7
          ? getDateRange("7d")
          : normalizedDays === 30
            ? getDateRange("30d")
            : normalizedDays === 90
              ? getDateRange("90d")
              : {
                  start: new Date(
                    end.getTime() - normalizedDays * 24 * 60 * 60 * 1000,
                  ),
                  end,
                };
      const { start, end: rangeEnd } = range;

      // 3. Calculate cutoff date
      const cutoffDate = new Date(start);

      // 4. Fetch keywords and performance in parallel
      const [keywordsData, performanceResult] = await Promise.all([
        db
          .select({
            id: keywords.id,
            term: keywords.term,
            currentRank: keywords.currentRank,
            previousRank: keywords.previousRank,
            lastCheck: keywords.lastCheck,
          })
          .from(keywords)
          .where(
            and(
              eq(keywords.locationId, locationId),
              eq(keywords.isActive, true),
            ),
          ),
        getLocationPerformance(locationId, start, rangeEnd),
      ]);

      // 5. Get rank history for each keyword (within the specified days)
      const keywordIds = keywordsData.map((k) => k.id);
      const MAX_HISTORY_RECORDS = 1000; // Prevent huge queries

      const historyData =
        keywordIds.length > 0
          ? await db
              .select({
                keywordId: rankHistory.keywordId,
                rank: rankHistory.rank,
                date: rankHistory.date,
              })
              .from(rankHistory)
              .where(
                and(
                  inArray(rankHistory.keywordId, keywordIds),
                  gte(rankHistory.date, cutoffDate),
                ),
              )
              .orderBy(desc(rankHistory.date))
              .limit(MAX_HISTORY_RECORDS)
          : [];

      // Warn if we hit the limit
      if (historyData.length === MAX_HISTORY_RECORDS) {
        logWarn(
          `[Insights DAL] Hit history limit of ${MAX_HISTORY_RECORDS} records for location ${locationId}`,
        );
      }

      // 6. Group history by keyword
      const historyByKeyword = new Map<
        string,
        { rank: number; date: Date }[]
      >();
      historyData.forEach((h) => {
        if (!historyByKeyword.has(h.keywordId)) {
          historyByKeyword.set(h.keywordId, []);
        }
        historyByKeyword.get(h.keywordId)!.push({
          rank: h.rank,
          date: h.date,
        });
      });

      // 7. Combine keywords with their history
      const keywordsWithHistory: KeywordData[] = keywordsData.map((k) => ({
        ...k,
        history: historyByKeyword.get(k.id) || [],
      }));

      // 8. Calculate stats
      const validRanks = keywordsData
        .map((k) => k.currentRank)
        .filter(
          (r): r is number =>
            r !== null && r <= RANKING_THRESHOLDS.MAX_VISIBLE_RANK,
        );

      const avgPosition =
        validRanks.length > 0
          ? validRanks.reduce((sum, r) => sum + r, 0) / validRanks.length
          : 0;

      const top3Count = validRanks.filter(
        (r) => r <= RANKING_THRESHOLDS.TOP_POSITIONS,
      ).length;

      const improved = keywordsData.filter(
        (k) =>
          (k.currentRank ?? 0) > 0 &&
          (k.previousRank ?? 0) > 0 &&
          (k.currentRank ?? 0) < (k.previousRank ?? 0) &&
          (k.currentRank ?? 0) <= RANKING_THRESHOLDS.MAX_VISIBLE_RANK,
      ).length;

      const declined = keywordsData.filter(
        (k) =>
          (k.currentRank ?? 0) > 0 &&
          (k.previousRank ?? 0) > 0 &&
          (k.currentRank ?? 0) > (k.previousRank ?? 0) &&
          (k.currentRank ?? 0) <= RANKING_THRESHOLDS.MAX_VISIBLE_RANK,
      ).length;

      // 9. Get historical metrics (views, actions) from real API
      // Transform performance data to AnalyticsData format
      let analytics: AnalyticsData;

      if (
        performanceResult.success === true &&
        performanceResult.data !== null &&
        performanceResult.data !== undefined
      ) {
        const perfData = performanceResult.data;

        // Convert daily breakdown to views/searches timeseries
        const viewsTimeseries = perfData.dailyBreakdown.map((day) => ({
          date: day.date,
          value: day.views.total,
        }));

        // Search views are part of total views (search_desktop + search_mobile)
        const searchesTimeseries = perfData.dailyBreakdown.map((day) => ({
          date: day.date,
          value:
            (day.views.search_desktop || 0) + (day.views.search_mobile || 0),
        }));

        analytics = {
          views: viewsTimeseries,
          searches: searchesTimeseries,
          actions: {
            directions: perfData.actions.directions,
            calls: perfData.actions.calls,
            website: perfData.actions.website,
            bookings: perfData.actions.bookings,
          },
        };
      } else {
        // Fallback to empty data if API fails
        logWarn("[Insights] Performance API unavailable, using empty data");
        analytics = {
          views: [],
          searches: [],
          actions: {
            directions: 0,
            calls: 0,
            website: 0,
            bookings: 0,
          },
        };
      }

      // 10. Generate alerts based on insights
      const alerts: InsightsAlert[] = [];

      // Alert for declined rankings
      if (declined > 0) {
        const declinedKeywords = keywordsData
          .filter(
            (k) =>
              (k.currentRank ?? 0) > 0 &&
              (k.previousRank ?? 0) > 0 &&
              (k.currentRank ?? 0) > (k.previousRank ?? 0) &&
              (k.currentRank ?? 0) <= RANKING_THRESHOLDS.MAX_VISIBLE_RANK,
          )
          .slice(0, 1)[0];

        if (declinedKeywords !== undefined && declinedKeywords !== null) {
          const drop =
            (declinedKeywords.currentRank ?? 0) -
            (declinedKeywords.previousRank ?? 0);
          alerts.push({
            type: "warning",
            title: t("rankingDropped.title", { term: declinedKeywords.term }),
            description: t("rankingDropped.description", {
              term: declinedKeywords.term,
              previousRank: declinedKeywords.previousRank ?? 0,
              currentRank: declinedKeywords.currentRank ?? 0,
              drop,
            }),
          });
        }
      }

      // Success alert for top rankings
      if (top3Count > 0) {
        const topKeyword = keywordsData.find(
          (k) => k.currentRank === RANKING_THRESHOLDS.FIRST_POSITION,
        );
        if (
          topKeyword !== undefined &&
          topKeyword !== null &&
          (topKeyword.previousRank ?? 0) > RANKING_THRESHOLDS.FIRST_POSITION
        ) {
          alerts.push({
            type: "success",
            title: t("rankingDropped.topRanking", {
              term: topKeyword.term,
            }),
            description: t("rankingDropped.topRankingDescription", {
              term: topKeyword.term,
              previousRank: topKeyword.previousRank ?? 0,
              currentRank: RANKING_THRESHOLDS.FIRST_POSITION,
            }),
          });
        }
      }

      // Suggestion for low engagement
      if (
        analytics.actions.directions + analytics.actions.calls <
        ENGAGEMENT_THRESHOLDS.LOW_ENGAGEMENT
      ) {
        alerts.push({
          type: "info",
          title: t("low_engagement.title"),
          description: t("low_engagement.description"),
        });
      }

      // 12. Build stats object with real data and period comparison
      const totalViews =
        performanceResult.success && performanceResult.data
          ? performanceResult.data.views.total
          : 0;

      const totalActions =
        analytics.actions.directions +
        analytics.actions.calls +
        analytics.actions.website +
        analytics.actions.bookings;

      // Get period comparison for change percentages
      let profileViewsChange = 0;
      let totalActionsChange = 0;

      try {
        // Calculate previous period dates using normalized days
        const periodDays = normalizedDays;
        const previousEnd = new Date(start.getTime() - 24 * 60 * 60 * 1000); // Day before current start
        const previousStart = new Date(
          previousEnd.getTime() - periodDays * 24 * 60 * 60 * 1000,
        );

        const comparison = await getPerformanceComparison(
          locationId,
          start,
          rangeEnd,
          previousStart,
          previousEnd,
        );

        if (comparison.success && comparison.data) {
          profileViewsChange = comparison.data.changes.views.total;
          totalActionsChange = comparison.data.changes.actions.total;
        }
      } catch (error) {
        logWarn("[Insights] Period comparison unavailable", { error });
        // Keep defaults of 0
      }

      const stats: InsightsStats = {
        avgPosition: Number(avgPosition.toFixed(1)),
        top3Count,
        profileViews: totalViews,
        profileViewsChange,
        totalActions,
        totalActionsChange,
        improved,
        declined,
      };

      // 13. Return complete insights data
      return {
        location: {
          id: ownedLocation.id,
          name: ownedLocation.locationName,
          mapsUri,
          latitude: ownedLocation.latitude ?? null,
          longitude: ownedLocation.longitude ?? null,
        },
        stats,
        keywords: keywordsWithHistory,
        analytics,
        alerts,
      };
    } catch (error) {
      logError(
        "[Insights DAL] Error fetching location insights:",
        error instanceof Error ? error.message : error,
      );
      return null;
    }
  },
);
