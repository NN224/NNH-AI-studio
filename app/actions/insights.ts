"use server";

// app/actions/insights.ts
// Server Actions for Insights Engine v3.0
// Provides type-safe actions for fetching performance data, geo-grid, and AI insights

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { eq, and } from "drizzle-orm";
import { locations, googleAccounts } from "@/lib/db/schema";
import {
  getLocationPerformance,
  getPerformanceComparison,
  getDateRange,
  getSearchKeywords,
} from "@/lib/google/performance-service";
import type {
  ViewMetrics,
  ActionMetrics,
  PeriodComparison,
  ProcessedSearchKeyword,
} from "@/lib/google/types/performance";

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * Thresholds for determining trend direction
 */
const TREND_THRESHOLDS = {
  /** Percentage change above this is considered "up" */
  UP_THRESHOLD: 5,
  /** Percentage change below this is considered "down" */
  DOWN_THRESHOLD: -5,
} as const;

// ============================================================================
// HELPERS
// ============================================================================

type InsightsDb = typeof import("@/lib/db").db;

/**
 * Verify user owns a location through ownership chain:
 * user → googleAccounts → locations
 */
async function verifyLocationOwnership(
  db: InsightsDb,
  userId: string,
  locationId: string,
): Promise<{ isOwner: boolean; locationId?: string }> {
  const result = await db
    .select({ locationId: locations.id })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(eq(locations.id, locationId), eq(googleAccounts.profileId, userId)),
    )
    .limit(1);

  return result.length === 0
    ? { isOwner: false }
    : { isOwner: true, locationId: result[0].locationId };
}

/**
 * Get owned location data - helper for actions that need location details
 * Currently unused but kept for future use
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
async function getOwnedLocation(
  db: InsightsDb,
  userId: string,
  locationId: string,
): Promise<{
  id: string;
  googleLocationId: string;
  accountId: string;
} | null> {
  const result = await db
    .select({
      id: locations.id,
      googleLocationId: locations.googleLocationId,
      accountId: locations.accountId,
    })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(eq(locations.id, locationId), eq(googleAccounts.profileId, userId)),
    )
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

// ============================================================================
// SCHEMAS
// ============================================================================

const getInsightsPerformanceSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  period: z
    .enum(["7d", "30d", "90d", "thisMonth", "lastMonth", "thisYear"])
    .default("30d"),
  forceRefresh: z.boolean().optional().default(false),
  // Note: AbortSignal cannot be serialized across server boundary
  // Use client-side cancellation or a separate cancel endpoint instead
});

const getInsightsComparisonSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  period: z.enum(["7d", "30d", "90d"]).default("30d"),
});

const customDateRangeSchema = z
  .object({
    locationId: z.string().uuid("Invalid location ID"),
    startDate: z.string().datetime("Invalid start date format"),
    endDate: z.string().datetime("Invalid end date format"),
  })
  .refine((data) => new Date(data.endDate) > new Date(data.startDate), {
    message: "End date must be after start date",
    path: ["endDate"],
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
    const { isOwner } = await verifyLocationOwnership(db, user.id, locationId);

    if (!isOwner) {
      throw new Error("Location not found or unauthorized");
    }

    // Get date range for the period
    const { start, end } = getDateRange(period);

    // Fetch performance data
    const result = await getLocationPerformance(locationId, start, end, {
      forceRefresh: forceRefresh ?? false,
    });

    if (
      result.success !== true ||
      result.data === null ||
      result.data === undefined
    ) {
      throw new Error(result.error ?? "Failed to fetch performance data");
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
    const { db, user } = ctx;

    // Verify user owns this location
    const { isOwner } = await verifyLocationOwnership(db, user.id, locationId);

    if (!isOwner) {
      throw new Error("Location not found or unauthorized");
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

    if (
      result.success !== true ||
      result.data === null ||
      result.data === undefined
    ) {
      throw new Error(result.error ?? "Failed to fetch comparison data");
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
    const { db, user } = ctx;

    // Verify user owns this location
    const { isOwner } = await verifyLocationOwnership(db, user.id, locationId);

    if (!isOwner) {
      throw new Error("Location not found or unauthorized");
    }

    const result = await getLocationPerformance(
      locationId,
      new Date(startDate),
      new Date(endDate),
    );

    if (
      result.success !== true ||
      result.data === null ||
      result.data === undefined
    ) {
      throw new Error(result.error ?? "Failed to fetch performance data");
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
    const { db, user } = ctx;

    // Verify user owns this location
    const { isOwner } = await verifyLocationOwnership(db, user.id, locationId);

    if (!isOwner) {
      throw new Error("Location not found or unauthorized");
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

    if (
      comparison.success !== true ||
      comparison.data === null ||
      comparison.data === undefined
    ) {
      throw new Error(comparison.error ?? "Failed to fetch stats");
    }

    const { currentPeriod, changes } = comparison.data;

    const getTrendDirection = (value: number): "up" | "down" | "stable" => {
      if (value > TREND_THRESHOLDS.UP_THRESHOLD) return "up";
      if (value < TREND_THRESHOLDS.DOWN_THRESHOLD) return "down";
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

// ============================================================================
// SEARCH KEYWORDS ACTIONS
// ============================================================================

/** Compute max year for validation (current year + 5 years) */
function getMaxYear(): number {
  return new Date().getFullYear() + 5;
}

// Cache schema at module level to avoid re-evaluating getMaxYear on each call
const searchKeywordsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  year: z.number().int().min(2020).max(getMaxYear()).optional(),
  month: z.number().int().min(1).max(12).optional(),
});

// Keep function for backward compatibility, but return cached schema
const getSearchKeywordsSchema = (): typeof searchKeywordsSchema =>
  searchKeywordsSchema;

/**
 * Result type for search keywords action
 */
export interface SearchKeywordsActionResult {
  month: string;
  totalImpressions: number;
  keywords: ProcessedSearchKeyword[];
  keywordCount: number;
}

/**
 * Get search keywords that customers used to find the business
 * Returns monthly impressions data from Google's searchkeywords API
 */
export const getSearchKeywordsAction = createSafeAction(
  getSearchKeywordsSchema(),
  async (input, ctx) => {
    const { locationId, year, month } = input;
    const { db, user } = ctx;

    // Verify user owns this location
    const { isOwner } = await verifyLocationOwnership(db, user.id, locationId);

    if (!isOwner) {
      throw new Error("Location not found or unauthorized");
    }

    // Fetch search keywords from Google API
    const result = await getSearchKeywords(locationId, year, month);

    if (
      result.success !== true ||
      result.data === null ||
      result.data === undefined
    ) {
      throw new Error(result.error ?? "Failed to fetch search keywords");
    }

    const response: SearchKeywordsActionResult = {
      month: result.data.month,
      totalImpressions: result.data.totalImpressions,
      keywords: result.data.keywords,
      keywordCount: result.data.keywordCount,
    };

    return response;
  },
);
