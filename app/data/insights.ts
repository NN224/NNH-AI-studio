// app/data/insights.ts
// Data Access Layer for Location Insights
// Provides optimized, cached data access with proper authentication and type safety

import { db } from "@/lib/db";
import { locations, googleAccounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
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
import type {
  QuickStats,
  InsightsPerformanceResult,
} from "@/app/actions/insights";

// ============================================================================
// Constants
// ============================================================================

/**
 * Ranking thresholds used for calculating insights statistics
 */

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

/**
 * Insights statistics
 */
export type InsightsStats = {
  profileViews: number;
  profileViewsChange: number | null;
  totalActions: number;
  totalActionsChange: number | null;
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
  analytics: AnalyticsData;
  alerts: InsightsAlert[];
  performance?: InsightsPerformanceResult;
  quickStats?: QuickStats;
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
 * Get performance insights and alerts for a location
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
      // Calculate previous period dates using normalized days
      const periodDays = normalizedDays;
      const previousEnd = new Date(start.getTime() - 24 * 60 * 60 * 1000); // Day before current start
      const previousStart = new Date(
        previousEnd.getTime() - periodDays * 24 * 60 * 60 * 1000,
      );

      // Fetch performance data and period comparison concurrently
      const [performanceResult, comparisonResult] = await Promise.all([
        getLocationPerformance(locationId, start, rangeEnd),
        getPerformanceComparison(
          locationId,
          start,
          rangeEnd,
          previousStart,
          previousEnd,
        ).catch((err) => {
          logWarn("[Insights] Period comparison failed", { error: err });
          return {
            success: false as const,
            error: err instanceof Error ? err.message : String(err),
          };
        }),
      ]);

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
      let profileViewsChange: number | null = null;
      let totalActionsChange: number | null = null;

      if (comparisonResult.success && comparisonResult.data) {
        profileViewsChange = comparisonResult.data.changes.views.total;
        totalActionsChange = comparisonResult.data.changes.actions.total;
      }

      const stats: InsightsStats = {
        profileViews: totalViews,
        profileViewsChange,
        totalActions,
        totalActionsChange,
      };

      // Serializable performance result for initial client state
      let performance: InsightsPerformanceResult | undefined;
      if (performanceResult.success && performanceResult.data) {
        performance = {
          periodStart: performanceResult.data.periodStart.toISOString(),
          periodEnd: performanceResult.data.periodEnd.toISOString(),
          views: performanceResult.data.views,
          actions: performanceResult.data.actions,
          dailyBreakdown: performanceResult.data.dailyBreakdown,
          cached: performanceResult.cached,
          lastCompleteDate: performanceResult.data.lastCompleteDate,
        };
      }

      // QuickStats for initial dashboard card state
      let quickStats: QuickStats | undefined;
      if (comparisonResult.success && comparisonResult.data) {
        const { currentPeriod, changes } = comparisonResult.data;
        const getTrendDirection = (
          val: number | null,
        ): "up" | "down" | "stable" => {
          if (val === null) return "stable";
          if (val > 5) return "up";
          if (val < -5) return "down";
          return "stable";
        };

        quickStats = {
          views: {
            total: currentPeriod.views.total,
            trend: changes.views.total,
            trendDirection: getTrendDirection(changes.views.total),
          },
          actions: {
            total: currentPeriod.actions.total,
            trend: changes.actions.total,
            trendDirection: getTrendDirection(changes.actions.total),
          },
          calls: {
            total: currentPeriod.actions.calls,
            trend: changes.actions.calls,
            trendDirection: getTrendDirection(changes.actions.calls),
          },
          directions: {
            total: currentPeriod.actions.directions,
            trend: changes.actions.directions,
            trendDirection: getTrendDirection(changes.actions.directions),
          },
          lastCompleteDate: comparisonResult.data.lastCompleteDate,
        };
      }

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
        analytics,
        alerts,
        performance,
        quickStats,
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
