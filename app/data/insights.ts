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
import { createClient } from "@/lib/supabase/server";
import {
  getLocationPerformance,
  getPerformanceComparison,
  getDateRange,
} from "@/lib/google/performance-service";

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

    try {
      // 1. Verify authentication
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        return null;
      }

      const userId = user.id;

      // 2. Verify ownership via JOIN (Security: Only fetch if location belongs to user's Google account)
      const ownershipCheck = await db
        .select({
          id: locations.id,
        })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .where(
          and(
            eq(locations.id, locationId),
            eq(googleAccounts.profileId, userId),
          ),
        )
        .limit(1);

      if (ownershipCheck.length === 0) {
        return null; // Not found or unauthorized
      }

      // 3. Calculate cutoff date
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);

      // 4. Get keywords for this location
      const keywordsData = await db
        .select({
          id: keywords.id,
          term: keywords.term,
          currentRank: keywords.currentRank,
          previousRank: keywords.previousRank,
          lastCheck: keywords.lastCheck,
        })
        .from(keywords)
        .where(
          and(eq(keywords.locationId, locationId), eq(keywords.isActive, true)),
        );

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
        console.warn(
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
          k.currentRank &&
          k.previousRank &&
          k.currentRank < k.previousRank &&
          k.currentRank <= RANKING_THRESHOLDS.MAX_VISIBLE_RANK,
      ).length;

      const declined = keywordsData.filter(
        (k) =>
          k.currentRank &&
          k.previousRank &&
          k.currentRank > k.previousRank &&
          k.currentRank <= RANKING_THRESHOLDS.MAX_VISIBLE_RANK,
      ).length;

      // 9. Get historical metrics (views, actions) from real API
      const { start, end } = getDateRange(
        days === 7 ? "7d" : days === 90 ? "90d" : "30d",
      );
      const performanceResult = await getLocationPerformance(
        locationId,
        start,
        end,
      );

      // Transform performance data to AnalyticsData format
      let analytics: AnalyticsData;

      if (performanceResult.success && performanceResult.data) {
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
        console.warn(
          "[Insights] Performance API unavailable, using empty data",
        );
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
              k.currentRank &&
              k.previousRank &&
              k.currentRank > k.previousRank &&
              k.currentRank <= RANKING_THRESHOLDS.MAX_VISIBLE_RANK,
          )
          .slice(0, 1)[0];

        if (declinedKeywords) {
          const drop =
            (declinedKeywords.currentRank ?? 0) -
            (declinedKeywords.previousRank ?? 0);
          alerts.push({
            type: "warning",
            title: `Ranking dropped for "${declinedKeywords.term}"`,
            description: `Position changed from #${declinedKeywords.previousRank} to #${declinedKeywords.currentRank} (${drop} positions). Consider updating your business description.`,
          });
        }
      }

      // Success alert for top rankings
      if (top3Count > 0) {
        const topKeyword = keywordsData.find(
          (k) => k.currentRank === RANKING_THRESHOLDS.FIRST_POSITION,
        );
        if (
          topKeyword &&
          topKeyword.previousRank &&
          topKeyword.previousRank > RANKING_THRESHOLDS.FIRST_POSITION
        ) {
          alerts.push({
            type: "success",
            title: `You're now #${RANKING_THRESHOLDS.FIRST_POSITION} for "${topKeyword.term}"!`,
            description: `Great job! You moved up from position #${topKeyword.previousRank} to #${RANKING_THRESHOLDS.FIRST_POSITION}.`,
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
          title: "Boost your visibility",
          description:
            "Customer actions are lower than average. Consider adding fresh photos and creating engaging posts to attract more customers.",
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
        // Calculate previous period dates
        const periodDays = days;
        const previousEnd = new Date(start.getTime() - 24 * 60 * 60 * 1000); // Day before current start
        const previousStart = new Date(
          previousEnd.getTime() - periodDays * 24 * 60 * 60 * 1000,
        );

        const comparison = await getPerformanceComparison(
          locationId,
          start,
          end,
          previousStart,
          previousEnd,
        );

        if (comparison.success && comparison.data) {
          profileViewsChange = comparison.data.changes.views.total;
          totalActionsChange = comparison.data.changes.actions.total;
        }
      } catch (error) {
        console.warn("[Insights] Period comparison unavailable:", error);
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
        stats,
        keywords: keywordsWithHistory,
        analytics,
        alerts,
      };
    } catch (error) {
      console.error(
        "[Insights DAL] Error fetching location insights:",
        error instanceof Error ? error.message : error,
      );
      return null;
    }
  },
);
