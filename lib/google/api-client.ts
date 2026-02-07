// lib/google/api-client.ts
import { google, mybusinessbusinessinformation_v1 } from "googleapis";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts } from "@/lib/db/schema";
import { logger } from "@/lib/logger";
import { getOAuth2Client } from "./auth";
import { logError } from "@/lib/logger/newrelic";

const hasValue = (value: string | null | undefined): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isDefined = <T>(value: T | null | undefined): value is T =>
  value !== null && value !== undefined;

const hasErrorCode = (value: unknown): value is { code: number } =>
  typeof value === "object" &&
  value !== null &&
  "code" in value &&
  typeof (value as { code: unknown }).code === "number";

// ============================================================================
// Google API Error Handling
// ============================================================================

/**
 * Google API Error Codes
 */
export type GoogleApiErrorCode =
  | "RATE_LIMITED"
  | "QUOTA_EXCEEDED"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "BAD_REQUEST"
  | "SERVER_ERROR"
  | "NETWORK_ERROR"
  | "PARSE_ERROR"
  | "UNKNOWN";

/**
 * Structured error class for Google API responses.
 * Enables Inngest to make intelligent retry decisions based on error type.
 *
 * - 429 (Rate Limit): Retryable with backoff
 * - 401/403 (Auth): Non-retryable, requires user action
 * - 5xx (Server): Retryable
 * - 4xx (Client): Non-retryable
 */
export class GoogleApiError extends Error {
  /** HTTP status code from the response */
  public readonly status: number;

  /** Semantic error code for programmatic handling */
  public readonly code: GoogleApiErrorCode;

  /** Whether this error should be retried by Inngest */
  public readonly isRetryable: boolean;

  /** Recommended retry delay in ms (from Retry-After header or calculated) */
  public readonly retryAfterMs?: number;

  /** Raw response body for debugging */
  public readonly responseBody?: string;

  constructor(
    message: string,
    status: number,
    options?: {
      code?: GoogleApiErrorCode;
      isRetryable?: boolean;
      retryAfterMs?: number;
      responseBody?: string;
    },
  ) {
    super(message);
    this.name = "GoogleApiError";
    this.status = status;
    this.code = options?.code ?? GoogleApiError.inferCode(status);
    this.isRetryable =
      options?.isRetryable ?? GoogleApiError.inferRetryable(status);
    this.retryAfterMs = options?.retryAfterMs;
    this.responseBody = options?.responseBody;

    // Maintain proper prototype chain for instanceof checks
    Object.setPrototypeOf(this, GoogleApiError.prototype);
  }

  /**
   * Infer the semantic error code from HTTP status
   */
  private static inferCode(status: number): GoogleApiErrorCode {
    switch (status) {
      case 429:
        return "RATE_LIMITED";
      case 401:
        return "UNAUTHORIZED";
      case 403:
        return "FORBIDDEN";
      case 404:
        return "NOT_FOUND";
      case 400:
        return "BAD_REQUEST";
      default:
        if (status >= 500) return "SERVER_ERROR";
        return "UNKNOWN";
    }
  }

  /**
   * Determine if an error should be retried based on HTTP status
   *
   * Retryable: 429 (rate limit), 5xx (server errors), network errors
   * Non-retryable: 401, 403 (auth), 400 (bad request), 404 (not found)
   */
  private static inferRetryable(status: number): boolean {
    // Rate limit - always retry with backoff
    if (status === 429) return true;

    // Server errors - retry
    if (status >= 500) return true;

    // Auth errors - don't retry, requires user action
    if (status === 401 || status === 403) return false;

    // Client errors - don't retry
    if (status >= 400 && status < 500) return false;

    return false;
  }

  /**
   * Create a user-friendly error message
   */
  toUserMessage(): string {
    switch (this.code) {
      case "RATE_LIMITED":
        return "Google API rate limit reached. Please wait a moment and try again.";
      case "QUOTA_EXCEEDED":
        return "Google API quota exceeded. Please try again later.";
      case "UNAUTHORIZED":
        return "Your Google account authorization has expired. Please reconnect your account.";
      case "FORBIDDEN":
        return "You don't have permission to access this resource. Check your Google account permissions.";
      case "NOT_FOUND":
        return "The requested resource was not found on Google.";
      case "BAD_REQUEST":
        return "Invalid request to Google API. Please check your input.";
      case "SERVER_ERROR":
        return "Google API is temporarily unavailable. Please try again later.";
      default:
        return this.message;
    }
  }
}

/**
 * Parse error response body from Google API
 */
interface GoogleErrorResponse {
  error?: {
    code?: number;
    message?: string;
    status?: string;
    details?: Array<{
      "@type"?: string;
      reason?: string;
      domain?: string;
      metadata?: Record<string, string>;
    }>;
  };
}

