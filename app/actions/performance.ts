"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { createSafeAction } from "@/lib/safe-action";
import { locations } from "@/lib/db/schema";
import {
  getValidAccessToken,
  createPerformanceClient,
  type DailyMetric,
  type DailyMetricTimeSeries,
} from "@/lib/google/api-client";
import { performanceCache } from "@/lib/cache";
import { logger, logError } from "@/lib/logger";

// ============================================================================
// Schema
// ============================================================================

const getPerformanceMetricsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  daysBack: z.number().min(1).max(90).default(7),
});

// ============================================================================
// Types
// ============================================================================

export interface PerformanceMetrics {
  views: {
    total: number;
    desktop: { maps: number; search: number };
    mobile: { maps: number; search: number };
    trend: number; // percentage change from previous period
  };
  actions: {
    total: number;
    calls: number;
    website: number;
    directions: number;
    bookings: number;
    trend: number;
  };
  // Previous period for comparison
  previousPeriod: {
    views: number;
    actions: number;
  };
}

// ============================================================================
// Helpers
// ============================================================================

function getDateRange(daysBack: number): {
  current: {
    startDate: { year: number; month: number; day: number };
    endDate: { year: number; month: number; day: number };
  };
  previous: {
    startDate: { year: number; month: number; day: number };
    endDate: { year: number; month: number; day: number };
  };
} {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(endDate.getDate() - daysBack);

  // Previous period for comparison
  const prevEndDate = new Date(startDate);
  prevEndDate.setDate(prevEndDate.getDate() - 1);
  const prevStartDate = new Date(prevEndDate);
  prevStartDate.setDate(prevStartDate.getDate() - daysBack);

  return {
    current: {
      startDate: {
        year: startDate.getFullYear(),
        month: startDate.getMonth() + 1,
        day: startDate.getDate(),
      },
      endDate: {
        year: endDate.getFullYear(),
        month: endDate.getMonth() + 1,
        day: endDate.getDate(),
      },
    },
    previous: {
      startDate: {
        year: prevStartDate.getFullYear(),
        month: prevStartDate.getMonth() + 1,
        day: prevStartDate.getDate(),
      },
      endDate: {
        year: prevEndDate.getFullYear(),
        month: prevEndDate.getMonth() + 1,
        day: prevEndDate.getDate(),
      },
    },
  };
}

function sumMetricValues(
  timeSeries: DailyMetricTimeSeries | undefined,
): number {
  if (
    timeSeries?.timeSeries?.datedValues === undefined ||
    timeSeries?.timeSeries?.datedValues === null
  )
    return 0;
  return timeSeries.timeSeries.datedValues.reduce((sum, dv) => {
    const parsed = parseInt(dv.value, 10);
    return sum + (Number.isNaN(parsed) ? 0 : parsed);
  }, 0);
}

