// app/data/insights.ts
// Data Access Layer for Location Insights
// Provides optimized, cached data access with proper authentication and type safety

import { db } from "@/lib/db";
import { locations, googleAccounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { cache } from "react";
import { getCachedAuth } from "@/lib/auth";
import { isValidUUID } from "@/lib/utils/validation";
import {
  getPerformanceComparison,
  getDateRange,
} from "@/lib/google/performance-service";
import { logError, logWarn } from "@/lib/logger";
import type {
  QuickStats,
  InsightsPerformanceResult,
} from "@/app/actions/insights";

// ============================================================================
// Types
// ============================================================================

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
  performance?: InsightsPerformanceResult;
  quickStats?: QuickStats;
};

/**
 * Options for getting location insights
 */
type LocationInsightsOptions = {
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
      // Calculate previous period dates using normalized days (same number of days)
      const periodDays = normalizedDays;
      const previousEnd = new Date(start.getTime() - 24 * 60 * 60 * 1000); // Day before current start
      const previousStart = new Date(
        previousEnd.getTime() - (periodDays - 1) * 24 * 60 * 60 * 1000,
      );

      // Fetch period comparison anchored on the last complete date
      const comparisonResult = await getPerformanceComparison(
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
      });

      // Serializable performance result for initial client state
      let performance: InsightsPerformanceResult | undefined;
      if (comparisonResult.success && comparisonResult.data) {
        const cur = comparisonResult.data.currentPeriod;
        performance = {
          periodStart: cur.periodStart.toISOString(),
          periodEnd: cur.periodEnd.toISOString(),
          views: cur.views,
          actions: cur.actions,
          dailyBreakdown: cur.dailyBreakdown,
          previousPeriod: {
            views: comparisonResult.data.previousPeriod.views,
            actions: comparisonResult.data.previousPeriod.actions,
          },
          changes: comparisonResult.data.changes,
          cached: false,
          lastCompleteDate: comparisonResult.data.lastCompleteDate,
          hasData:
            cur.hasData ?? (cur.views.total > 0 || cur.actions.total > 0),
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

      // Return complete insights data
      return {
        location: {
          id: ownedLocation.id,
          name: ownedLocation.locationName,
          mapsUri,
          latitude: ownedLocation.latitude ?? null,
          longitude: ownedLocation.longitude ?? null,
        },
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