/**
 * Safe wrapper for Google API fetch calls.
 * Provides consistent error handling, retry signals, and JSON parsing.
 *
 * @param url - The API endpoint URL
 * @param options - Fetch options (method, headers, body)
 * @returns Parsed JSON response
 * @throws GoogleApiError with detailed status and retry information
 */
export async function safeGoogleFetch<T = unknown>(
  url: string,
  options: RequestInit,
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(url, options);
  } catch (networkError) {
    // Network-level failure (DNS, connection refused, timeout)
    throw new GoogleApiError(
      `Network error calling Google API: ${networkError instanceof Error ? networkError.message : "Unknown error"}`,
      0,
      {
        code: "NETWORK_ERROR",
        isRetryable: true,
      },
    );
  }

  // Successful response - parse JSON
  if (response.ok) {
    try {
      // Handle empty responses (204 No Content, etc.)
      const text = await response.text();
      if (!text) return {} as T;
      return JSON.parse(text) as T;
    } catch (parseError) {
      throw new GoogleApiError(
        `Failed to parse Google API response: ${parseError instanceof Error ? parseError.message : "Unknown error"}`,
        response.status,
        {
          code: "PARSE_ERROR",
          isRetryable: false,
        },
      );
    }
  }

  // Error response - extract details
  let responseBody: string | undefined;
  let errorMessage = `Google API error: ${response.status} ${response.statusText}`;

  try {
    responseBody = await response.text();
    const errorData: GoogleErrorResponse = JSON.parse(responseBody);

    const apiMessage = errorData.error?.message;
    if (hasValue(apiMessage)) {
      errorMessage = apiMessage;

      // Check for quota exceeded in the error details
      const isQuotaError =
        errorData.error?.details?.some(
          (d) =>
            d.reason === "RATE_LIMIT_EXCEEDED" || d.reason === "QUOTA_EXCEEDED",
        ) ?? false;
      if (isQuotaError) {
        throw new GoogleApiError(errorMessage, response.status, {
          code: "QUOTA_EXCEEDED",
          isRetryable: true,
          responseBody,
        });
      }
    }
  } catch (e) {
    // If it's already a GoogleApiError, rethrow
    if (e instanceof GoogleApiError) throw e;
    // Otherwise, responseBody remains as is
  }

  // Parse Retry-After header if present (for 429 responses)
  let retryAfterMs: number | undefined;
  const retryAfter = response.headers.get("Retry-After");
  if (hasValue(retryAfter)) {
    const seconds = parseInt(retryAfter, 10);
    if (!isNaN(seconds)) {
      retryAfterMs = seconds * 1000;
    }
  }

  throw new GoogleApiError(errorMessage, response.status, {
    retryAfterMs,
    responseBody,
  });
}

/**
 * Type guard to check if an error is a GoogleApiError
 */
export function isGoogleApiError(error: unknown): error is GoogleApiError {
  return error instanceof GoogleApiError;
}

// Type definitions for Google Business Profile API responses
export interface GoogleLocation {
  name?: string | null;
  storeCode?: string | null;
  title?: string | null;
  languageCode?: string | null;
  storefrontAddress?: {
    addressLines?: string[] | null;
    locality?: string | null;
    administrativeArea?: string | null;
    postalCode?: string | null;
    regionCode?: string | null;
  } | null;
  latlng?: {
    latitude?: number | null;
    longitude?: number | null;
  } | null;
  categories?: {
    primaryCategory?: {
      displayName?: string | null;
      name?: string | null;
    } | null;
    additionalCategories?: Array<{
      displayName?: string | null;
      name?: string | null;
    }> | null;
  } | null;
  serviceArea?: {
    businessType?: string | null;
    places?: {
      placeInfos?: Array<{
        placeName?: string | null;
        placeId?: string | null;
      }> | null;
    } | null;
    regionCode?: string | null;
  } | null;
  metadata?: {
    duplicateLocation?: string | null;
    mapsUri?: string | null;
    hasGoogleUpdated?: boolean | null;
  } | null;
  regularHours?: mybusinessbusinessinformation_v1.Schema$BusinessHours | null;
  websiteUri?: string | null;
  phoneNumbers?: {
    primaryPhone?: string | null;
  } | null;
}

export interface GoogleReview {
  name?: string | null;
  reviewId?: string | null;
  reviewer?: {
    displayName?: string | null;
    profilePhotoUrl?: string | null;
  } | null;
  starRating?: "ONE" | "TWO" | "THREE" | "FOUR" | "FIVE" | string | null;
  comment?: string | null;
  createTime?: string | null;
  updateTime?: string | null;
  reviewReply?: {
    comment?: string | null;
    updateTime?: string | null;
  } | null;
}

