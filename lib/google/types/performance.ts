// lib/google/types/performance.ts
// Types for Google Business Profile Performance API
// API Documentation: https://developers.google.com/my-business/reference/performance/rest

// ============================================================================
// RAW GOOGLE API RESPONSE TYPES
// ============================================================================

/**
 * Date object as returned by Google API
 */
export interface GoogleDate {
  year: number;
  month: number;
  day: number;
}

/**
 * Time range for metrics
 */
export interface GoogleTimeRange {
  startTime: string; // ISO 8601 format
  endTime: string; // ISO 8601 format
}

/**
 * Individual metric value with optional breakdown
 */
export interface GoogleMetricValue {
  metric: GoogleMetricType;
  totalValue: {
    metricValue: string; // Google often returns numbers as strings
    timeDimension: {
      timeRange: GoogleTimeRange;
    };
  };
  dimensionalValues?: {
    metricValue: string;
    timeDimension: {
      day: GoogleDate;
      timeRange?: GoogleTimeRange;
    };
  }[];
}

/**
 * Raw response from Google Performance API
 * Endpoint: GET /v1/{name}/performanceMetrics:getDailyMetricsTimeSeries
 */
export interface GooglePerformanceResponse {
  multiDailyMetricTimeSeries?: {
    dailyMetricTimeSeries: {
      dailyMetric: GoogleMetricType;
      timeSeries: {
        datedValues: {
          date: GoogleDate;
          value?: string; // Can be undefined if no data
        }[];
      };
    }[];
  }[];
}

/**
 * Alternative response format from fetchMultiDailyMetricsTimeSeries
 */
export interface GoogleTimeSeriesResponse {
  timeSeries?: {
    metricValues: GoogleMetricValue[];
  };
}

// ============================================================================
// GOOGLE METRIC TYPES (from API)
// ============================================================================

/**
 * Available metrics from Google Business Profile Performance API
 * @see https://developers.google.com/my-business/reference/performance/rest/v1/locations/getDailyMetricsTimeSeries#DailyMetric
 */
export type GoogleMetricType =
  // Search metrics
  | "BUSINESS_IMPRESSIONS_DESKTOP_MAPS"
  | "BUSINESS_IMPRESSIONS_DESKTOP_SEARCH"
  | "BUSINESS_IMPRESSIONS_MOBILE_MAPS"
  | "BUSINESS_IMPRESSIONS_MOBILE_SEARCH"
  // Action metrics
  | "CALL_CLICKS"
  | "WEBSITE_CLICKS"
  | "BUSINESS_DIRECTION_REQUESTS"
  | "BUSINESS_BOOKINGS"
  // Conversation metrics
  | "BUSINESS_CONVERSATIONS"
  | "BUSINESS_FOOD_ORDERS"
  | "BUSINESS_FOOD_MENU_CLICKS";

/**
 * Mapping of Google metric names to our internal names
 */
export const METRIC_NAME_MAP: Record<GoogleMetricType, string> = {
  BUSINESS_IMPRESSIONS_DESKTOP_MAPS: "views.maps_desktop",
  BUSINESS_IMPRESSIONS_MOBILE_MAPS: "views.maps_mobile",
  BUSINESS_IMPRESSIONS_DESKTOP_SEARCH: "views.search_desktop",
  BUSINESS_IMPRESSIONS_MOBILE_SEARCH: "views.search_mobile",
  CALL_CLICKS: "actions.calls",
  WEBSITE_CLICKS: "actions.website",
  BUSINESS_DIRECTION_REQUESTS: "actions.directions",
  BUSINESS_BOOKINGS: "actions.bookings",
  BUSINESS_CONVERSATIONS: "actions.conversations",
  BUSINESS_FOOD_ORDERS: "actions.food_orders",
  BUSINESS_FOOD_MENU_CLICKS: "actions.menu_clicks",
};

// ============================================================================
// PROCESSED/NORMALIZED TYPES (for internal use)
// ============================================================================

/**
 * View metrics broken down by platform
 */
export interface ViewMetrics {
  maps_desktop: number;
  maps_mobile: number;
  search_desktop: number;
  search_mobile: number;
  total: number;
}

/**
 * Action metrics (customer interactions)
 */
export interface ActionMetrics {
  calls: number;
  website: number;
  directions: number;
  bookings: number;
  total: number;
}

/**
 * Search type metrics (how customers found you)
 */
export interface SearchMetrics {
  direct: number; // Searched for business name
  discovery: number; // Searched for category/product
  branded: number; // Searched for brand
  total: number;
}

/**
 * Processed daily metrics with all breakdowns
 */
export interface ProcessedDailyMetric {
  date: string; // YYYY-MM-DD format
  views: ViewMetrics;
  actions: ActionMetrics;
}

/**
 * Aggregated metrics for a period
 */
export interface AggregatedMetrics {
  periodStart: Date;
  periodEnd: Date;
  views: ViewMetrics;
  actions: ActionMetrics;
  dailyBreakdown: ProcessedDailyMetric[];
}

// ============================================================================
// CACHE TYPES (matching DB schema)
// ============================================================================

/**
 * Structure stored in location_performance_cache.metrics JSONB column
 */
export interface CachedPerformanceMetrics {
  views: {
    maps_desktop: number;
    maps_mobile: number;
    search_desktop: number;
    search_mobile: number;
    total: number;
  };
  actions: {
    calls: number;
    website: number;
    directions: number;
    bookings: number;
    total: number;
  };
  dailyBreakdown?: ProcessedDailyMetric[];
}

/**
 * Cache entry as stored in database
 */
