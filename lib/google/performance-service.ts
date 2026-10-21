// lib/google/performance-service.ts
// Service for fetching and caching Google Business Profile Performance metrics
// API: https://developers.google.com/my-business/reference/performance/rest

import { db } from "@/lib/db";
import { locationPerformanceCache, locations } from "@/lib/db/schema";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { logger, logWarn } from "@/lib/logger";
import {
  getValidAccessToken,
  GoogleApiError,
  safeGoogleFetch,
} from "./api-client";
import {
  type GooglePerformanceResponse,
  type GoogleMetricType,
  type AggregatedMetrics,
  type CachedPerformanceMetrics,
  type ProcessedDailyMetric,
  type ViewMetrics,
  type ActionMetrics,
  type PerformanceServiceResult,
  type PeriodComparison,
  type GoogleSearchKeywordsResponse,
  type SearchKeywordsResult,
  type SearchKeywordsServiceResult,
  type ProcessedSearchKeyword,
  type SearchKeywordCount,
  DEFAULT_METRICS,
  CACHE_DURATION_HOURS,
  formatDateString,
  parseMetricValue,
  googleDateToDate,
} from "./types/performance";
import {
  lastCompleteDate,
  trimTrailingUnpublished,
  comparableWindows,
  percentChange,
  fillMissingDays,
} from "./performance-window";
import { logError } from "@/lib/logger";

// ============================================================================
// CONSTANTS
// ============================================================================

const PERFORMANCE_API_BASE =
  "https://businessprofileperformance.googleapis.com/v1";

// ============================================================================
// MAIN SERVICE FUNCTIONS
// ============================================================================

/**
 * Normalize Date to UTC midnight (date-only boundary, no times or ms)
 */
function toDateOnlyUtc(date: Date): Date {
  const str = formatDateString(date);
  return new Date(`${str}T00:00:00.000Z`);
}

/**
 * Get performance metrics for a location with caching
 * This is the main entry point for fetching performance data
 */
export async function getLocationPerformance(
  locationId: string,
  startDate: Date,
  endDate: Date,
  options?: {
    forceRefresh?: boolean;
    metrics?: GoogleMetricType[];
  },
): Promise<PerformanceServiceResult> {
  try {
    const normStart = toDateOnlyUtc(startDate);
    const normEnd = toDateOnlyUtc(endDate);

    // 1. Check cache first (unless force refresh)
    if ((options?.forceRefresh ?? false) === false) {
      const cached = await getCachedPerformance(locationId, normStart, normEnd);
      if (cached !== null && cached !== undefined) {
        // Detect missing expiresAt and treat as cache miss
        if (!cached.expiresAt) {
          logger.warn({
            action: "performance-cache-missing-expiry",
            locationId,
            missingExpiresAt: true,
          });
          // Treat as cache miss - fall through to fetch from API
        } else {
          // Valid cache entry with expiresAt
          return {
            success: true,
            data: cached,
            cached: true,
            cacheExpiry: cached.expiresAt,
            hasData: cached.hasData,
          };
        }
      }
    }

    // 2. Get location details with Google account
    const location = await db.query.locations.findFirst({
      where: eq(locations.id, locationId),
      with: {
        account: true,
      },
    });

    if (!location) {
      return {
        success: false,
        cached: false,
        error: "Location not found",
        isRetryable: false,
      };
    }

    if (location.account === null || location.account === undefined) {
      return {
        success: false,
        cached: false,
        error: "No Google account linked to this location",
        isRetryable: false,
      };
    }

    // 3. Get valid access token
    const accessToken = await getValidAccessToken({
      id: location.account.id,
      accessToken: location.account.accessToken,
      refreshToken: location.account.refreshToken,
      tokenExpiresAt: location.account.tokenExpiresAt,
    });

    if ((accessToken ?? "") === "") {
      return {
        success: false,
        cached: false,
        error:
          "Failed to get valid access token. Please reconnect your Google account.",
        isRetryable: false,
      };
    }

    // 4. Fetch from Google API
    const googleLocationName = location.googleLocationId;
    if ((googleLocationName ?? "") === "") {
      return {
        success: false,
        cached: false,
        error: "Location does not have a Google location ID",
        isRetryable: false,
      };
    }

    const metrics = await fetchPerformanceFromGoogle(
      googleLocationName!,
      accessToken!,
      normStart,
      normEnd,
      options?.metrics || DEFAULT_METRICS,
    );

    // 5. Cache the results
    await cachePerformanceData(locationId, normStart, normEnd, metrics);

    return {
      success: true,
      data: metrics,
      cached: false,
      cacheExpiry: new Date(Date.now() + CACHE_DURATION_HOURS * 60 * 60 * 1000),
      hasData: metrics.hasData,
    };
  } catch (error) {
    logError("[Performance Service] Error fetching performance:", error);

    if (error instanceof GoogleApiError) {
      return {
        success: false,
        cached: false,
        error: `Google API Error: ${error.message}`,
        isRetryable: error.isRetryable ?? false,
      };
    }

    return {
      success: false,
      cached: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
      isRetryable: false,
    };
  }
}