export interface GoogleAccount {
  name?: string | null;
  accountName?: string | null;
  type?: string | null;
  verificationState?: string | null;
  vettedState?: string | null;
}

export interface TokenRefreshResult {
  success: boolean;
  accessToken?: string;
  error?: string;
}

/**
 * Refresh an expired access token using the refresh token
 */
export async function refreshAccessToken(
  accountId: string,
  refreshToken: string,
): Promise<TokenRefreshResult> {
  try {
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({ refresh_token: refreshToken });

    const { credentials } = await oauth2Client.refreshAccessToken();
    const accessToken = credentials.access_token;

    if (!hasValue(accessToken)) {
      return { success: false, error: "No access token received" };
    }

    // Update the database with new tokens
    await db
      .update(googleAccounts)
      .set({
        accessToken,
        tokenExpiresAt: isDefined(credentials.expiry_date)
          ? new Date(credentials.expiry_date)
          : null,
        updatedAt: new Date(),
      })
      .where(eq(googleAccounts.id, accountId));

    return { success: true, accessToken };
  } catch (error) {
    logError("Token refresh error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Token refresh failed",
    };
  }
}

/**
 * Get a valid access token, refreshing if necessary
 */
export async function getValidAccessToken(account: {
  id: string;
  accessToken: string;
  refreshToken: string;
  tokenExpiresAt: Date | null;
}): Promise<string | null> {
  const now = new Date();
  const bufferMs = 5 * 60 * 1000; // 5 minute buffer before expiry

  // Check if token is expired or about to expire
  if (
    account.tokenExpiresAt &&
    account.tokenExpiresAt.getTime() - bufferMs < now.getTime()
  ) {
    const result = await refreshAccessToken(account.id, account.refreshToken);
    return result.success ? (result.accessToken ?? null) : null;
  }

  return account.accessToken;
}

/**
 * Create an authenticated Google My Business API client
 */
export function createBusinessInfoClient(
  accessToken: string,
): ReturnType<typeof google.mybusinessbusinessinformation> {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({ access_token: accessToken });

  return google.mybusinessbusinessinformation({
    version: "v1",
    auth: oauth2Client,
  });
}

/**
 * Create an authenticated Google My Business Account Management client
 */
export function createAccountManagementClient(
  accessToken: string,
): ReturnType<typeof google.mybusinessaccountmanagement> {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({ access_token: accessToken });

  return google.mybusinessaccountmanagement({
    version: "v1",
    auth: oauth2Client,
  });
}

// ============================================================================
// My Business API Types (Reviews & Posts)
// ============================================================================

/**
 * Response from listing reviews for a location
 */
export interface ListReviewsResponse {
  reviews?: GoogleReview[];
  nextPageToken?: string | null;
  averageRating?: number | null;
  totalReviewCount?: number | null;
}

/**
 * Response from updating a review reply
 */
export interface ReviewReplyResponse {
  comment?: string | null;
  updateTime?: string | null;
}

/**
 * Call to action for local posts
 */
export interface LocalPostCallToAction {
  actionType: string;
  url?: string;
}

/**
 * Request body for creating a local post
 */
export interface LocalPostRequestBody {
  languageCode: string;
  summary: string;
  topicType: string;
  callToAction?: LocalPostCallToAction;
}

/**
 * Response from creating a local post
 */
export interface LocalPostResponse {
  name?: string | null;
  languageCode?: string | null;
  summary?: string | null;
  callToAction?: LocalPostCallToAction | null;
  createTime?: string | null;
  updateTime?: string | null;
  state?: string | null;
  searchUrl?: string | null;
  topicType?: string | null;
}

/**
 * Response from listing local posts
 */
export interface ListLocalPostsResponse {
  localPosts?: LocalPostResponse[];
  nextPageToken?: string | null;
}

export interface MyBusinessClient {
  accounts: {
    locations: {
      reviews: {
        list: (params: {
          parent: string;
          pageSize?: number;
          pageToken?: string;
        }) => Promise<{ data: ListReviewsResponse }>;
        updateReply: (params: {
          name: string;
          requestBody: { comment: string };
        }) => Promise<{ data: ReviewReplyResponse }>;
        deleteReply: (params: {
          name: string;
        }) => Promise<{ data: Record<string, never> }>;
      };
      localPosts: {
        create: (params: {
          parent: string;
          requestBody: LocalPostRequestBody;
        }) => Promise<{ data: LocalPostResponse }>;
        list: (params: {
          parent: string;
          pageSize?: number;
          pageToken?: string;
        }) => Promise<{ data: ListLocalPostsResponse }>;
        delete: (params: {
          name: string;
        }) => Promise<{ data: Record<string, never> }>;
      };
    };
  };
}

