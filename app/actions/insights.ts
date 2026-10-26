"use server";

// app/actions/insights.ts
// Server Actions for Insights Engine v3.0
// Provides type-safe actions for fetching performance data, geo-grid, and AI insights

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { eq, and } from "drizzle-orm";
import { locations, googleAccounts } from "@/lib/db/schema";
import { INSIGHTS_PERIODS } from "@/lib/types/insights";
import {
  getPerformanceComparison,
  getDateRange,
  getSearchKeywords,
} from "@/lib/google/performance-service";
import { getPeriodDays } from "@/lib/google/performance-summary";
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

// ============================================================================
// SCHEMAS
// ============================================================================

const getInsightsPerformanceSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  period: z.enum(INSIGHTS_PERIODS).default("30d"),
  forceRefresh: z.boolean().optional(),
});

const quickStatsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  period: z.enum(INSIGHTS_PERIODS).default("30d"),
  forceRefresh: z.boolean().optional(),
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
  /** The equally long period before, with the percentage changes against it. */
  previousPeriod?: { views: ViewMetrics; actions: ActionMetrics };
  changes?: PeriodComparison["changes"];
  cached: boolean;
  lastCompleteDate?: string | null;
  hasData?: boolean;
}

export interface QuickStats {
  views: {
    total: number;
    trend: number | null;
    trendDirection: "up" | "down" | "stable";
  };
  actions: {
    total: number;
    trend: number | null;
    trendDirection: "up" | "down" | "stable";
  };
  calls: {
    total: number;
    trend: number | null;
    trendDirection: "up" | "down" | "stable";
  };
  directions: {
    total: number;
    trend: number | null;
    trendDirection: "up" | "down" | "stable";
  };
  lastCompleteDate?: string | null;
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
    const range = getDateRange(period);
    const currentStart = range.start;
    const currentEnd = range.end;

    const daysDiff = getPeriodDays(period);

    // Use date arithmetic instead of milliseconds (DST-safe)
    const previousEnd = new Date(currentStart);
    previousEnd.setDate(previousEnd.getDate() - 1);

    const previousStart = new Date(previousEnd);
    previousStart.setDate(previousStart.getDate() - daysDiff + 1);

    // Fetch comparison anchored on the same last complete date published by Google
    const comparison = await getPerformanceComparison(
      locationId,
      currentStart,
      currentEnd,
      previousStart,
      previousEnd,
      { forceRefresh: forceRefresh ?? false },
    );

    if (
      comparison.success !== true ||
      comparison.data === null ||
      comparison.data === undefined
    ) {
      throw new Error(comparison.error ?? "Failed to fetch performance data");
    }

    const { currentPeriod, previousPeriod, changes, lastCompleteDate } =
      comparison.data;
    const hasData =
      currentPeriod.hasData ??
      (currentPeriod.views.total > 0 || currentPeriod.actions.total > 0);

    // Return serializable data covering the exact same complete days as comparison
    const response: InsightsPerformanceResult = {
      periodStart: currentPeriod.periodStart.toISOString(),
      periodEnd: currentPeriod.periodEnd.toISOString(),
      views: currentPeriod.views,
      actions: currentPeriod.actions,
      dailyBreakdown: currentPeriod.dailyBreakdown,
      previousPeriod: {
        views: previousPeriod.views,
        actions: previousPeriod.actions,
      },
      changes,
      cached: false,
      lastCompleteDate,
      hasData,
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
    const { locationId, period, forceRefresh } = input;
    const { db, user } = ctx;

    // Verify user owns this location
    const { isOwner } = await verifyLocationOwnership(db, user.id, locationId);

    if (!isOwner) {
      throw new Error("Location not found or unauthorized");
    }

    // Get date range for the period
    const range = getDateRange(period);
    const currentStart = range.start;
    const currentEnd = range.end;

    const daysDiff = getPeriodDays(period);

    // Use date arithmetic instead of milliseconds (DST-safe)
    const previousEnd = new Date(currentStart);
    previousEnd.setDate(previousEnd.getDate() - 1);

    const previousStart = new Date(previousEnd);
    previousStart.setDate(previousStart.getDate() - daysDiff + 1);

    const comparison = await getPerformanceComparison(
      locationId,
      currentStart,
      currentEnd,
      previousStart,
      previousEnd,
      { forceRefresh: forceRefresh ?? false },
    );

    if (
      comparison.success !== true ||
      comparison.data === null ||
      comparison.data === undefined
    ) {
      throw new Error(comparison.error ?? "Failed to fetch stats");
    }

    const { currentPeriod, changes } = comparison.data;

    const getTrendDirection = (
      value: number | null,
    ): "up" | "down" | "stable" => {
      if (value === null) return "stable";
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
      lastCompleteDate: comparison.data.lastCompleteDate,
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

// ============================================================================
// LOCATION CARD SUMMARY
// ============================================================================

const locationCardSummarySchema = z.object({
  locationId: z.string().uuid(),
});

/**
 * Last 7 complete days vs the 7 before, computed exactly like Overview, for
 * the location cards on the Locations page.
 */
export const getLocationCardPerformance = createSafeAction(
  locationCardSummarySchema,
  async (
    input,
    ctx,
  ): Promise<{
    totalViews: number;
    totalActions: number;
    viewsTrend: number | null;
    actionsTrend: number | null;
  } | null> => {
    if (
      (await ctx.helpers.verifyLocationOwnership(input.locationId)) !== true
    ) {
      throw new Error("Location not found or unauthorized");
    }
    const currentRange = getDateRange("7d");
    const previousEnd = new Date(currentRange.start.getTime() - 1);
    const previousStart = new Date(
      previousEnd.getTime() - 7 * 24 * 60 * 60 * 1000,
    );
    const result = await getPerformanceComparison(
      input.locationId,
      currentRange.start,
      currentRange.end,
      previousStart,
      previousEnd,
    );
    if (!result.success || !result.data) return null;
    const { currentPeriod, changes } = result.data;
    return {
      totalViews: currentPeriod.views.total,
      totalActions: currentPeriod.actions.total,
      viewsTrend: changes.views.total,
      actionsTrend: changes.actions.total,
    };
  },
);