/**
 * Get performance comparison between two periods.
 * Builds comparison periods from the last complete date with equal lengths.
 */
export async function getPerformanceComparison(
  locationId: string,
  currentStart: Date,
  currentEnd: Date,
  _previousStart?: Date,
  _previousEnd?: Date,
  options?: { forceRefresh?: boolean },
): Promise<{ success: boolean; data?: PeriodComparison; error?: string }> {
  try {
    const normStart = toDateOnlyUtc(currentStart);
    const normEnd = toDateOnlyUtc(currentEnd);

    // Calculate requested duration in calendar days
    const days = Math.max(
      1,
      Math.round(
        (normEnd.getTime() - normStart.getTime()) / (24 * 60 * 60 * 1000),
      ) + 1,
    );

    // Fetch initial current period to determine published date boundary
    const initialCurrentResult = await getLocationPerformance(
      locationId,
      normStart,
      normEnd,
      options,
    );

    if (!initialCurrentResult.success || !initialCurrentResult.data) {
      return {
        success: false,
        error:
          (initialCurrentResult.error ?? "") !== ""
            ? initialCurrentResult.error
            : "Failed to fetch current period",
      };
    }

    // Determine the last complete date (ignoring trailing unpublished zeros)
    const effectiveLastComplete =
      initialCurrentResult.data.lastCompleteDate ||
      lastCompleteDate(initialCurrentResult.data.dailyBreakdown || []);

    let currentPeriodMetrics = initialCurrentResult.data;
    let previousPeriodMetrics: AggregatedMetrics | undefined;

    if (effectiveLastComplete) {
      // Build comparable windows of equal lengths ending at effectiveLastComplete
      const windows = comparableWindows(effectiveLastComplete, days);
      const curStart = new Date(`${windows.current.start}T00:00:00.000Z`);
      const curEnd = new Date(`${windows.current.end}T00:00:00.000Z`);
      const prevStart = new Date(`${windows.previous.start}T00:00:00.000Z`);
      const prevEnd = new Date(`${windows.previous.end}T00:00:00.000Z`);

      // If comparable current window shifted from initial query range, refetch
      if (
        windows.current.start !== formatDateString(normStart) ||
        windows.current.end !== formatDateString(normEnd)
      ) {
        const curResult = await getLocationPerformance(
          locationId,
          curStart,
          curEnd,
          options,
        );
        if (curResult.success && curResult.data) {
          currentPeriodMetrics = curResult.data;
        }
      }

      const prevResult = await getLocationPerformance(
        locationId,
        prevStart,
        prevEnd,
        options,
      );
      if (!prevResult.success || !prevResult.data) {
        previousPeriodMetrics = {
          periodStart: prevStart,
          periodEnd: prevEnd,
          views: {
            total: 0,
            maps_desktop: 0,
            maps_mobile: 0,
            search_desktop: 0,
            search_mobile: 0,
          },
          actions: {
            total: 0,
            calls: 0,
            website: 0,
            directions: 0,
            bookings: 0,
          },
          dailyBreakdown: [],
          lastCompleteDate: null,
          hasData: false,
        };
      } else {
        previousPeriodMetrics = prevResult.data;
      }
    } else {
      // Fallback when all days are zero. Derive the previous window from the
      // current one so both always span the same number of days; caller-built
      // previous dates can drift by a day across timezones.
      const fallbackWindows = comparableWindows(formatDateString(normEnd), days);
      const prevStart = new Date(
        `${fallbackWindows.previous.start}T00:00:00.000Z`,
      );
      const prevEnd = new Date(`${fallbackWindows.previous.end}T00:00:00.000Z`);
      const prevResult = await getLocationPerformance(
        locationId,
        prevStart,
        prevEnd,
        options,
      );
      if (!prevResult.success || !prevResult.data) {
        previousPeriodMetrics = {
          periodStart: prevStart,
          periodEnd: prevEnd,
          views: {
            total: 0,
            maps_desktop: 0,
            maps_mobile: 0,
            search_desktop: 0,
            search_mobile: 0,
          },
          actions: {
            total: 0,
            calls: 0,
            website: 0,
            directions: 0,
            bookings: 0,
          },
          dailyBreakdown: [],
          lastCompleteDate: null,
          hasData: false,
        };
      } else {
        previousPeriodMetrics = prevResult.data;
      }
    }

    // Calculate changes using percentChange
    const comparison = calculatePeriodComparison(
      currentPeriodMetrics,
      previousPeriodMetrics,
    );

    return { success: true, data: comparison };
  } catch (error) {
    logError("[Performance Service] Error comparing periods:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// ============================================================================
// GOOGLE API FUNCTIONS
// ============================================================================

/**
 * Fetch performance metrics directly from Google API
 * Uses fetchMultiDailyMetricsTimeSeries for multiple metrics
 */
async function fetchPerformanceFromGoogle(
  googleLocationName: string,
  accessToken: string,
  startDate: Date,
  endDate: Date,
  metrics: GoogleMetricType[],
): Promise<AggregatedMetrics> {
  // Build the API URL for fetchMultiDailyMetricsTimeSeries
  // Format: locations/{locationId}
  const locationPath = googleLocationName.startsWith("locations/")
    ? googleLocationName
    : `locations/${googleLocationName}`;

  const url = new URL(
    `${PERFORMANCE_API_BASE}/${locationPath}:fetchMultiDailyMetricsTimeSeries`,
  );

  // Add date range query parameters (using snake_case as per Google API spec)
  // See: https://developers.google.com/my-business/reference/performance/rest/v1/locations/fetchMultiDailyMetricsTimeSeries
  url.searchParams.set(
    "dailyRange.start_date.year",
    startDate.getUTCFullYear().toString(),
  );
  url.searchParams.set(
    "dailyRange.start_date.month",
    (startDate.getUTCMonth() + 1).toString(),
  );
  url.searchParams.set(
    "dailyRange.start_date.day",
    startDate.getUTCDate().toString(),
  );
  url.searchParams.set(
    "dailyRange.end_date.year",
    endDate.getUTCFullYear().toString(),
  );
  url.searchParams.set(
    "dailyRange.end_date.month",
    (endDate.getUTCMonth() + 1).toString(),
  );
  url.searchParams.set(
    "dailyRange.end_date.day",
    endDate.getUTCDate().toString(),
  );

  // Add each metric as a separate dailyMetrics parameter (repeated parameter)
  metrics.forEach((metric) => {
    url.searchParams.append("dailyMetrics", metric);
  });

  logger.info({
    action: "performance-api-fetch",
    url: url.toString(),
  });

  // Make the request using the safe wrapper
  const data = await safeGoogleFetch<GooglePerformanceResponse>(
    url.toString(),
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  // Process the response into our format
  return processGoogleResponse(data, startDate, endDate);
}

function createEmptyDailyMetric(dateStr: string): ProcessedDailyMetric {
  return {
    date: dateStr,
    views: {
      maps_desktop: 0,
      maps_mobile: 0,
      search_desktop: 0,
      search_mobile: 0,
      total: 0,
    },
    actions: {
      calls: 0,
      website: 0,
      directions: 0,
      bookings: 0,
      total: 0,
    },
  };
}

/**
 * Process Google API response into our aggregated format
 */
function processGoogleResponse(
  response: GooglePerformanceResponse,
  startDate: Date,
  endDate: Date,
): AggregatedMetrics {
  // Map to store daily data
  const dailyMap = new Map<string, ProcessedDailyMetric>();

  // Process the response
  if (
    response.multiDailyMetricTimeSeries !== undefined &&
    response.multiDailyMetricTimeSeries !== null
  ) {
    for (const series of response.multiDailyMetricTimeSeries) {
      for (const metricSeries of series.dailyMetricTimeSeries) {
        const metricType = metricSeries.dailyMetric;
        const datedValues = metricSeries.timeSeries?.datedValues ?? [];

        for (const dated of datedValues) {
          const dateStr = formatDateString(googleDateToDate(dated.date));
          const value = parseMetricValue(dated.value);

          // Get or create daily entry
          let daily = dailyMap.get(dateStr);
          if (!daily) {
            daily = createEmptyDailyMetric(dateStr);
            dailyMap.set(dateStr, daily);
          }

          // Map metric to our structure
          switch (metricType) {
            case "BUSINESS_IMPRESSIONS_DESKTOP_MAPS":
              daily.views.maps_desktop += value;
              break;
            case "BUSINESS_IMPRESSIONS_MOBILE_MAPS":
              daily.views.maps_mobile += value;
              break;
            case "BUSINESS_IMPRESSIONS_DESKTOP_SEARCH":
              daily.views.search_desktop += value;
              break;
            case "BUSINESS_IMPRESSIONS_MOBILE_SEARCH":
              daily.views.search_mobile += value;
              break;
            case "CALL_CLICKS":
              daily.actions.calls += value;
              break;
            case "WEBSITE_CLICKS":
              daily.actions.website += value;
              break;
            case "BUSINESS_DIRECTION_REQUESTS":
              daily.actions.directions += value;
              break;
            case "BUSINESS_BOOKINGS":
              daily.actions.bookings += value;
              break;
          }
        }
      }
    }
  }

  // Calculate daily totals for recorded entries
  const rawBreakdown = Array.from(dailyMap.values()).map((d) => ({
    ...d,
    views: {
      ...d.views,
      total:
        d.views.maps_desktop +
        d.views.maps_mobile +
        d.views.search_desktop +
        d.views.search_mobile,
    },
    actions: {
      ...d.actions,
      total:
        d.actions.calls +
        d.actions.website +
        d.actions.directions +
        d.actions.bookings,
    },
  }));

  // Fill missing middle days with zero metrics so chart has continuous dates
  const startStr = formatDateString(startDate);
  const endStr = formatDateString(endDate);
  const continuousDaily = fillMissingDays(
    rawBreakdown,
    startStr,
    endStr,
    createEmptyDailyMetric,
  );

  // Trim trailing unpublished days so charts don't plunge to 0
  const dailyBreakdown = trimTrailingUnpublished(continuousDaily);
  const effectiveLastCompleteDate = lastCompleteDate(dailyBreakdown);

  // Re-aggregate period totals from trimmed breakdown only
  const { views, actions } = aggregateFromDailyBreakdown(dailyBreakdown);
  const hasData = views.total > 0 || actions.total > 0;

  return {
    periodStart: startDate,
    periodEnd: endDate,
    views,
    actions,
    dailyBreakdown,
    lastCompleteDate: effectiveLastCompleteDate,
    hasData,
  };
}

// ============================================================================
// CACHE FUNCTIONS
// ============================================================================

/**
 * Get cached performance data if available and not expired
 * If cache contains a superset of the requested range, re-aggregates from dailyBreakdown
 */
async function getCachedPerformance(
  locationId: string,
  startDate: Date,
  endDate: Date,
): Promise<(AggregatedMetrics & { expiresAt?: Date }) | null> {
  try {
    const normStart = toDateOnlyUtc(startDate);
    const normEnd = toDateOnlyUtc(endDate);

    const cached = await db.query.locationPerformanceCache.findFirst({
      where: and(
        eq(locationPerformanceCache.locationId, locationId),
        lte(locationPerformanceCache.periodStart, normStart),
        gte(locationPerformanceCache.periodEnd, normEnd),
        gte(locationPerformanceCache.expiresAt, new Date()),
      ),
      orderBy: desc(locationPerformanceCache.fetchedAt),
    });

    if (!cached) return null;

    // Convert cache entry to AggregatedMetrics
    const metrics = cached.metrics as CachedPerformanceMetrics;
    const rawDailyBreakdown = metrics.dailyBreakdown || [];

    // Ensure trailing zeros from old cache entries are trimmed
    const dailyBreakdown = trimTrailingUnpublished(rawDailyBreakdown);
    const effectiveLastCompleteDate = lastCompleteDate(dailyBreakdown);

    // Check if this is an exact match or a superset
    const cachedStartTime = cached.periodStart.getTime();
    const cachedEndTime = cached.periodEnd.getTime();
    const requestedStartTime = normStart.getTime();
    const requestedEndTime = normEnd.getTime();

    const isExactMatch =
      cachedStartTime === requestedStartTime &&
      cachedEndTime === requestedEndTime;

    // If exact match
    if (isExactMatch) {
      const needsReaggregate =
        dailyBreakdown.length !== rawDailyBreakdown.length;
      const finalMetrics = needsReaggregate
        ? aggregateFromDailyBreakdown(dailyBreakdown)
        : { views: metrics.views, actions: metrics.actions };

      const hasData =
        finalMetrics.views.total > 0 || finalMetrics.actions.total > 0;

      return {
        periodStart: cached.periodStart,
        periodEnd: cached.periodEnd,
        views: finalMetrics.views,
        actions: finalMetrics.actions,
        dailyBreakdown,
        lastCompleteDate: effectiveLastCompleteDate,
        expiresAt: cached.expiresAt,
        hasData,
      };
    }

    // For superset, filter dailyBreakdown and re-aggregate totals
    const startStr = formatDateString(normStart);
    const endStr = formatDateString(normEnd);

    // Filter dailyBreakdown to only include dates in the requested range
    const filteredBreakdown = dailyBreakdown.filter((day) => {
      const dayDate = day.date;
      return dayDate >= startStr && dayDate <= endStr;
    });

    const subsetTrimmed = trimTrailingUnpublished(filteredBreakdown);
    const subsetLastComplete = lastCompleteDate(subsetTrimmed);
    const aggregated = aggregateFromDailyBreakdown(subsetTrimmed);

    logger.info({
      action: "performance-cache-subset",
      locationId,
      cachedRange: `${formatDateString(cached.periodStart)} to ${formatDateString(cached.periodEnd)}`,
      requestedRange: `${startStr} to ${endStr}`,
      filteredDays: subsetTrimmed.length,
    });

    const hasData =
      aggregated.views.total > 0 || aggregated.actions.total > 0;

    return {
      periodStart: normStart,
      periodEnd: normEnd,
      views: aggregated.views,
      actions: aggregated.actions,
      dailyBreakdown: subsetTrimmed,
      lastCompleteDate: subsetLastComplete,
      expiresAt: cached.expiresAt,
      hasData,
    };
  } catch (error) {
    logError("[Performance Service] Error reading cache:", error);
    return null;
  }
}

/**
 * Aggregate totals from daily breakdown data
 */
function aggregateFromDailyBreakdown(
  breakdown: Array<{
    date: string;
    views: ViewMetrics;
    actions: ActionMetrics;
  }>,
): { views: ViewMetrics; actions: ActionMetrics } {
  const views: ViewMetrics = {
    total: 0,
    maps_desktop: 0,
    maps_mobile: 0,
    search_desktop: 0,
    search_mobile: 0,
  };

  const actions: ActionMetrics = {
    total: 0,
    calls: 0,
    website: 0,
    directions: 0,
    bookings: 0,
  };

  for (const day of breakdown) {
    // Aggregate views
    views.total += day.views.total;
    views.maps_desktop += day.views.maps_desktop;
    views.maps_mobile += day.views.maps_mobile;
    views.search_desktop += day.views.search_desktop;
    views.search_mobile += day.views.search_mobile;

    // Aggregate actions
    actions.total += day.actions.total;
    actions.calls += day.actions.calls;
    actions.website += day.actions.website;
    actions.directions += day.actions.directions;
    actions.bookings += day.actions.bookings;
  }

  return { views, actions };
}

/**
 * Cache performance data in the database with date-only boundaries
 */
async function cachePerformanceData(
  locationId: string,
  startDate: Date,
  endDate: Date,
  metrics: AggregatedMetrics,
): Promise<void> {
  try {
    const normStart = toDateOnlyUtc(startDate);
    const normEnd = toDateOnlyUtc(endDate);

    const cacheData: CachedPerformanceMetrics = {
      views: metrics.views,
      actions: metrics.actions,
      dailyBreakdown: metrics.dailyBreakdown,
    };

    await db
      .insert(locationPerformanceCache)
      .values({
        locationId,
        periodStart: normStart,
        periodEnd: normEnd,
        metrics: cacheData,
        totalViews: metrics.views.total,
        totalActions: metrics.actions.total,
        source: "google_api",
        fetchedAt: new Date(),
        expiresAt: new Date(Date.now() + CACHE_DURATION_HOURS * 60 * 60 * 1000),
      })
      .onConflictDoUpdate({
        target: [
          locationPerformanceCache.locationId,
          locationPerformanceCache.periodStart,
          locationPerformanceCache.periodEnd,
        ],
        set: {
          metrics: cacheData,
          totalViews: metrics.views.total,
          totalActions: metrics.actions.total,
          fetchedAt: new Date(),
          expiresAt: new Date(
            Date.now() + CACHE_DURATION_HOURS * 60 * 60 * 1000,
          ),
        },
      });

    logger.info({
      action: "performance-cache-write",
      locationId,
    });
  } catch (error) {
    // Log but don't throw - caching failure shouldn't break the flow
    logError("[Performance Service] Error caching data:", error);
  }
}

// ============================================================================
// SEARCH KEYWORDS FUNCTIONS
// ============================================================================

/**
 * Get search keywords that customers used to find the business
 * Uses the searchkeywords.impressions.monthly API endpoint
 *
 * @param locationId - Our internal location ID
 * @param year - Year for the monthly data (defaults to current year)
 * @param month - Month for the monthly data (1-12, defaults to previous month)
 */
/**
 * Helper: Compute target year and month for search keywords
 * Defaults to previous month since current month usually has incomplete data
 */
function getPreviousMonthYear(
  year?: number,
  month?: number,
): {
  year: number;
  month: number;
} {
  const now = new Date();

  if (year !== undefined && month !== undefined) {
    // Both provided - use them directly
    return { year, month };
  }

  if (month !== undefined) {
    // Only month provided - use current year
    return { year: now.getFullYear(), month };
  }

  // Default to previous month
  const currentMonth = now.getMonth(); // 0-11

  if (currentMonth === 0) {
    // January -> use December of previous year
    return { year: now.getFullYear() - 1, month: 12 };
  } else {
    // Any other month -> use previous month
    return { year: now.getFullYear(), month: currentMonth };
  }
}

export async function getSearchKeywords(
  locationId: string,
  year?: number,
  month?: number,
): Promise<SearchKeywordsServiceResult> {
  try {
    // Get target year and month using helper
    const { year: targetYear, month: targetMonth } = getPreviousMonthYear(
      year,
      month,
    );

    const now = new Date();
    const isCurrentMonth =
      targetYear === now.getUTCFullYear() &&
      targetMonth === now.getUTCMonth() + 1;
    const revalidate = isCurrentMonth ? 21600 : 86400;

    const fetchCachedKeywords = unstable_cache(
      async () => {
        // Get location details with Google account
        const location = await db.query.locations.findFirst({
          where: eq(locations.id, locationId),
          with: {
            account: true,
          },
        });

        if (!location) {
          throw new Error("Location not found");
        }

        if (location.account === null || location.account === undefined) {
          throw new Error("No Google account linked to this location");
        }

        // Get valid access token
        const accessToken = await getValidAccessToken({
          id: location.account.id,
          accessToken: location.account.accessToken,
          refreshToken: location.account.refreshToken,
          tokenExpiresAt: location.account.tokenExpiresAt,
        });

        if ((accessToken ?? "") === "") {
          throw new Error(
            "Failed to get valid access token. Please reconnect your Google account.",
          );
        }

        // Get Google location name
        const googleLocationName = location.googleLocationId;
        if ((googleLocationName ?? "") === "") {
          throw new Error("Location does not have a Google location ID");
        }

        // Fetch keywords from Google API
        const keywords = await fetchSearchKeywordsFromGoogle(
          googleLocationName!,
          accessToken!,
          targetYear,
          targetMonth,
        );

        // Score keyword relevance against business category and name
        return scoreKeywordRelevance(
          keywords,
          location.primaryCategory ?? "",
          location.locationName,
        );
      },
      ["gbp-search-keywords", locationId, String(targetYear), String(targetMonth)],
      { revalidate },
    );

    const scoredKeywords = await fetchCachedKeywords();

    return {
      success: true,
      data: scoredKeywords,
      cached: false,
    };
  } catch (error) {
    logError("[Search Keywords] Error fetching keywords:", error);

    if (error instanceof GoogleApiError) {
      // Use the error object's own isRetryable property
      return {
        success: false,
        cached: false,
        error: `Google API Error: ${error.message}`,
        isRetryable: error.isRetryable,
      };
    }

    return {
      success: false,
      cached: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
      isRetryable: false,
    };
  }
}

/**
 * Fetch search keywords directly from Google API
 * Endpoint: GET /v1/locations/{locationId}/searchkeywords/impressions/monthly
 */
async function fetchSearchKeywordsFromGoogle(
  googleLocationName: string,
  accessToken: string,
  year: number,
  month: number,
): Promise<SearchKeywordsResult> {
  // Build the API URL
  const locationPath = googleLocationName.startsWith("locations/")
    ? googleLocationName
    : `locations/${googleLocationName}`;

  const url = new URL(
    `${PERFORMANCE_API_BASE}/${locationPath}/searchkeywords/impressions/monthly`,
  );

  // Add month filter
  url.searchParams.set("monthlyRange.startMonth.year", year.toString());
  url.searchParams.set("monthlyRange.startMonth.month", month.toString());
  url.searchParams.set("monthlyRange.endMonth.year", year.toString());
  url.searchParams.set("monthlyRange.endMonth.month", month.toString());
  url.searchParams.set("pageSize", "100"); // Get top 100 keywords

  logger.info({
    action: "search-keywords-api-fetch",
    url: url.toString(),
  });

  // Fetch all pages
  const rawCounts: SearchKeywordCount[] = [];
  let nextPageToken: string | undefined;
  const MAX_PAGES = 20;
  const MAX_KEYWORDS = 1000;
  let pageCount = 0;

  do {
    pageCount += 1;
    if (pageCount > MAX_PAGES) {
      logWarn(
        `[Search Keywords API] Pagination limit reached (${MAX_PAGES} pages). Stopping early.`,
      );
      break;
    }

    if ((nextPageToken ?? "") !== "") {
      url.searchParams.set("pageToken", nextPageToken!);
    }

    const data = await safeGoogleFetch<GoogleSearchKeywordsResponse>(
      url.toString(),
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    // Process keywords from this page
    if (
      data.searchKeywordsCounts !== undefined &&
      data.searchKeywordsCounts !== null
    ) {
      for (const item of data.searchKeywordsCounts) {
        rawCounts.push(item);
      }
    }

    if (rawCounts.length >= MAX_KEYWORDS) {
      logWarn(
        `[Search Keywords API] Keyword cap reached (${MAX_KEYWORDS}). Stopping early.`,
      );
      break;
    }

    nextPageToken = data.nextPageToken;
  } while ((nextPageToken ?? "") !== "");

  return processSearchKeywords(rawCounts, year, month);
}

/**
 * Process raw Google Search Keywords counts into formatted results.
 * Preserves below-threshold keywords (counts under 15) with impressions: 15
 * and isBelowThreshold: true, while excluding them from totalImpressions.
 */
export function processSearchKeywords(
  counts: SearchKeywordCount[],
  year: number,
  month: number,
): SearchKeywordsResult {
  const allKeywords: Array<{
    keyword: string;
    impressions: number;
    isBelowThreshold?: boolean;
  }> = [];

  for (const item of counts) {
    const isBelowThreshold = Boolean(
      item.insightsValue?.threshold &&
        (item.insightsValue?.value === undefined ||
          item.insightsValue?.value === null ||
          item.insightsValue?.value === ""),
    );

    const impressions = isBelowThreshold
      ? 15
      : (item.insightsValue?.value ?? "") !== ""
        ? parseInt(item.insightsValue.value!, 10)
        : 0;

    // Keep keywords with impressions > 0 (including below-threshold keywords at 15)
    if (impressions > 0) {
      allKeywords.push({
        keyword: item.searchKeyword,
        impressions,
        ...(isBelowThreshold ? { isBelowThreshold: true } : {}),
      });
    }
  }

  // Sort by impressions descending
  allKeywords.sort((a, b) => b.impressions - a.impressions);

  // Calculate total impressions - exclude below-threshold items
  const totalImpressions = allKeywords.reduce(
    (sum, k) => (k.isBelowThreshold ? sum : sum + k.impressions),
    0,
  );

  // Process into final format with percentages and ranks
  const processedKeywords: ProcessedSearchKeyword[] = allKeywords.map(
    (k, index) => ({
      id: `${year}-${month}-${index}`,
      keyword: k.keyword,
      impressions: k.impressions,
      percentage:
        totalImpressions > 0 && !k.isBelowThreshold
          ? Math.round((k.impressions / totalImpressions) * 100)
          : 0,
      rank: index + 1,
      ...(k.isBelowThreshold ? { isBelowThreshold: true } : {}),
    }),
  );

  // Format month string
  const monthStr = `${year}-${month.toString().padStart(2, "0")}`;

  logger.info({
    action: "search-keywords-processed",
    month: monthStr,
    keywordCount: processedKeywords.length,
  });

  return {
    month: monthStr,
    totalImpressions,
    keywords: processedKeywords,
    keywordCount: processedKeywords.length,
  };
}

// ============================================================================
// KEYWORD RELEVANCE SCORING
// ============================================================================

/**
 * Common location/geographic terms that indicate a keyword is location-based
 * (not necessarily irrelevant, but not a service/product keyword)
 */
const LOCATION_INDICATORS = [
  "area",
  "street",
  "road",
  "mall",
  "tower",
  "gate",
  "building",
  "industrial",
  "zone",
  "city",
  "uae",
  "dubai",
  "sharjah",
  "ajman",
  "abu dhabi",
  "ras al khaimah",
  "fujairah",
  "umm al quwain",
  "al ain",
  "united arab emirates",
  "emirates",
  // Arabic location terms
  "شارع",
  "منطقة",
  "مول",
  "برج",
  "مدينة",
  "صناعية",
  "تجارية",
  "الإمارات",
  "دبي",
  "الشارقة",
  "عجمان",
  "أبوظبي",
  "العين",
];

/**
 * Score keywords by relevance to the business category and name.
 *
 * Categories:
 * - "relevant": Keyword matches business category/services
 * - "location": Keyword is a geographic/location term (user searching for area)
 * - "irrelevant": Keyword is clearly unrelated to the business
 */
function scoreKeywordRelevance(
  result: SearchKeywordsResult,
  primaryCategory: string,
  businessName: string,
): SearchKeywordsResult {
  const categoryLower = primaryCategory.toLowerCase();
  const businessLower = businessName.toLowerCase();

  // Extract meaningful words from category (e.g., "Mechanical Equipment Supplier" → ["mechanical", "equipment", "supplier"])
  const categoryWords = categoryLower
    .split(/[\s,\-/&]+/)
    .filter((w) => w.length > 2)
    .filter((w) => !["and", "the", "for", "llc", "co", "inc"].includes(w));

  // Extract words from business name
  const businessWords = businessLower
    .split(/[\s,\-/&]+/)
    .filter((w) => w.length > 2)
    .filter(
      (w) =>
        !["and", "the", "for", "llc", "co", "inc", "trading", "est"].includes(
          w,
        ),
    );

  const scoredKeywords = result.keywords.map((kw) => {
    const kwLower = kw.keyword.toLowerCase();

    // 1. Check if keyword IS the business name or contains it (relevant — branded search)
    if (
      kwLower.includes(businessLower) ||
      businessLower.includes(kwLower) ||
      businessWords.some((w) => kwLower.includes(w) && w.length > 3)
    ) {
      return { ...kw, relevance: "relevant" as const };
    }

    // 2. Check if keyword matches category terms
    const matchesCategory = categoryWords.some((catWord) =>
      kwLower.includes(catWord),
    );
    if (matchesCategory) {
      return { ...kw, relevance: "relevant" as const };
    }

    // 3. Check if it's a pure location keyword
    const isLocation = LOCATION_INDICATORS.some((loc) =>
      kwLower.includes(loc.toLowerCase()),
    );

    if (isLocation) {
      return { ...kw, relevance: "location" as const };
    }

    // 5. Default — not enough signal to classify, leave as undefined (show normally)
    return kw;
  });

  return {
    ...result,
    keywords: scoredKeywords,
  };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Calculate percentage change between two values
 * @deprecated Use percentChange from performance-window instead
 */
function calculatePercentageChange(
  current: number,
  previous: number,
): number | null {
  return percentChange(current, previous);
}

/**
 * Calculate comparison between two periods
 */
function calculatePeriodComparison(
  current: AggregatedMetrics,
  previous: AggregatedMetrics,
): PeriodComparison {
  const changes = {
    views: {
      total: percentChange(current.views.total, previous.views.total),
      maps_desktop: percentChange(
        current.views.maps_desktop,
        previous.views.maps_desktop,
      ),
      maps_mobile: percentChange(
        current.views.maps_mobile,
        previous.views.maps_mobile,
      ),
      search_desktop: percentChange(
        current.views.search_desktop,
        previous.views.search_desktop,
      ),
      search_mobile: percentChange(
        current.views.search_mobile,
        previous.views.search_mobile,
      ),
    },
    actions: {
      total: percentChange(current.actions.total, previous.actions.total),
      calls: percentChange(current.actions.calls, previous.actions.calls),
      website: percentChange(current.actions.website, previous.actions.website),
      directions: percentChange(
        current.actions.directions,
        previous.actions.directions,
      ),
      bookings: percentChange(
        current.actions.bookings,
        previous.actions.bookings,
      ),
    },
  };

  // Determine overall trend
  const viewsChange = changes.views.total ?? 0;
  const actionsChange = changes.actions.total ?? 0;
  const overallChange = (viewsChange + actionsChange) / 2;
  const trend: "up" | "down" | "stable" =
    overallChange > 5 ? "up" : overallChange < -5 ? "down" : "stable";

  return {
    currentPeriod: current,
    previousPeriod: previous,
    changes,
    trend,
    lastCompleteDate: current.lastCompleteDate,
  };
}

/**
 * Subtract days from a date safely (handles DST transitions correctly)
 * Using setDate() instead of millisecond arithmetic avoids DST issues
 * where a day might be 23 or 25 hours
 */
function subtractDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() - days);
  return result;
}

/**
 * Google Business Profile Performance API has a data delay of 2-3 days.
 * Data for "today" or "yesterday" is typically not available yet.
 * We offset dates to ensure we always get available data.
 */
const GOOGLE_DATA_DELAY_DAYS = 2;

/**
 * Get date range for common periods
 * Note: Dates are offset by GOOGLE_DATA_DELAY_DAYS to account for API data delay
 */
export function getDateRange(
  period:
    | "1d"
    | "7d"
    | "14d"
    | "30d"
    | "90d"
    | "thisMonth"
    | "lastMonth"
    | "thisYear",
): { start: Date; end: Date } {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Latest available data is typically 2-3 days ago
  const latestAvailable = subtractDays(today, GOOGLE_DATA_DELAY_DAYS);

  switch (period) {
    case "1d": {
      // Most recent available day (accounting for Google's data delay)
      return {
        start: latestAvailable,
        end: latestAvailable,
      };
    }
    case "7d":
      return {
        start: subtractDays(latestAvailable, 6), // 7 days ending at latestAvailable
        end: latestAvailable,
      };
    case "14d":
      return {
        start: subtractDays(latestAvailable, 13), // 14 days ending at latestAvailable
        end: latestAvailable,
      };
    case "30d":
      return {
        start: subtractDays(latestAvailable, 29), // 30 days ending at latestAvailable
        end: latestAvailable,
      };
    case "90d":
      return {
        start: subtractDays(latestAvailable, 89), // 90 days ending at latestAvailable
        end: latestAvailable,
      };
    case "thisMonth": {
      // This month up to latest available data
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      return {
        start: monthStart,
        end: latestAvailable > monthStart ? latestAvailable : monthStart,
      };
    }
    case "lastMonth":
      return {
        start: new Date(now.getFullYear(), now.getMonth() - 1, 1),
        end: new Date(now.getFullYear(), now.getMonth(), 0),
      };
    case "thisYear": {
      const yearStart = new Date(now.getFullYear(), 0, 1);
      return {
        start: yearStart,
        end: latestAvailable,
      };
    }
    default:
      return {
        start: subtractDays(latestAvailable, 29),
        end: latestAvailable,
      };
  }
}