/**
 * CUSTOM IMPLEMENTATION FOR REVIEWS AND POSTS
 * Uses safeGoogleFetch for standardized error handling.
 *
 * All methods throw GoogleApiError with:
 * - status: HTTP status code
 * - code: Semantic error code (RATE_LIMITED, UNAUTHORIZED, etc.)
 * - isRetryable: Whether Inngest should retry this error
 */
export function createMyBusinessClient(accessToken: string): MyBusinessClient {
  const baseUrl = "https://mybusiness.googleapis.com/v4";
  const headers: HeadersInit = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };

  return {
    accounts: {
      locations: {
        reviews: {
          /**
           * List reviews for a location
           * @throws GoogleApiError on failure
           */
          list: async (params: {
            parent: string;
            pageSize?: number;
            pageToken?: string;
          }): Promise<{ data: ListReviewsResponse }> => {
            const url = new URL(`${baseUrl}/${params.parent}/reviews`);
            if (isDefined(params.pageSize)) {
              url.searchParams.append("pageSize", params.pageSize.toString());
            }
            if (hasValue(params.pageToken)) {
              url.searchParams.append("pageToken", params.pageToken);
            }

            const data = await safeGoogleFetch<ListReviewsResponse>(
              url.toString(),
              { method: "GET", headers },
            );
            return { data };
          },

          /**
           * Update (create/replace) a reply to a review
           * @throws GoogleApiError on failure
           */
          updateReply: async (params: {
            name: string;
            requestBody: { comment: string };
          }): Promise<{ data: ReviewReplyResponse }> => {
            const url = `${baseUrl}/${params.name}/reply`;

            const data = await safeGoogleFetch<ReviewReplyResponse>(url, {
              method: "PUT",
              headers,
              body: JSON.stringify(params.requestBody),
            });
            return { data };
          },

          /**
           * Delete a reply from a review
           * @throws GoogleApiError on failure
           */
          deleteReply: async (params: {
            name: string;
          }): Promise<{ data: Record<string, never> }> => {
            const url = `${baseUrl}/${params.name}/reply`;

            const data = await safeGoogleFetch<Record<string, never>>(url, {
              method: "DELETE",
              headers,
            });
            return { data };
          },
        },

        localPosts: {
          /**
           * Create a new local post for a location
           * @throws GoogleApiError on failure
           */
          create: async (params: {
            parent: string;
            requestBody: LocalPostRequestBody;
          }): Promise<{ data: LocalPostResponse }> => {
            const url = `${baseUrl}/${params.parent}/localPosts`;

            const data = await safeGoogleFetch<LocalPostResponse>(url, {
              method: "POST",
              headers,
              body: JSON.stringify(params.requestBody),
            });
            return { data };
          },

          /**
           * List local posts for a location
           * @throws GoogleApiError on failure
           */
          list: async (params: {
            parent: string;
            pageSize?: number;
            pageToken?: string;
          }): Promise<{ data: ListLocalPostsResponse }> => {
            const url = new URL(`${baseUrl}/${params.parent}/localPosts`);
            if (isDefined(params.pageSize)) {
              url.searchParams.append("pageSize", params.pageSize.toString());
            }
            if (hasValue(params.pageToken)) {
              url.searchParams.append("pageToken", params.pageToken);
            }

            const data = await safeGoogleFetch<ListLocalPostsResponse>(
              url.toString(),
              { method: "GET", headers },
            );
            return { data };
          },

          /**
           * Delete a local post
           * @throws GoogleApiError on failure
           */
          delete: async (params: {
            name: string;
          }): Promise<{ data: Record<string, never> }> => {
            const url = `${baseUrl}/${params.name}`;

            const data = await safeGoogleFetch<Record<string, never>>(url, {
              method: "DELETE",
              headers,
            });
            return { data };
          },
        },
      },
    },
  };
}

/**
 * Convert Google star rating string to number
 */
export function parseStarRating(rating: string | null | undefined): number {
  const ratingMap: Record<string, number> = {
    ONE: 1,
    TWO: 2,
    THREE: 3,
    FOUR: 4,
    FIVE: 5,
  };
  return ratingMap[rating ?? ""] ?? 0;
}

/**
 * Format Google address object to readable string
 */
