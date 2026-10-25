// app/data/overview.ts
// Data Access Layer for the Overview performance numbers (7 days vs the 7 before).

import { logger } from "@/lib/logger";
import { isValidUUID } from "@/lib/utils/validation";
import {
  getPerformanceComparison,
  getDateRange,
} from "@/lib/google/performance-service";
import type { PeriodComparison } from "@/lib/google/types/performance";

/**
 * Performance data for the overview hub
 * Compares this week vs last week using Google Business Profile API
 */
type OverviewPerformanceData = {
  comparison: PeriodComparison;
} | null;

// ============================================================================
// Performance Data for Overview Dashboard
// ============================================================================

/**
 * Get performance comparison (this week vs last week) for overview dashboard
 *
 * Fetches real Google Business Profile metrics via getPerformanceComparison.
 * No auth check needed here — caller (page.tsx) already verifies via getLocation.
 *
 * @param locationId - The location UUID
 * @returns Performance comparison data, or null if unavailable
 */
export async function getOverviewPerformance(
  locationId: string,
): Promise<OverviewPerformanceData> {
  if (!isValidUUID(locationId)) {
    return null;
  }

  try {
    const currentRange = getDateRange("7d");
    const previousEnd = new Date(currentRange.start.getTime() - 1);
    const previousStart = new Date(
      previousEnd.getTime() - 7 * 24 * 60 * 60 * 1000,
    );

    const result = await getPerformanceComparison(
      locationId,
      currentRange.start,
      currentRange.end,
      previousStart,
      previousEnd,
    );

    if (!result.success || !result.data) {
      logger.warn({
        action: "getOverviewPerformance",
        error: result.error ?? "No data",
        locationId,
      });
      return null;
    }

    return { comparison: result.data };
  } catch (error) {
    logger.error({
      action: "getOverviewPerformance",
      error: error instanceof Error ? error.message : "Unknown error",
      locationId,
    });
    return null;
  }
}