function calculateTrend(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

// ============================================================================
// Action
// ============================================================================

/**
 * Get performance metrics for a location from Google Business Profile Performance API
 *
 * OPTIMIZED: Uses Redis cache to avoid repeated API calls
 * Cache TTL: 15 minutes (performance data doesn't change frequently)
 */
export const getPerformanceMetrics = createSafeAction(
  getPerformanceMetricsSchema,
  async (input, ctx) => {
    // Verify ownership
    if (
      (await ctx.helpers.verifyLocationOwnership(input.locationId)) !== true
    ) {
      throw new Error("You don't have permission to view this location");
    }

    // Check cache first
    const cached = await performanceCache.get<PerformanceMetrics>(
      input.locationId,
      input.daysBack,
    );
    if (cached !== undefined && cached !== null) {
      logger.info({
        action: "performance-cache-hit",
        locationId: input.locationId,
      });
      return cached;
    }

    logger.info({
      action: "performance-cache-miss",
      locationId: input.locationId,
    });

    // Get location with account info
    const location = await ctx.db
      .select()
      .from(locations)
      .where(eq(locations.id, input.locationId))
      .limit(1);

    if (location.length === 0) {
      throw new Error("Location not found");
    }

    const loc = location[0];

    // Get Google account with tokens
    const account = await ctx.helpers.getFullGoogleAccount();
    if (account === undefined || account === null) {
      throw new Error("No Google account connected");
    }

    // Get valid access token
    const accessToken = await getValidAccessToken({
      id: account.id,
      accessToken: account.accessToken,
      refreshToken: account.refreshToken,
      tokenExpiresAt: account.tokenExpiresAt,
    });

    if ((accessToken ?? "").trim() === "") {
      throw new Error("Failed to get valid access token");
    }

    // Create performance client
    const performanceClient = createPerformanceClient(accessToken as string);
    const dateRanges = getDateRange(input.daysBack);

    // Metrics to fetch
    const metricsToFetch: DailyMetric[] = [
      "BUSINESS_IMPRESSIONS_DESKTOP_MAPS",
      "BUSINESS_IMPRESSIONS_DESKTOP_SEARCH",
      "BUSINESS_IMPRESSIONS_MOBILE_MAPS",
      "BUSINESS_IMPRESSIONS_MOBILE_SEARCH",
      "CALL_CLICKS",
      "WEBSITE_CLICKS",
      "BUSINESS_DIRECTION_REQUESTS",
      "BUSINESS_BOOKINGS",
    ];

    try {
      // Fetch current period
      const currentResponse =
        await performanceClient.locations.fetchMultiDailyMetricsTimeSeries({
          location: loc.googleLocationId,
          dailyMetrics: metricsToFetch,
          dailyRange: dateRanges.current,
        });

      // Fetch previous period for comparison
      const previousResponse =
        await performanceClient.locations.fetchMultiDailyMetricsTimeSeries({
          location: loc.googleLocationId,
          dailyMetrics: metricsToFetch,
          dailyRange: dateRanges.previous,
        });

      // Parse current metrics - note: metrics are nested inside dailyMetricTimeSeries
      const currentMetricsRaw =
        currentResponse.data.multiDailyMetricTimeSeries || [];
      const previousMetricsRaw =
        previousResponse.data.multiDailyMetricTimeSeries || [];

      // Flatten the nested structure
      const currentMetrics: DailyMetricTimeSeries[] = currentMetricsRaw.flatMap(
        (m) =>
          (m as { dailyMetricTimeSeries?: DailyMetricTimeSeries[] })
            .dailyMetricTimeSeries || [],
      );
      const previousMetrics: DailyMetricTimeSeries[] =
        previousMetricsRaw.flatMap(
          (m) =>
            (m as { dailyMetricTimeSeries?: DailyMetricTimeSeries[] })
              .dailyMetricTimeSeries || [],
        );

      const getMetric = (
        metrics: DailyMetricTimeSeries[],
        name: DailyMetric,
      ): DailyMetricTimeSeries | undefined => {
        return metrics.find((m) => m.dailyMetric === name);
      };

      // Current period values
      const desktopMaps = sumMetricValues(
        getMetric(currentMetrics, "BUSINESS_IMPRESSIONS_DESKTOP_MAPS"),
      );
      const desktopSearch = sumMetricValues(
        getMetric(currentMetrics, "BUSINESS_IMPRESSIONS_DESKTOP_SEARCH"),
      );
      const mobileMaps = sumMetricValues(
        getMetric(currentMetrics, "BUSINESS_IMPRESSIONS_MOBILE_MAPS"),
      );
      const mobileSearch = sumMetricValues(
        getMetric(currentMetrics, "BUSINESS_IMPRESSIONS_MOBILE_SEARCH"),
      );
      const calls = sumMetricValues(getMetric(currentMetrics, "CALL_CLICKS"));
      const website = sumMetricValues(
        getMetric(currentMetrics, "WEBSITE_CLICKS"),
      );
      const directions = sumMetricValues(
        getMetric(currentMetrics, "BUSINESS_DIRECTION_REQUESTS"),
      );
      const bookings = sumMetricValues(
        getMetric(currentMetrics, "BUSINESS_BOOKINGS"),
      );

      const totalViews =
        desktopMaps + desktopSearch + mobileMaps + mobileSearch;
      const totalActions = calls + website + directions + bookings;

      // Previous period values
      const prevDesktopMaps = sumMetricValues(
        getMetric(previousMetrics, "BUSINESS_IMPRESSIONS_DESKTOP_MAPS"),
      );
      const prevDesktopSearch = sumMetricValues(
        getMetric(previousMetrics, "BUSINESS_IMPRESSIONS_DESKTOP_SEARCH"),
      );
      const prevMobileMaps = sumMetricValues(
        getMetric(previousMetrics, "BUSINESS_IMPRESSIONS_MOBILE_MAPS"),
      );
      const prevMobileSearch = sumMetricValues(
        getMetric(previousMetrics, "BUSINESS_IMPRESSIONS_MOBILE_SEARCH"),
      );
      const prevCalls = sumMetricValues(
        getMetric(previousMetrics, "CALL_CLICKS"),
      );
      const prevWebsite = sumMetricValues(
        getMetric(previousMetrics, "WEBSITE_CLICKS"),
      );
      const prevDirections = sumMetricValues(
        getMetric(previousMetrics, "BUSINESS_DIRECTION_REQUESTS"),
      );
      const prevBookings = sumMetricValues(
        getMetric(previousMetrics, "BUSINESS_BOOKINGS"),
      );

      const prevTotalViews =
        prevDesktopMaps + prevDesktopSearch + prevMobileMaps + prevMobileSearch;
      const prevTotalActions =
        prevCalls + prevWebsite + prevDirections + prevBookings;

      const result: PerformanceMetrics = {
        views: {
          total: totalViews,
          desktop: { maps: desktopMaps, search: desktopSearch },
          mobile: { maps: mobileMaps, search: mobileSearch },
          trend: calculateTrend(totalViews, prevTotalViews),
        },
        actions: {
          total: totalActions,
          calls,
          website,
          directions,
          bookings,
          trend: calculateTrend(totalActions, prevTotalActions),
        },
        previousPeriod: {
          views: prevTotalViews,
          actions: prevTotalActions,
        },
      };

      // Cache the result for 15 minutes
      await performanceCache.set(input.locationId, input.daysBack, result);
      logger.info({
        action: "performance-cache-set",
        locationId: input.locationId,
      });

      return result;
    } catch (apiError) {
      logError("[Performance] API Error:", apiError);
      throw apiError;
    }
  },
);