export function formatAddress(
  address: GoogleLocation["storefrontAddress"],
): string {
  if (!address) return "";

  const parts: string[] = [];

  const addressLines = address.addressLines ?? [];
  if (addressLines.length > 0) {
    parts.push(...addressLines);
  }

  const locality = address.locality;
  if (hasValue(locality)) {
    parts.push(locality);
  }

  const administrativeArea = address.administrativeArea;
  if (hasValue(administrativeArea)) {
    parts.push(administrativeArea);
  }

  const postalCode = address.postalCode;
  if (hasValue(postalCode)) {
    parts.push(postalCode);
  }

  const regionCode = address.regionCode;
  if (hasValue(regionCode)) {
    parts.push(regionCode);
  }

  return parts.join(", ");
}

/**
 * Check if an error is a rate limit error
 * Works with both GoogleApiError and legacy error formats
 */
export function isRateLimitError(error: unknown): boolean {
  // Check GoogleApiError first
  if (isGoogleApiError(error)) {
    return error.code === "RATE_LIMITED" || error.code === "QUOTA_EXCEEDED";
  }

  // Legacy: check for numeric code property
  if (hasErrorCode(error)) {
    return error.code === 429;
  }

  // Legacy: check error message
  if (error instanceof Error) {
    return (
      error.message.toLowerCase().includes("rate limit") ||
      error.message.toLowerCase().includes("quota")
    );
  }

  return false;
}

/**
 * Check if an error is an authentication error
 * Works with both GoogleApiError and legacy error formats
 */
export function isAuthError(error: unknown): boolean {
  // Check GoogleApiError first
  if (isGoogleApiError(error)) {
    return error.code === "UNAUTHORIZED" || error.code === "FORBIDDEN";
  }

  // Legacy: check for numeric code property
  if (hasErrorCode(error)) {
    return error.code === 401 || error.code === 403;
  }

  // Legacy: check error message
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes("invalid_grant") ||
      msg.includes("token") ||
      msg.includes("unauthorized") ||
      msg.includes("forbidden")
    );
  }

  return false;
}

/**
 * Delay helper for rate limiting
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Fetch coordinates (lat/lng) from Google Places API using placeId
 * Fallback when Google Business Profile API doesn't return latlng
 */
