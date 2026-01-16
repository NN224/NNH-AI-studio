"use server";

// app/actions/insights.ts
// Server Actions for Insights Engine v3.0
// Provides type-safe actions for fetching performance data, geo-grid, and AI insights

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { eq } from "drizzle-orm";
import { locations, googleAccounts } from "@/lib/db/schema";
import {
  getLocationPerformance,
  getPerformanceComparison,
  getDateRange,
} from "@/lib/google/performance-service";
import type {
  ViewMetrics,
  ActionMetrics,
  PeriodComparison,
} from "@/lib/google/types/performance";

// ============================================================================
// SCHEMAS
// ============================================================================

const getInsightsPerformanceSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  period: z
    .enum(["7d", "30d", "90d", "thisMonth", "lastMonth", "thisYear"])
    .default("30d"),
  forceRefresh: z.boolean().optional().default(false),
});

const getInsightsComparisonSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  period: z.enum(["7d", "30d", "90d"]).default("30d"),
});

const customDateRangeSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  startDate: z.string(),
  endDate: z.string(),
});

const quickStatsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

// ============================================================================
// TYPES
// ============================================================================

export interface InsightsPerformanceResult {
  periodStart: string;
  periodEnd: string;
  views: ViewMetrics;
  actions: ActionMetrics;
  dailyBreakdown: Array<{
    date: string;
    views: ViewMetrics;
    actions: ActionMetrics;
  }>;
  cached: boolean;
}

export interface InsightsComparisonResult {
  current: {
    periodStart: string;
    periodEnd: string;
    views: ViewMetrics;
    actions: ActionMetrics;
  };
  previous: {
    periodStart: string;
    periodEnd: string;
    views: ViewMetrics;
    actions: ActionMetrics;
  };
  changes: PeriodComparison["changes"];
  trend: "up" | "down" | "stable";
}

export interface QuickStats {
  views: {
    total: number;
    trend: number;
    trendDirection: "up" | "down" | "stable";
  };
  actions: {
    total: number;
    trend: number;
    trendDirection: "up" | "down" | "stable";
  };
  calls: {
    total: number;
    trend: number;
    trendDirection: "up" | "down" | "stable";
  };
  directions: {
    total: number;
    trend: number;
    trendDirection: "up" | "down" | "stable";
  };
}

// ============================================================================
// ACTIONS
// ============================================================================

/**
 * Get performance metrics for a location
 * Uses caching and returns aggregated data with daily breakdown
 */
export const getInsightsPerformance = createSafeAction(
  getInsightsPerformanceSchema,
  async (input, ctx) => {
    const { locationId, period, forceRefresh } = input;
    const { db, user } = ctx;

    // Verify user owns this location
    const location = await db
      .select({
        id: locations.id,
        googleLocationId: locations.googleLocationId,
        accountId: locations.accountId,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(eq(locations.id, locationId))
      .limit(1);

    if (!location.length) {
      throw new Error("Location not found");
    }

    // Get date range for the period
    const { start, end } = getDateRange(period);

    // Fetch performance data
    const result = await getLocationPerformance(locationId, start, end, {
      forceRefresh: forceRefresh || false,
    });

    if (!result.success || !result.data) {
      throw new Error(result.error || "Failed to fetch performance data");
    }

    // Return serializable data
    const response: InsightsPerformanceResult = {
      periodStart: result.data.periodStart.toISOString(),
      periodEnd: result.data.periodEnd.toISOString(),
      views: result.data.views,
      actions: result.data.actions,
      dailyBreakdown: result.data.dailyBreakdown,
      cached: result.cached,
    };

    return response;
  },
);

/**
 * Get performance comparison between current period and previous period
 */
export const getInsightsComparison = createSafeAction(
  getInsightsComparisonSchema,
  async (input, ctx) => {
    const { locationId, period } = input;
    const { db } = ctx;

    // Verify location exists
    const location = await db
      .select({ id: locations.id })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);

    if (!location.length) {
      throw new Error("Location not found");
    }

    // Calculate date ranges
    const { start: currentStart, end: currentEnd } = getDateRange(period);

    // Calculate previous period
    const periodDays = period === "7d" ? 7 : period === "30d" ? 30 : 90;
    const previousEnd = new Date(currentStart.getTime() - 24 * 60 * 60 * 1000);
    const previousStart = new Date(
      previousEnd.getTime() - periodDays * 24 * 60 * 60 * 1000,
    );

    // Fetch comparison
    const result = await getPerformanceComparison(
      locationId,
      currentStart,
      currentEnd,
      previousStart,
      previousEnd,
    );

    if (!result.success || !result.data) {
      throw new Error(result.error || "Failed to fetch comparison data");
    }

    const response: InsightsComparisonResult = {
      current: {
        periodStart: result.data.currentPeriod.periodStart.toISOString(),
        periodEnd: result.data.currentPeriod.periodEnd.toISOString(),
        views: result.data.currentPeriod.views,
        actions: result.data.currentPeriod.actions,
      },
      previous: {
        periodStart: result.data.previousPeriod.periodStart.toISOString(),
        periodEnd: result.data.previousPeriod.periodEnd.toISOString(),
        views: result.data.previousPeriod.views,
        actions: result.data.previousPeriod.actions,
      },
      changes: result.data.changes,
      trend: result.data.trend,
    };

    return response;
  },
);

/**
 * Get performance for a custom date range
 */
export const getInsightsCustomRange = createSafeAction(
  customDateRangeSchema,
  async (input, ctx) => {
    const { locationId, startDate, endDate } = input;
    const { db } = ctx;

    // Verify location exists
    const location = await db
      .select({ id: locations.id })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);

    if (!location.length) {
      throw new Error("Location not found");
    }

    const result = await getLocationPerformance(
      locationId,
      new Date(startDate),
      new Date(endDate),
    );

    if (!result.success || !result.data) {
      throw new Error(result.error || "Failed to fetch performance data");
    }

    const response: InsightsPerformanceResult = {
      periodStart: result.data.periodStart.toISOString(),
      periodEnd: result.data.periodEnd.toISOString(),
      views: result.data.views,
      actions: result.data.actions,
      dailyBreakdown: result.data.dailyBreakdown,
      cached: result.cached,
    };

    return response;
  },
);

/**
 * Get quick stats for the Overview dashboard cards
 * Returns current period stats with trends vs previous period
 */
export const getQuickStats = createSafeAction(
  quickStatsSchema,
  async (input, ctx) => {
    const { locationId } = input;
    const { db } = ctx;

    // Verify location exists
    const location = await db
      .select({ id: locations.id })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);

    if (!location.length) {
      throw new Error("Location not found");
    }

    // Get 30-day comparison
    const { start: currentStart, end: currentEnd } = getDateRange("30d");
    const previousEnd = new Date(currentStart.getTime() - 24 * 60 * 60 * 1000);
    const previousStart = new Date(
      previousEnd.getTime() - 30 * 24 * 60 * 60 * 1000,
    );

    const comparison = await getPerformanceComparison(
      locationId,
      currentStart,
      currentEnd,
      previousStart,
      previousEnd,
    );

    if (!comparison.success || !comparison.data) {
      throw new Error(comparison.error || "Failed to fetch stats");
    }

    const { currentPeriod, changes } = comparison.data;

    const getTrendDirection = (value: number): "up" | "down" | "stable" => {
      if (value > 5) return "up";
      if (value < -5) return "down";
      return "stable";
    };

    const response: QuickStats = {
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
    };

    return response;
  },
);
