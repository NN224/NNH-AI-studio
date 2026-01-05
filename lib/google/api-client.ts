// lib/google/api-client.ts
import { google, mybusinessbusinessinformation_v1 } from "googleapis";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts } from "@/lib/db/schema";
import { getOAuth2Client } from "./auth";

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
  refreshToken: string
): Promise<TokenRefreshResult> {
  try {
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({ refresh_token: refreshToken });

    const { credentials } = await oauth2Client.refreshAccessToken();

    if (!credentials.access_token) {
      return { success: false, error: "No access token received" };
    }

    // Update the database with new tokens
    await db
      .update(googleAccounts)
      .set({
        accessToken: credentials.access_token,
        tokenExpiresAt: credentials.expiry_date
          ? new Date(credentials.expiry_date)
          : null,
        updatedAt: new Date(),
      })
      .where(eq(googleAccounts.id, accountId));

    return { success: true, accessToken: credentials.access_token };
  } catch (error) {
    console.error("Token refresh error:", error);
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
export function createBusinessInfoClient(accessToken: string) {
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
export function createAccountManagementClient(accessToken: string) {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({ access_token: accessToken });

  return google.mybusinessaccountmanagement({
    version: "v1",
    auth: oauth2Client,
  });
}

/**
 * CUSTOM IMPLEMENTATION FOR REVIEWS AND POSTS
 * Mimics the library structure but uses direct fetch calls.
 */
export interface LocalPostCallToAction {
  actionType: string;
  url?: string;
}

export interface LocalPostRequestBody {
  languageCode: string;
  summary: string;
  topicType: string;
  callToAction?: LocalPostCallToAction;
}

export function createMyBusinessClient(accessToken: string) {
  const baseUrl = "https://mybusiness.googleapis.com/v4";
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };

  return {
    accounts: {
      locations: {
        reviews: {
          list: async (params: {
            parent: string;
            pageSize?: number;
            pageToken?: string;
          }) => {
            const url = new URL(`${baseUrl}/${params.parent}/reviews`);
            if (params.pageSize)
              url.searchParams.append("pageSize", params.pageSize.toString());
            if (params.pageToken)
              url.searchParams.append("pageToken", params.pageToken);

            const response = await fetch(url.toString(), {
              method: "GET",
              headers,
            });
            if (!response.ok) throw new Error(await response.text());
            return { data: await response.json() };
          },
          updateReply: async (params: {
            name: string;
            requestBody: { comment: string };
          }) => {
            const url = `${baseUrl}/${params.name}/reply`;
            const response = await fetch(url, {
              method: "PUT",
              headers,
              body: JSON.stringify(params.requestBody),
            });
            if (!response.ok) throw new Error(await response.text());
            return { data: await response.json() };
          },
        },
        localPosts: {
          create: async (params: {
            parent: string;
            requestBody: LocalPostRequestBody;
          }) => {
            const url = `${baseUrl}/${params.parent}/localPosts`;
            const response = await fetch(url, {
              method: "POST",
              headers,
              body: JSON.stringify(params.requestBody),
            });
            if (!response.ok) throw new Error(await response.text());
            return { data: await response.json() };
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
  address: GoogleLocation["storefrontAddress"]
): string {
  if (!address) return "";

  const parts: string[] = [];

  if (address.addressLines?.length) {
    parts.push(...address.addressLines);
  }
  if (address.locality) {
    parts.push(address.locality);
  }
  if (address.administrativeArea) {
    parts.push(address.administrativeArea);
  }
  if (address.postalCode) {
    parts.push(address.postalCode);
  }
  if (address.regionCode) {
    parts.push(address.regionCode);
  }

  return parts.filter(Boolean).join(", ");
}

/**
 * Check if an error is a rate limit error
 */
export function isRateLimitError(error: unknown): boolean {
  if (error && typeof error === "object" && "code" in error) {
    return (error as { code: number }).code === 429;
  }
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
 */
export function isAuthError(error: unknown): boolean {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code: number }).code;
    return code === 401 || code === 403;
  }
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
  placeId: string
): Promise<{ latitude: number; longitude: number } | null> {
  try {
    const apiKey = process.env.GOOGLE_PLACES_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    if (!apiKey) {
      console.warn("[API Client] No Google Places/Maps API key found for coordinates lookup");
      return null;
    }

    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=geometry&key=${apiKey}`;

    const response = await fetch(url);

    if (!response.ok) {
      console.warn(`[API Client] Places API error: ${response.status}`);
      return null;
    }

    const data = await response.json();

    if (data.status === "OK" && data.result?.geometry?.location) {
      return {
        latitude: data.result.geometry.location.lat,
        longitude: data.result.geometry.location.lng,
      };
    }

    console.warn(`[API Client] Places API returned status: ${data.status}`);
    return null;
  } catch (error) {
    console.error("[API Client] Failed to fetch coordinates:", error);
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
export function buildResourceName(accountId: string, locationId: string): string {
  // If locationId already contains "locations/", extract just the ID
  const locId = locationId.replace(/^locations\//, '');
  const accId = accountId.replace(/^accounts\//, '');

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
    category?: "COVER" | "PROFILE" | "LOGO" | "EXTERIOR" | "INTERIOR" | "PRODUCT" | "AT_WORK" | "FOOD_AND_DRINK" | "MENU" | "COMMON_AREA" | "ROOMS" | "TEAMS" | "ADDITIONAL" | null;
  } | null;
}

/**
 * Fetch media (photos) for a location
 * Uses: GET https://mybusiness.googleapis.com/v4/{parent}/media
 */
export async function fetchLocationMedia(
  locationResourceName: string,
  accessToken: string
): Promise<{ logoUrl: string | null; coverUrl: string | null; mediaItems: MediaItem[] }> {
  try {
    // Ensure we have the full resource name
    // If it doesn't start with "accounts/", it's incomplete
    if (!locationResourceName.startsWith("accounts/")) {
      console.error(`❌ [API Client] Invalid resource name format: ${locationResourceName}`);
      console.error(`   Expected: "accounts/{accountId}/locations/{locationId}"`);
      console.error(`   Received: "${locationResourceName}"`);
      return { logoUrl: null, coverUrl: null, mediaItems: [] };
    }

    // Build the media endpoint URL
    const mediaUrl = `https://mybusiness.googleapis.com/v4/${locationResourceName}/media`;

    const response = await fetch(mediaUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.warn(`⚠️ [API Client] Media fetch failed (${response.status}):`, {
        status: response.status,
        statusText: response.statusText,
        error: errorText.substring(0, 300),
        url: mediaUrl,
      });

      // Common error cases
      if (response.status === 404) {
        console.warn(`   → Location not found or media API not available for this location`);
      } else if (response.status === 403) {
        console.warn(`   → Permission denied. Check API scopes and account access`);
      } else if (response.status === 401) {
        console.warn(`   → Unauthorized. Token may be expired`);
      }

      return { logoUrl: null, coverUrl: null, mediaItems: [] };
    }

    const data = await response.json();
    const mediaItems: MediaItem[] = data.mediaItems || [];

    // Extract logo and cover URLs
    let logoUrl: string | null = null;
    let coverUrl: string | null = null;
    let fallbackUrl: string | null = null;

    mediaItems.forEach((item) => {
      const category = item.locationAssociation?.category;
      const url = item.googleUrl || item.thumbnailUrl;

      if (!url) return;

      if (category === "PROFILE" || category === "LOGO") {
        logoUrl = url;
      } else if (category === "COVER") {
        coverUrl = url;
      } else if (!fallbackUrl) {
        fallbackUrl = url;
      }
    });

    // Use fallback if no specific images found
    if (!logoUrl && fallbackUrl) {
      logoUrl = fallbackUrl;
    }
    if (!coverUrl && fallbackUrl) {
      coverUrl = fallbackUrl;
    }

    const formatGoogleImageUrl = (url: string, size: string): string => {
      let normalized = url.replace(/=s\d+$/, `=${size}`).replace(/=s0$/, `=${size}`);
      if (!normalized.includes("=s")) {
        normalized = `${normalized}=${size}`;
      }
      return normalized;
    };

    if (logoUrl && typeof logoUrl === "string") {
      logoUrl = formatGoogleImageUrl(logoUrl, "s200");
    } else {
      logoUrl = null;
    }

    if (coverUrl && typeof coverUrl === "string") {
      coverUrl = formatGoogleImageUrl(coverUrl, "s800");
    } else {
      coverUrl = null;
    }

    return { logoUrl, coverUrl, mediaItems };
  } catch (error) {
    console.error(`❌ [API Client] Media fetch error:`, {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    return { logoUrl: null, coverUrl: null, mediaItems: [] };
  }
}

/**
 * Upload media to a Google Business Profile location
 * Uses: POST https://mybusiness.googleapis.com/v4/{parent}/media
 */
export async function uploadLocationMedia(
  locationResourceName: string,
  category: "COVER" | "PROFILE" | "LOGO" | "EXTERIOR" | "INTERIOR" | "PRODUCT" | "ADDITIONAL",
  base64Data: string,
  accessToken: string
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    // Ensure we have the full resource name
    if (!locationResourceName.startsWith("accounts/")) {
      const error = `Invalid resource name format: ${locationResourceName}. Expected: "accounts/{accountId}/locations/{locationId}"`;
      console.error(`❌ [API Client] ${error}`);
      return { success: false, error };
    }

    const mediaUrl = `https://mybusiness.googleapis.com/v4/${locationResourceName}/media`;

    const response = await fetch(mediaUrl, {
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

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: { message: response.statusText } }));
      const errorMessage = errorData.error?.message || `Upload failed with status ${response.status}`;

      console.error(`❌ [API Client] Upload failed (${response.status}):`, {
        status: response.status,
        error: errorMessage,
      });

      return { success: false, error: errorMessage };
    }

    const data = await response.json();
    const uploadedUrl = data.googleUrl || data.thumbnailUrl;

    // Fix the URL with proper size parameters
    let finalUrl = uploadedUrl;
    if (finalUrl) {
      if (category === "LOGO" || category === "PROFILE") {
        finalUrl = finalUrl.replace(/=s\d+$/, "=s200").replace(/=s0$/, "=s200");
        if (!finalUrl.includes("=s")) finalUrl += "=s200";
      } else if (category === "COVER") {
        finalUrl = finalUrl.replace(/=s\d+$/, "=s800").replace(/=s0$/, "=s800");
        if (!finalUrl.includes("=s")) finalUrl += "=s800";
      }
    }

    return { success: true, url: finalUrl };
  } catch (error) {
    console.error(`❌ [API Client] Upload error:`, {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    return {
      success: false,
      error: error instanceof Error ? error.message : "Upload failed",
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
  category: "PROFILE" | "COVER" | "LOGO" | "ADDITIONAL" = "ADDITIONAL"
): Promise<{ success: boolean; googleUrl?: string; error?: string }> {
  try {
    // Validate resource name format
    if (!locationResourceName.startsWith("accounts/")) {
      return {
        success: false,
        error: `Invalid resource name format: ${locationResourceName}`,
      };
    }

    const mediaUrl = `https://mybusiness.googleapis.com/v4/${locationResourceName}/media`;

    const response = await fetch(mediaUrl, {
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

    if (!response.ok) {
      const errorData = await response
        .json()
        .catch(() => ({ error: { message: response.statusText } }));
      const errorMessage =
        errorData.error?.message || `Upload failed with status ${response.status}`;

      console.error(`[uploadImageToGoogle] Failed (${response.status}):`, errorMessage);

      return { success: false, error: errorMessage };
    }

    const data = await response.json();
    let googleUrl = data.googleUrl || data.thumbnailUrl;

    // Apply size parameters based on category
    if (googleUrl) {
      const size = category === "COVER" ? "s800" : "s200";
      googleUrl = googleUrl.replace(/=s\d+$/, `=${size}`).replace(/=s0$/, `=${size}`);
      if (!googleUrl.includes("=s")) {
        googleUrl = `${googleUrl}=${size}`;
      }
    }

    return { success: true, googleUrl };
  } catch (error) {
    console.error("[uploadImageToGoogle] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Upload failed",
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

/**
 * Create Business Profile Performance API client
 * For fetching metrics like views, clicks, calls, etc.
 */
export function createPerformanceClient(accessToken: string) {
  const baseUrl = "https://businessprofileperformance.googleapis.com/v1";
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };

  return {
    locations: {
      /**
       * Fetch multiple daily metrics for a location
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
          `${baseUrl}/${locationName}:fetchMultiDailyMetricsTimeSeries`
        );

        // Add query parameters
        params.dailyMetrics.forEach((metric) => {
          url.searchParams.append("dailyMetrics", metric);
        });
        url.searchParams.append(
          "dailyRange.startDate.year",
          params.dailyRange.startDate.year.toString()
        );
        url.searchParams.append(
          "dailyRange.startDate.month",
          params.dailyRange.startDate.month.toString()
        );
        url.searchParams.append(
          "dailyRange.startDate.day",
          params.dailyRange.startDate.day.toString()
        );
        url.searchParams.append(
          "dailyRange.endDate.year",
          params.dailyRange.endDate.year.toString()
        );
        url.searchParams.append(
          "dailyRange.endDate.month",
          params.dailyRange.endDate.month.toString()
        );
        url.searchParams.append(
          "dailyRange.endDate.day",
          params.dailyRange.endDate.day.toString()
        );

        const response = await fetch(url.toString(), {
          method: "GET",
          headers,
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Performance API error: ${response.status} - ${errorText}`);
        }

        return { data: await response.json() };
      },
    },
  };
}