export async function fetchCoordinatesFromPlaceId(
  placeId: string,
): Promise<{ latitude: number; longitude: number } | null> {
  try {
    const placesKey = process.env.GOOGLE_PLACES_API_KEY;
    const mapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    const apiKey = hasValue(placesKey)
      ? placesKey
      : hasValue(mapsKey)
        ? mapsKey
        : null;

    if (!hasValue(apiKey)) {
      logger.warn({
        action: "getCoordinatesFromPlaceId",
        error: "No Google Places/Maps API key found for coordinates lookup",
      });
      return null;
    }

    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=geometry&key=${apiKey}`;

    const response = await fetch(url);

    if (!response.ok) {
      logger.warn({
        action: "getCoordinatesFromPlaceId",
        error: `Places API error: ${response.status}`,
        placeId,
      });
      return null;
    }

    const data: {
      status?: string;
      result?: { geometry?: { location?: { lat?: number; lng?: number } } };
    } = await response.json();

    const location = data.result?.geometry?.location;
    if (
      data.status === "OK" &&
      isDefined(location?.lat) &&
      isDefined(location?.lng)
    ) {
      return {
        latitude: location.lat,
        longitude: location.lng,
      };
    }

    const status = hasValue(data.status) ? data.status : "unknown";
    logger.warn({
      action: "getCoordinatesFromPlaceId",
      error: `Places API returned status: ${status}`,
      placeId,
    });
    return null;
  } catch (error) {
    logError("[API Client] Failed to fetch coordinates:", error);
    return null;
  }
}

/**
 * Parse a Google Business resource name to extract account and location IDs
 * Input: "accounts/123456789/locations/987654321" or "locations/987654321"
 * Output: { accountId: "123456789", locationId: "987654321" } or { accountId: null, locationId: "987654321" }
 */
export function parseResourceName(resourceName: string): {
  accountId: string | null;
  locationId: string | null;
} {
  // Handle full resource name: "accounts/123/locations/456"
  const fullMatch = resourceName.match(/accounts\/([^/]+)\/locations\/([^/]+)/);
  if (fullMatch) {
    return {
      accountId: fullMatch[1],
      locationId: fullMatch[2],
    };
  }

  // Handle location-only format: "locations/456"
  const locationMatch = resourceName.match(/locations\/([^/]+)/);
  if (locationMatch) {
    return {
      accountId: null,
      locationId: locationMatch[1],
    };
  }

  // If no match, assume it's just the ID
  return {
    accountId: null,
    locationId: resourceName,
  };
}

/**
 * Build a full Google resource name from account and location IDs
 * Output: "accounts/123456789/locations/987654321"
 */
export function buildResourceName(
  accountId: string,
  locationId: string,
): string {
  // If locationId already contains "locations/", extract just the ID
  const locId = locationId.replace(/^locations\//, "");
  const accId = accountId.replace(/^accounts\//, "");

  return `accounts/${accId}/locations/${locId}`;
}

/**
 * Media item interface from Google Business Profile API
 */
export interface MediaItem {
  name?: string | null;
  mediaFormat?: string | null;
  googleUrl?: string | null;
  thumbnailUrl?: string | null;
  locationAssociation?: {
    category?:
      | "COVER"
      | "PROFILE"
      | "LOGO"
      | "EXTERIOR"
      | "INTERIOR"
      | "PRODUCT"
      | "AT_WORK"
      | "FOOD_AND_DRINK"
      | "MENU"
      | "COMMON_AREA"
      | "ROOMS"
      | "TEAMS"
      | "ADDITIONAL"
      | null;
  } | null;
}

/**
 * Response from listing media for a location
 */
interface ListMediaResponse {
  mediaItems?: MediaItem[];
}

/**
 * Fetch media (photos) for a location
 * Uses: GET https://mybusiness.googleapis.com/v4/{parent}/media
 *
 * Note: This function handles errors gracefully and returns empty results
 * rather than throwing, since media is often optional.
 * For strict error handling, use the raw safeGoogleFetch.
 */
export async function fetchLocationMedia(
  locationResourceName: string,
  accessToken: string,
): Promise<{
  logoUrl: string | null;
  coverUrl: string | null;
  mediaItems: MediaItem[];
}> {
  // Ensure we have the full resource name
  if (!locationResourceName.startsWith("accounts/")) {
    logError(
      `❌ [API Client] Invalid resource name format: ${locationResourceName}`,
    );
    logError(`   Expected: "accounts/{accountId}/locations/{locationId}"`);
    return { logoUrl: null, coverUrl: null, mediaItems: [] };
  }

  const mediaUrl = `https://mybusiness.googleapis.com/v4/${locationResourceName}/media`;

  try {
    const data = await safeGoogleFetch<ListMediaResponse>(mediaUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    });

    const mediaItems: MediaItem[] = data.mediaItems ?? [];

    // Extract logo and cover URLs
    let logoUrl: string | null = null;
    let coverUrl: string | null = null;
    let fallbackUrl: string | null = null;

    mediaItems.forEach((item) => {
      const category = item.locationAssociation?.category;
      const url = item.googleUrl ?? item.thumbnailUrl ?? null;

      if (!hasValue(url)) return;

      if (category === "PROFILE" || category === "LOGO") {
        logoUrl = url;
      } else if (category === "COVER") {
        coverUrl = url;
      } else if (!hasValue(fallbackUrl)) {
        fallbackUrl = url;
      }
    });

    // Use fallback if no specific images found
    if (!hasValue(logoUrl) && hasValue(fallbackUrl)) {
      logoUrl = fallbackUrl;
    }
    if (!hasValue(coverUrl) && hasValue(fallbackUrl)) {
      coverUrl = fallbackUrl;
    }

    const formatGoogleImageUrl = (url: string, size: string): string => {
      let normalized = url
        .replace(/=s\d+$/, `=${size}`)
        .replace(/=s0$/, `=${size}`);
      if (!normalized.includes("=s")) {
        normalized = `${normalized}=${size}`;
      }
      return normalized;
    };

    if (hasValue(logoUrl)) {
      logoUrl = formatGoogleImageUrl(logoUrl, "s200");
    } else {
      logoUrl = null;
    }

    if (hasValue(coverUrl)) {
      coverUrl = formatGoogleImageUrl(coverUrl, "s800");
    } else {
      coverUrl = null;
    }

    return { logoUrl, coverUrl, mediaItems };
  } catch (error) {
    // Log with context but return empty results
    if (isGoogleApiError(error)) {
      logger.warn({
        action: "getMediaPhotosFromGoogleAPI",
        error: `Media fetch failed (${error.status} ${error.code})`,
        message: error.message,
        isRetryable: error.isRetryable,
        url: mediaUrl,
      });

      // Provide helpful context for common errors
      if (error.code === "NOT_FOUND") {
        logger.warn({
          action: "getMediaPhotosFromGoogleAPI",
          error: "Location not found or media API not available",
        });
      } else if (error.code === "FORBIDDEN") {
        logger.warn({
          action: "getMediaPhotosFromGoogleAPI",
          error: "Permission denied. Check API scopes and account access",
        });
      } else if (error.code === "UNAUTHORIZED") {
        logger.warn({
          action: "getMediaPhotosFromGoogleAPI",
          error: "Token may be expired",
        });
      }
    } else {
      logError(`❌ [API Client] Media fetch error:`, {
        error: error instanceof Error ? error.message : String(error),
      });
    }

    return { logoUrl: null, coverUrl: null, mediaItems: [] };
  }
}

