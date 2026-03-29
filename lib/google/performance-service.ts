// lib/google/performance-service.ts
// Service for fetching and caching Google Business Profile Performance metrics
// API: https://developers.google.com/my-business/reference/performance/rest

import { db } from "@/lib/db";
import { locationPerformanceCache, locations } from "@/lib/db/schema";
import { eq, and, gte, lte, desc } from "drizzle-orm";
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
  DEFAULT_METRICS,
  CACHE_DURATION_HOURS,
  formatDateString,
  parseMetricValue,
  googleDateToDate,
} from "./types/performance";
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
    // 1. Check cache first (unless force refresh)
    if ((options?.forceRefresh ?? false) === false) {
      const cached = await getCachedPerformance(locationId, startDate, endDate);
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
      startDate,
      endDate,
      options?.metrics || DEFAULT_METRICS,
    );

    // 5. Cache the results
    await cachePerformanceData(locationId, startDate, endDate, metrics);

    return {
      success: true,
      data: metrics,
      cached: false,
      cacheExpiry: new Date(Date.now() + CACHE_DURATION_HOURS * 60 * 60 * 1000),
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
 * Get performance comparison between two periods
 */
export async function getPerformanceComparison(
  locationId: string,
  currentStart: Date,
  currentEnd: Date,
  previousStart: Date,
  previousEnd: Date,
): Promise<{ success: boolean; data?: PeriodComparison; error?: string }> {
  try {
    // Fetch both periods
    const [currentResult, previousResult] = await Promise.all([
      getLocationPerformance(locationId, currentStart, currentEnd),
      getLocationPerformance(locationId, previousStart, previousEnd),
    ]);

    if (!currentResult.success || !currentResult.data) {
      return {
        success: false,
        error:
          (currentResult.error ?? "") !== ""
            ? (currentResult.error ?? "")
            : "Failed to fetch current period",
      };
    }

    if (!previousResult.success || !previousResult.data) {
      return {
        success: false,
        error:
          (previousResult.error ?? "") !== ""
            ? (previousResult.error ?? "")
            : "Failed to fetch previous period",
      };
    }

    // Calculate changes
    const comparison = calculatePeriodComparison(
      currentResult.data,
      previousResult.data,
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
    startDate.getFullYear().toString(),
  );
  url.searchParams.set(
    "dailyRange.start_date.month",
    (startDate.getMonth() + 1).toString(),
  );
  url.searchParams.set(
    "dailyRange.start_date.day",
    startDate.getDate().toString(),
  );
  url.searchParams.set(
    "dailyRange.end_date.year",
    endDate.getFullYear().toString(),
  );
  url.searchParams.set(
    "dailyRange.end_date.month",
    (endDate.getMonth() + 1).toString(),
  );
  url.searchParams.set("dailyRange.end_date.day", endDate.getDate().toString());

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

/**
 * Process Google API response into our aggregated format
 */
function processGoogleResponse(
  response: GooglePerformanceResponse,
  startDate: Date,
  endDate: Date,
): AggregatedMetrics {
  // Initialize aggregated metrics
  const views: ViewMetrics = {
    maps_desktop: 0,
    maps_mobile: 0,
    search_desktop: 0,
    search_mobile: 0,
    total: 0,
  };

  const actions: ActionMetrics = {
    calls: 0,
    website: 0,
    directions: 0,
    bookings: 0,
    total: 0,
  };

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
            daily = {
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
            dailyMap.set(dateStr, daily);
          }

          // Map metric to our structure
          switch (metricType) {
            case "BUSINESS_IMPRESSIONS_DESKTOP_MAPS":
              daily.views.maps_desktop += value;
              views.maps_desktop += value;
              break;
            case "BUSINESS_IMPRESSIONS_MOBILE_MAPS":
              daily.views.maps_mobile += value;
              views.maps_mobile += value;
              break;
            case "BUSINESS_IMPRESSIONS_DESKTOP_SEARCH":
              daily.views.search_desktop += value;
              views.search_desktop += value;
              break;
            case "BUSINESS_IMPRESSIONS_MOBILE_SEARCH":
              daily.views.search_mobile += value;
              views.search_mobile += value;
              break;
            case "CALL_CLICKS":
              daily.actions.calls += value;
              actions.calls += value;
              break;
            case "WEBSITE_CLICKS":
              daily.actions.website += value;
              actions.website += value;
              break;
            case "BUSINESS_DIRECTION_REQUESTS":
              daily.actions.directions += value;
              actions.directions += value;
              break;
            case "BUSINESS_BOOKINGS":
              daily.actions.bookings += value;
              actions.bookings += value;
              break;
          }
        }
      }
    }
  }

  // Calculate totals
  views.total =
    views.maps_desktop +
    views.maps_mobile +
    views.search_desktop +
    views.search_mobile;

  actions.total =
    actions.calls + actions.website + actions.directions + actions.bookings;

  // Calculate daily totals
  const dailyBreakdown = Array.from(dailyMap.values())
    .map((d) => ({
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
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    periodStart: startDate,
    periodEnd: endDate,
    views,
    actions,
    dailyBreakdown,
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
    const cached = await db.query.locationPerformanceCache.findFirst({
      where: and(
        eq(locationPerformanceCache.locationId, locationId),
        lte(locationPerformanceCache.periodStart, startDate),
        gte(locationPerformanceCache.periodEnd, endDate),
        gte(locationPerformanceCache.expiresAt, new Date()),
      ),
      orderBy: desc(locationPerformanceCache.fetchedAt),
    });

    if (!cached) return null;

    // Convert cache entry to AggregatedMetrics
    const metrics = cached.metrics as CachedPerformanceMetrics;
    const dailyBreakdown = metrics.dailyBreakdown || [];

    // Check if this is an exact match or a superset
    const cachedStartTime = cached.periodStart.getTime();
    const cachedEndTime = cached.periodEnd.getTime();
    const requestedStartTime = startDate.getTime();
    const requestedEndTime = endDate.getTime();

    const isExactMatch =
      cachedStartTime === requestedStartTime &&
      cachedEndTime === requestedEndTime;

    // If exact match, return cached totals directly
    if (isExactMatch) {
      return {
        periodStart: cached.periodStart,
        periodEnd: cached.periodEnd,
        views: metrics.views,
        actions: metrics.actions,
        dailyBreakdown,
        expiresAt: cached.expiresAt,
      };
    }

    // For superset, filter dailyBreakdown and re-aggregate totals
    // Format dates to YYYY-MM-DD for comparison
    const formatDateStr = (d: Date): string => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    const startStr = formatDateStr(startDate);
    const endStr = formatDateStr(endDate);

    // Filter dailyBreakdown to only include dates in the requested range
    const filteredBreakdown = dailyBreakdown.filter((day) => {
      const dayDate = day.date;
      return dayDate >= startStr && dayDate <= endStr;
    });

    // Re-aggregate totals from filtered breakdown
    const aggregated = aggregateFromDailyBreakdown(filteredBreakdown);

    logger.info({
      action: "performance-cache-subset",
      locationId,
      cachedRange: `${formatDateStr(cached.periodStart)} to ${formatDateStr(cached.periodEnd)}`,
      requestedRange: `${startStr} to ${endStr}`,
      filteredDays: filteredBreakdown.length,
    });

    return {
      periodStart: startDate,
      periodEnd: endDate,
      views: aggregated.views,
      actions: aggregated.actions,
      dailyBreakdown: filteredBreakdown,
      expiresAt: cached.expiresAt,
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
 * Cache performance data in the database
 */
async function cachePerformanceData(
  locationId: string,
  startDate: Date,
  endDate: Date,
  metrics: AggregatedMetrics,
): Promise<void> {
  try {
    const cacheData: CachedPerformanceMetrics = {
      views: metrics.views,
      actions: metrics.actions,
      dailyBreakdown: metrics.dailyBreakdown,
    };

    await db
      .insert(locationPerformanceCache)
      .values({
        locationId,
        periodStart: startDate,
        periodEnd: endDate,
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

    // Get location details with Google account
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
      };
    }

    if (location.account === null || location.account === undefined) {
      return {
        success: false,
        cached: false,
        error: "No Google account linked to this location",
      };
    }

    // Get valid access token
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

    // Get Google location name
    const googleLocationName = location.googleLocationId;
    if ((googleLocationName ?? "") === "") {
      return {
        success: false,
        cached: false,
        error: "Location does not have a Google location ID",
        isRetryable: false,
      };
    }

    // Fetch keywords from Google API
    const keywords = await fetchSearchKeywordsFromGoogle(
      googleLocationName!,
      accessToken!,
      targetYear,
      targetMonth,
    );

    // Score keyword relevance against business category and name
    const scoredKeywords = scoreKeywordRelevance(
      keywords,
      location.primaryCategory ?? "",
      location.locationName,
    );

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
  const allKeywords: Array<{ keyword: string; impressions: number }> = [];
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
        const impressions =
          (item.insightsValue.value ?? "") !== ""
            ? parseInt(item.insightsValue.value ?? "0", 10)
            : 0;

        // Skip keywords below threshold (Google hides exact counts for privacy)
        if (impressions > 0) {
          allKeywords.push({
            keyword: item.searchKeyword,
            impressions,
          });
        }
      }
    }

    if (allKeywords.length >= MAX_KEYWORDS) {
      logWarn(
        `[Search Keywords API] Keyword cap reached (${MAX_KEYWORDS}). Stopping early.`,
      );
      break;
    }

    nextPageToken = data.nextPageToken;
  } while ((nextPageToken ?? "") !== "");

  // Sort by impressions descending
  allKeywords.sort((a, b) => b.impressions - a.impressions);

  // Calculate total impressions
  const totalImpressions = allKeywords.reduce(
    (sum, k) => sum + k.impressions,
    0,
  );

  // Process into final format with percentages and ranks
  const processedKeywords: ProcessedSearchKeyword[] = allKeywords.map(
    (k, index) => ({
      id: `${year}-${month}-${index}`,
      keyword: k.keyword,
      impressions: k.impressions,
      percentage:
        totalImpressions > 0
          ? Math.round((k.impressions / totalImpressions) * 100)
          : 0,
      rank: index + 1,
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
 * Generic irrelevant terms that are clearly unrelated to any business category
 */
const GENERIC_IRRELEVANT = [
  "restaurants",
  "restaurant",
  "مطاعم",
  "مطعم",
  "hotel",
  "hotels",
  "فنادق",
  "فندق",
  "pharmacy",
  "pharmacies",
  "صيدلية",
  "صيدليات",
  "supermarket",
  "grocery",
  "بقالة",
  "سوبرماركت",
  "salon",
  "salons",
  "صالون",
  "cafe",
  "coffee",
  "كافيه",
  "قهوة",
  "gym",
  "fitness",
  "نادي رياضي",
  "school",
  "مدرسة",
  "university",
  "جامعة",
  "hospital",
  "مستشفى",
  "clinic",
  "عيادة",
  "bank",
  "بنك",
  "atm",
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

    // 4. Check if it's a known irrelevant generic term
    const isGenericIrrelevant = GENERIC_IRRELEVANT.some(
      (term) =>
        kwLower === term.toLowerCase() || kwLower.includes(term.toLowerCase()),
    );

    if (isGenericIrrelevant && !matchesCategory) {
      return { ...kw, relevance: "irrelevant" as const };
    }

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
 */
function calculatePercentageChange(current: number, previous: number): number {
  if (previous === 0) {
    return current > 0 ? 100 : 0;
  }
  return Math.round(((current - previous) / previous) * 100);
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
      total: calculatePercentageChange(
        current.views.total,
        previous.views.total,
      ),
      maps_desktop: calculatePercentageChange(
        current.views.maps_desktop,
        previous.views.maps_desktop,
      ),
      maps_mobile: calculatePercentageChange(
        current.views.maps_mobile,
        previous.views.maps_mobile,
      ),
      search_desktop: calculatePercentageChange(
        current.views.search_desktop,
        previous.views.search_desktop,
      ),
      search_mobile: calculatePercentageChange(
        current.views.search_mobile,
        previous.views.search_mobile,
      ),
    },
    actions: {
      total: calculatePercentageChange(
        current.actions.total,
        previous.actions.total,
      ),
      calls: calculatePercentageChange(
        current.actions.calls,
        previous.actions.calls,
      ),
      website: calculatePercentageChange(
        current.actions.website,
        previous.actions.website,
      ),
      directions: calculatePercentageChange(
        current.actions.directions,
        previous.actions.directions,
      ),
      bookings: calculatePercentageChange(
        current.actions.bookings,
        previous.actions.bookings,
      ),
    },
  };

  // Determine overall trend
  const overallChange = (changes.views.total + changes.actions.total) / 2;
  const trend: "up" | "down" | "stable" =
    overallChange > 5 ? "up" : overallChange < -5 ? "down" : "stable";

  return {
    currentPeriod: current,
    previousPeriod: previous,
    changes,
    trend,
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
