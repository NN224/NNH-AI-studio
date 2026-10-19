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
  cached: boolean;
  lastCompleteDate?: string | null;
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
  lastCompleteDate?: string | null;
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
    const start = range.start;
    const end = range.end;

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
      lastCompleteDate: result.data.lastCompleteDate,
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

    // Calculate previous period (same duration, immediately before)
    // For single-day periods, duration is 0, so we need at least 1 day
    const daysDiff = Math.max(
      1,
      Math.round(
        (currentEnd.getTime() - currentStart.getTime()) / (24 * 60 * 60 * 1000),
      ) + 1,
    );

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