/**
 * Response from uploading media
 */
interface UploadMediaResponse {
  name?: string | null;
  googleUrl?: string | null;
  thumbnailUrl?: string | null;
}

/**
 * Upload media to a Google Business Profile location
 * Uses: POST https://mybusiness.googleapis.com/v4/{parent}/media
 */
export async function uploadLocationMedia(
  locationResourceName: string,
  category:
    | "COVER"
    | "PROFILE"
    | "LOGO"
    | "EXTERIOR"
    | "INTERIOR"
    | "PRODUCT"
    | "ADDITIONAL",
  base64Data: string,
  accessToken: string,
): Promise<{
  success: boolean;
  url?: string;
  error?: string;
  isRetryable?: boolean;
}> {
  // Ensure we have the full resource name
  if (!locationResourceName.startsWith("accounts/")) {
    const error = `Invalid resource name format: ${locationResourceName}. Expected: "accounts/{accountId}/locations/{locationId}"`;
    logError(`❌ [API Client] ${error}`);
    return { success: false, error, isRetryable: false };
  }

  const mediaUrl = `https://mybusiness.googleapis.com/v4/${locationResourceName}/media`;

  try {
    const data = await safeGoogleFetch<UploadMediaResponse>(mediaUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        locationAssociation: {
          category,
        },
        mediaFormat: "PHOTO",
        sourceUrl: `data:image/jpeg;base64,${base64Data}`,
      }),
    });

    const uploadedUrl = data.googleUrl ?? data.thumbnailUrl ?? null;

    // Fix the URL with proper size parameters
    let finalUrl = uploadedUrl;
    if (hasValue(finalUrl)) {
      if (category === "LOGO" || category === "PROFILE") {
        finalUrl = finalUrl.replace(/=s\d+$/, "=s200").replace(/=s0$/, "=s200");
        if (!finalUrl.includes("=s")) finalUrl += "=s200";
      } else if (category === "COVER") {
        finalUrl = finalUrl.replace(/=s\d+$/, "=s800").replace(/=s0$/, "=s800");
        if (!finalUrl.includes("=s")) finalUrl += "=s800";
      }
    } else {
      finalUrl = null;
    }

    return { success: true, url: hasValue(finalUrl) ? finalUrl : undefined };
  } catch (error) {
    if (isGoogleApiError(error)) {
      logError(
        `❌ [API Client] Upload failed (${error.status} ${error.code}):`,
        {
          message: error.message,
          isRetryable: error.isRetryable,
        },
      );
      return {
        success: false,
        error: error.toUserMessage(),
        isRetryable: error.isRetryable,
      };
    }

    logError(`❌ [API Client] Upload error:`, {
      error: error instanceof Error ? error.message : String(error),
    });
    return {
      success: false,
      error: error instanceof Error ? error.message : "Upload failed",
      isRetryable: false,
    };
  }
}

/**
 * Upload image to Google Business Profile via a public URL
 *
 * This is the preferred production approach:
 * 1. Upload image to Supabase Storage first
 * 2. Get a public URL
 * 3. Send the URL to Google (they fetch it)
 *
 * This method is more reliable than base64 and keeps a copy in our storage.
 *
 * @param locationResourceName - Full resource name (accounts/123/locations/456)
 * @param accessToken - Valid Google OAuth2 access token
 * @param publicImageUrl - Publicly accessible URL of the image
 * @param category - Type of media (PROFILE, COVER, etc.)
 */
