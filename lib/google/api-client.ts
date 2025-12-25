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
 * Create an authenticated Google My Business v4 client (for reviews)
 */
export function createMyBusinessClient(accessToken: string) {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({ access_token: accessToken });

  return google.mybusiness({
    version: "v4",
    auth: oauth2Client,
  });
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
