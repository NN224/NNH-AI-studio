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
import {
  lastCompleteDate,
  comparableWindows,
  percentChange,
} from "@/lib/google/performance-window";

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
    trend: number | null; // percentage change from previous period, null if previous is 0
  };
  actions: {
    total: number;
    calls: number;
    website: number;
    directions: number;
    bookings: number;
    trend: number | null;
  };
  // Previous period for comparison
  previousPeriod: {
    views: number;
    actions: number;
  };
  lastCompleteDate?: string | null;
}

// ============================================================================
// Helpers
// ============================================================================

function formatGDate(gDate: {
  year: number;
  month: number;
  day: number;
}): string {
  const y = gDate.year;
  const m = String(gDate.month).padStart(2, "0");
  const d = String(gDate.day).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function sumMetricValuesInWindow(
  timeSeries: DailyMetricTimeSeries | undefined,
  startStr: string,
  endStr: string,
): number {
  if (
    timeSeries?.timeSeries?.datedValues === undefined ||
    timeSeries?.timeSeries?.datedValues === null
  )
    return 0;
  return timeSeries.timeSeries.datedValues.reduce((sum, dv) => {
    const dStr = formatGDate(dv.date);
    if (dStr >= startStr && dStr <= endStr) {
      const parsed = parseInt(dv.value, 10);
      return sum + (Number.isNaN(parsed) ? 0 : parsed);
    }
    return sum;
  }, 0);
}

function getFetchDateRange(daysBack: number): {
  startDate: { year: number; month: number; day: number };
  endDate: { year: number; month: number; day: number };
} {
  const now = new Date();
  const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Fetch enough historical days to cover Google data delay + 2 full windows
  const bufferDays = 4;
  const totalDays = daysBack * 2 + bufferDays;
  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - totalDays);

  return {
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
  };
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
    const fetchRange = getFetchDateRange(input.daysBack);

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
      const response =
        await performanceClient.locations.fetchMultiDailyMetricsTimeSeries({
          location: loc.googleLocationId,
          dailyMetrics: metricsToFetch,
          dailyRange: fetchRange,
        });

      const metricsRaw = response.data.multiDailyMetricTimeSeries || [];
      const allMetrics: DailyMetricTimeSeries[] = metricsRaw.flatMap(
        (m) =>
          (m as { dailyMetricTimeSeries?: DailyMetricTimeSeries[] })
            .dailyMetricTimeSeries || [],
      );

      // Build daily map to find real last complete date
      const dailyMap = new Map<string, { views: number; actions: number }>();
      for (const series of allMetrics) {
        const isView = series.dailyMetric.startsWith("BUSINESS_IMPRESSIONS");
        const datedValues = series.timeSeries?.datedValues ?? [];
        for (const dv of datedValues) {
          const dStr = formatGDate(dv.date);
          const val = parseInt(dv.value, 10) || 0;
          const existing = dailyMap.get(dStr) || { views: 0, actions: 0 };
          if (isView) {
            existing.views += val;
          } else {
            existing.actions += val;
          }
          dailyMap.set(dStr, existing);
        }
      }

      const sortedDaily = Array.from(dailyMap.entries())
        .map(([date, totals]) => ({
          date,
          viewsTotal: totals.views,
          actionsTotal: totals.actions,
        }))
        .sort((a, b) => a.date.localeCompare(b.date));

      const effectiveLastComplete = lastCompleteDate(sortedDaily);

      let currentWindow: { start: string; end: string };
      let previousWindow: { start: string; end: string };

      if (effectiveLastComplete) {
        const windows = comparableWindows(
          effectiveLastComplete,
          input.daysBack,
        );
        currentWindow = windows.current;
        previousWindow = windows.previous;
      } else {
        const now = new Date();
        const endStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
        const windows = comparableWindows(endStr, input.daysBack);
        currentWindow = windows.current;
        previousWindow = windows.previous;
      }

      const getMetric = (
        name: DailyMetric,
      ): DailyMetricTimeSeries | undefined => {
        return allMetrics.find((m) => m.dailyMetric === name);
      };

      // Current period values
      const desktopMaps = sumMetricValuesInWindow(
        getMetric("BUSINESS_IMPRESSIONS_DESKTOP_MAPS"),
        currentWindow.start,
        currentWindow.end,
      );
      const desktopSearch = sumMetricValuesInWindow(
        getMetric("BUSINESS_IMPRESSIONS_DESKTOP_SEARCH"),
        currentWindow.start,
        currentWindow.end,
      );
      const mobileMaps = sumMetricValuesInWindow(
        getMetric("BUSINESS_IMPRESSIONS_MOBILE_MAPS"),
        currentWindow.start,
        currentWindow.end,
      );
      const mobileSearch = sumMetricValuesInWindow(
        getMetric("BUSINESS_IMPRESSIONS_MOBILE_SEARCH"),
        currentWindow.start,
        currentWindow.end,
      );
      const calls = sumMetricValuesInWindow(
        getMetric("CALL_CLICKS"),
        currentWindow.start,
        currentWindow.end,
      );
      const website = sumMetricValuesInWindow(
        getMetric("WEBSITE_CLICKS"),
        currentWindow.start,
        currentWindow.end,
      );
      const directions = sumMetricValuesInWindow(
        getMetric("BUSINESS_DIRECTION_REQUESTS"),
        currentWindow.start,
        currentWindow.end,
      );
      const bookings = sumMetricValuesInWindow(
        getMetric("BUSINESS_BOOKINGS"),
        currentWindow.start,
        currentWindow.end,
      );

      const totalViews =
        desktopMaps + desktopSearch + mobileMaps + mobileSearch;
      const totalActions = calls + website + directions + bookings;

      // Previous period values
      const prevDesktopMaps = sumMetricValuesInWindow(
        getMetric("BUSINESS_IMPRESSIONS_DESKTOP_MAPS"),
        previousWindow.start,
        previousWindow.end,
      );
      const prevDesktopSearch = sumMetricValuesInWindow(
        getMetric("BUSINESS_IMPRESSIONS_DESKTOP_SEARCH"),
        previousWindow.start,
        previousWindow.end,
      );
      const prevMobileMaps = sumMetricValuesInWindow(
        getMetric("BUSINESS_IMPRESSIONS_MOBILE_MAPS"),
        previousWindow.start,
        previousWindow.end,
      );
      const prevMobileSearch = sumMetricValuesInWindow(
        getMetric("BUSINESS_IMPRESSIONS_MOBILE_SEARCH"),
        previousWindow.start,
        previousWindow.end,
      );
      const prevCalls = sumMetricValuesInWindow(
        getMetric("CALL_CLICKS"),
        previousWindow.start,
        previousWindow.end,
      );
      const prevWebsite = sumMetricValuesInWindow(
        getMetric("WEBSITE_CLICKS"),
        previousWindow.start,
        previousWindow.end,
      );
      const prevDirections = sumMetricValuesInWindow(
        getMetric("BUSINESS_DIRECTION_REQUESTS"),
        previousWindow.start,
        previousWindow.end,
      );
      const prevBookings = sumMetricValuesInWindow(
        getMetric("BUSINESS_BOOKINGS"),
        previousWindow.start,
        previousWindow.end,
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
          trend: percentChange(totalViews, prevTotalViews),
        },
        actions: {
          total: totalActions,
          calls,
          website,
          directions,
          bookings,
          trend: percentChange(totalActions, prevTotalActions),
        },
        previousPeriod: {
          views: prevTotalViews,
          actions: prevTotalActions,
        },
        lastCompleteDate: effectiveLastComplete,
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