export async function uploadImageToGoogle(
  locationResourceName: string,
  accessToken: string,
  publicImageUrl: string,
  category: "PROFILE" | "COVER" | "LOGO" | "ADDITIONAL" = "ADDITIONAL",
): Promise<{
  success: boolean;
  googleUrl?: string;
  error?: string;
  isRetryable?: boolean;
}> {
  // Validate resource name format
  if (!locationResourceName.startsWith("accounts/")) {
    return {
      success: false,
      error: `Invalid resource name format: ${locationResourceName}`,
      isRetryable: false,
    };
  }

  const mediaUrl = `https://mybusiness.googleapis.com/v4/${locationResourceName}/media`;

  try {
    const data = await safeGoogleFetch<UploadMediaResponse>(mediaUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        locationAssociation: {
          category,
        },
        mediaFormat: "PHOTO",
        sourceUrl: publicImageUrl, // Google fetches from this URL
      }),
    });

    const fetchedUrl = data.googleUrl ?? data.thumbnailUrl ?? null;
    let googleUrl = fetchedUrl;

    // Apply size parameters based on category
    if (hasValue(googleUrl)) {
      const size = category === "COVER" ? "s800" : "s200";
      googleUrl = googleUrl
        .replace(/=s\d+$/, `=${size}`)
        .replace(/=s0$/, `=${size}`);
      if (!googleUrl.includes("=s")) {
        googleUrl = `${googleUrl}=${size}`;
      }
    } else {
      googleUrl = null;
    }

    return {
      success: true,
      googleUrl: hasValue(googleUrl) ? googleUrl : undefined,
    };
  } catch (error) {
    if (isGoogleApiError(error)) {
      logError(
        `[uploadImageToGoogle] Failed (${error.status} ${error.code}):`,
        {
          message: error.message,
          isRetryable: error.isRetryable,
        },
      );
      return {
        success: false,
        error: error.toUserMessage(),
        isRetryable: error.isRetryable,
      };
    }

    logError("[uploadImageToGoogle] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Upload failed",
      isRetryable: false,
    };
  }
}

// ============================================================================
// Performance API Types & Client
// ============================================================================

export type DailyMetric =
  | "BUSINESS_IMPRESSIONS_DESKTOP_MAPS"
  | "BUSINESS_IMPRESSIONS_DESKTOP_SEARCH"
  | "BUSINESS_IMPRESSIONS_MOBILE_MAPS"
  | "BUSINESS_IMPRESSIONS_MOBILE_SEARCH"
  | "CALL_CLICKS"
  | "WEBSITE_CLICKS"
  | "BUSINESS_DIRECTION_REQUESTS"
  | "BUSINESS_BOOKINGS"
  | "BUSINESS_FOOD_ORDERS"
  | "BUSINESS_CONVERSATIONS";

export interface DailyMetricTimeSeries {
  dailyMetric: DailyMetric;
  timeSeries: {
    datedValues: Array<{
      date: { year: number; month: number; day: number };
      value: string;
    }>;
  };
}

export interface PerformanceMetricsResponse {
  multiDailyMetricTimeSeries?: DailyMetricTimeSeries[];
}

export interface PerformanceClient {
  locations: {
    fetchMultiDailyMetricsTimeSeries: (params: {
      location: string;
      dailyMetrics: DailyMetric[];
      dailyRange: {
        startDate: { year: number; month: number; day: number };
        endDate: { year: number; month: number; day: number };
      };
    }) => Promise<{ data: PerformanceMetricsResponse }>;
  };
}

/**
 * Create Business Profile Performance API client
 * For fetching metrics like views, clicks, calls, etc.
 *
 * All methods throw GoogleApiError with proper retry information.
 */
export function createPerformanceClient(
  accessToken: string,
): PerformanceClient {
  const baseUrl = "https://businessprofileperformance.googleapis.com/v1";
  const headers: HeadersInit = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };

  return {
    locations: {
      /**
       * Fetch multiple daily metrics for a location
       * @throws GoogleApiError on failure
       */
      fetchMultiDailyMetricsTimeSeries: async (params: {
        location: string; // e.g., "locations/123456789"
        dailyMetrics: DailyMetric[];
        dailyRange: {
          startDate: { year: number; month: number; day: number };
          endDate: { year: number; month: number; day: number };
        };
      }): Promise<{ data: PerformanceMetricsResponse }> => {
        const locationName = params.location.startsWith("locations/")
          ? params.location
          : `locations/${params.location}`;

        const url = new URL(
          `${baseUrl}/${locationName}:fetchMultiDailyMetricsTimeSeries`,
        );

        // Add query parameters
        params.dailyMetrics.forEach((metric) => {
          url.searchParams.append("dailyMetrics", metric);
        });
        url.searchParams.append(
          "dailyRange.startDate.year",
          params.dailyRange.startDate.year.toString(),
        );
        url.searchParams.append(
          "dailyRange.startDate.month",
          params.dailyRange.startDate.month.toString(),
        );
        url.searchParams.append(
          "dailyRange.startDate.day",
          params.dailyRange.startDate.day.toString(),
        );
        url.searchParams.append(
          "dailyRange.endDate.year",
          params.dailyRange.endDate.year.toString(),
        );
        url.searchParams.append(
          "dailyRange.endDate.month",
          params.dailyRange.endDate.month.toString(),
        );
        url.searchParams.append(
          "dailyRange.endDate.day",
          params.dailyRange.endDate.day.toString(),
        );

        const data = await safeGoogleFetch<PerformanceMetricsResponse>(
          url.toString(),
          { method: "GET", headers },
        );
        return { data };
      },
    },
  };
}