export interface PerformanceCacheEntry {
  id: string;
  locationId: string;
  periodStart: Date;
  periodEnd: Date;
  metrics: CachedPerformanceMetrics;
  totalViews: number;
  totalActions: number;
  source: string;
  fetchedAt: Date;
  expiresAt: Date;
}

// ============================================================================
// API REQUEST TYPES
// ============================================================================

/**
 * Parameters for fetching performance data
 */
export interface FetchPerformanceParams {
  locationId: string; // Our internal location ID
  googleLocationName: string; // Google's location resource name (e.g., "locations/123")
  accessToken: string;
  startDate: Date;
  endDate: Date;
  metrics?: GoogleMetricType[];
}

/**
 * Parameters for the getDailyMetricsTimeSeries endpoint
 */
export interface GoogleDailyMetricsRequest {
  dailyRange: {
    startDate: GoogleDate;
    endDate: GoogleDate;
  };
  dailyMetrics: GoogleMetricType[];
}

// ============================================================================
// SERVICE RETURN TYPES
// ============================================================================

/**
 * Result from the performance service
 */
export interface PerformanceServiceResult {
  success: boolean;
  data?: AggregatedMetrics;
  cached: boolean;
  error?: string;
  cacheExpiry?: Date;
  isRetryable?: boolean;
}

/**
 * Comparison between two periods
 */
export interface PeriodComparison {
  currentPeriod: AggregatedMetrics;
  previousPeriod: AggregatedMetrics;
  changes: {
    views: {
      total: number; // Percentage change
      maps_desktop: number;
      maps_mobile: number;
      search_desktop: number;
      search_mobile: number;
    };
    actions: {
      total: number;
      calls: number;
      website: number;
      directions: number;
      bookings: number;
    };
  };
  trend: "up" | "down" | "stable";
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Convert Google date to JS Date (UTC)
 */
export function googleDateToDate(gDate: GoogleDate): Date {
  return new Date(Date.UTC(gDate.year, gDate.month - 1, gDate.day));
}

/**
 * Convert JS Date to Google date format (UTC)
 */
export function dateToGoogleDate(date: Date): GoogleDate {
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

/**
 * Format date as YYYY-MM-DD using UTC date components.
 * Note: Uses UTC to avoid timezone issues with Google's date format.
 */
export function formatDateString(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Parse Google metric value (handles string numbers)
 */
export function parseMetricValue(value: string | undefined): number {
  if (value === null || value === undefined || (value ?? "") === "") return 0;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Default metrics to fetch if none specified
 */
export const DEFAULT_METRICS: GoogleMetricType[] = [
  "BUSINESS_IMPRESSIONS_DESKTOP_MAPS",
  "BUSINESS_IMPRESSIONS_MOBILE_MAPS",
  "BUSINESS_IMPRESSIONS_DESKTOP_SEARCH",
  "BUSINESS_IMPRESSIONS_MOBILE_SEARCH",
  "CALL_CLICKS",
  "WEBSITE_CLICKS",
  "BUSINESS_DIRECTION_REQUESTS",
  "BUSINESS_BOOKINGS",
];

/**
 * Cache duration in hours (default: 6 hours)
 */
export const CACHE_DURATION_HOURS = 6;

/**
 * Maximum date range for a single API request (18 months per Google docs)
 */
export const MAX_DATE_RANGE_DAYS = 540;

// ============================================================================
// SEARCH KEYWORDS TYPES
// ============================================================================

/**
 * Raw response from Google Search Keywords API
 * Endpoint: GET /v1/{name}/searchkeywords/impressions/monthly
 * @see https://developers.google.com/my-business/reference/performance/rest/v1/locations.searchkeywords.impressions.monthly/list
 */
export interface GoogleSearchKeywordsResponse {
  searchKeywordsCounts?: SearchKeywordCount[];
  nextPageToken?: string;
}

/**
 * Individual search keyword with monthly impressions
 */
export interface SearchKeywordCount {
  /** The search keyword (e.g., "pizza near me", "best coffee shop") */
  searchKeyword: string;
  /** Insights value with impression count */
  insightsValue: {
    /** The number of impressions for this keyword */
    value?: string;
    /** Threshold indicator if value is below reporting threshold */
    threshold?: string;
  };
}

/**
 * Processed search keyword for UI display
 */
export interface ProcessedSearchKeyword {
  /** Unique identifier */
  id: string;
  /** The search keyword term */
  keyword: string;
  /** Number of impressions */
  impressions: number;
  /** Percentage of total impressions */
  percentage: number;
  /** Rank in the list (1-based) */
  rank: number;
  /** Relevance to business category: 'relevant' | 'location' | 'irrelevant' */
  relevance?: "relevant" | "location" | "irrelevant";
}

/**
 * Aggregated search keywords result
 */
export interface SearchKeywordsResult {
  /** Month and year of the data (format: YYYY-MM) */
  month: string;
  /** Total impressions across all keywords */
  totalImpressions: number;
  /** List of keywords sorted by impressions (descending) */
  keywords: ProcessedSearchKeyword[];
  /** Number of unique keywords */
  keywordCount: number;
}

/**
 * Service result for search keywords
 */
export interface SearchKeywordsServiceResult {
  success: boolean;
  data?: SearchKeywordsResult;
  cached: boolean;
  error?: string;
  isRetryable?: boolean;
}

/**
 * Parameters for fetching search keywords
 */
export interface FetchSearchKeywordsParams {
  locationId: string;
  googleLocationName: string;
  accessToken: string;
  /** Year for the monthly data (defaults to current year) */
  year?: number;
  /** Month for the monthly data (1-12, defaults to previous month) */
  month?: number;
}
