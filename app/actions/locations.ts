// app/actions/locations.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { google } from "googleapis";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { getOAuth2Client } from "@/lib/google/auth";

interface SyncResult {
  success: boolean;
  error?: string;
  errorCode?: "NO_AUTH" | "NO_GOOGLE_ACCOUNT" | "TOKEN_EXPIRED" | "SYNC_ERROR";
  syncedCount?: number;
}

interface GoogleLocation {
  name?: string | null;
  title?: string | null;
  storeCode?: string | null;
  storefrontAddress?: {
    addressLines?: string[] | null;
    locality?: string | null;
    administrativeArea?: string | null;
    postalCode?: string | null;
    regionCode?: string | null;
  } | null;
  categories?: {
    primaryCategory?: {
      displayName?: string | null;
    } | null;
  } | null;
  latlng?: {
    latitude?: number | null;
    longitude?: number | null;
  } | null;
  metadata?: {
    mapsUri?: string | null;
  } | null;
}

interface GoogleAccount {
  name?: string | null;
}

/**
 * Refresh Google access token using refresh token
 */
async function refreshAccessToken(
  accountId: string,
  refreshToken: string
): Promise<string | null> {
  try {
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({ refresh_token: refreshToken });

    const { credentials } = await oauth2Client.refreshAccessToken();

    if (!credentials.access_token) {
      return null;
    }

    // Update token in database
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

    return credentials.access_token;
  } catch {
    return null;
  }
}

/**
 * Get valid access token, refreshing if necessary
 */
async function getValidAccessToken(
  account: {
    id: string;
    accessToken: string;
    refreshToken: string;
    tokenExpiresAt: Date | null;
  }
): Promise<string | null> {
  const now = new Date();
  const bufferMs = 5 * 60 * 1000; // 5 minutes buffer

  // Check if token is expired or about to expire
  if (account.tokenExpiresAt && account.tokenExpiresAt.getTime() - bufferMs < now.getTime()) {
    return refreshAccessToken(account.id, account.refreshToken);
  }

  return account.accessToken;
}

/**
 * Sync locations from Google Business Profile
 */
export async function syncLocationsAction(): Promise<SyncResult> {
  try {
    // 1. Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Please log in to sync locations.",
        errorCode: "NO_AUTH",
      };
    }

    // 2. Get Google account for this user
    const googleAccount = await db
      .select({
        id: googleAccounts.id,
        accessToken: googleAccounts.accessToken,
        refreshToken: googleAccounts.refreshToken,
        tokenExpiresAt: googleAccounts.tokenExpiresAt,
        status: googleAccounts.status,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return {
        success: false,
        error: "No Google account connected. Please connect your Google Business Profile first.",
        errorCode: "NO_GOOGLE_ACCOUNT",
      };
    }

    const account = googleAccount[0];

    // Check if account is disconnected
    if (account.status === "disconnected" || account.status === "expired") {
      return {
        success: false,
        error: "Your Google account connection has expired. Please reconnect.",
        errorCode: "TOKEN_EXPIRED",
      };
    }

    // 3. Get valid access token
    const accessToken = await getValidAccessToken(account);

    if (!accessToken) {
      // Mark account as expired
      await db
        .update(googleAccounts)
        .set({ status: "expired", updatedAt: new Date() })
        .where(eq(googleAccounts.id, account.id));

      return {
        success: false,
        error: "Google token expired. Please reconnect your Google account.",
        errorCode: "TOKEN_EXPIRED",
      };
    }

    // 4. Initialize Google My Business API
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({ access_token: accessToken });

    const mybusinessaccountmanagement = google.mybusinessaccountmanagement({
      version: "v1",
      auth: oauth2Client,
    });

    const mybusinessbusinessinformation = google.mybusinessbusinessinformation({
      version: "v1",
      auth: oauth2Client,
    });

    // 5. Get accounts list
    const accountsResponse = await mybusinessaccountmanagement.accounts.list();
    const accounts = (accountsResponse.data.accounts || []) as GoogleAccount[];

    if (accounts.length === 0) {
      return {
        success: true,
        syncedCount: 0,
        error: "No Google Business accounts found.",
      };
    }

    // 6. Fetch locations from all accounts
    let syncedCount = 0;

    for (const gmbAccount of accounts) {
      if (!gmbAccount.name) continue;

      try {
        const locationsResponse =
          await mybusinessbusinessinformation.accounts.locations.list({
            parent: gmbAccount.name,
            readMask: "name,title,storeCode,storefrontAddress,categories,latlng,metadata",
          });

        const fetchedLocations = (locationsResponse.data.locations || []) as GoogleLocation[];

        // 7. Upsert locations
        for (const loc of fetchedLocations) {
          if (!loc.name || !loc.title) continue;

          const googleLocationId = loc.name;
          const address = loc.storefrontAddress
            ? {
                addressLines: loc.storefrontAddress.addressLines,
                locality: loc.storefrontAddress.locality,
                administrativeArea: loc.storefrontAddress.administrativeArea,
                postalCode: loc.storefrontAddress.postalCode,
                regionCode: loc.storefrontAddress.regionCode,
              }
            : null;

          // Check if location exists
          const existing = await db
            .select({ id: locations.id })
            .from(locations)
            .where(eq(locations.googleLocationId, googleLocationId))
            .limit(1);

          if (existing.length > 0) {
            // Update existing location
            await db
              .update(locations)
              .set({
                locationName: loc.title,
                storeCode: loc.storeCode ?? null,
                address,
                primaryCategory: loc.categories?.primaryCategory?.displayName ?? null,
                latitude: loc.latlng?.latitude?.toString() ?? null,
                longitude: loc.latlng?.longitude?.toString() ?? null,
                metadata: loc.metadata ?? null,
                lastSyncAt: new Date(),
              })
              .where(eq(locations.googleLocationId, googleLocationId));
          } else {
            // Insert new location
            await db.insert(locations).values({
              accountId: account.id,
              googleLocationId,
              locationName: loc.title,
              storeCode: loc.storeCode ?? null,
              address,
              primaryCategory: loc.categories?.primaryCategory?.displayName ?? null,
              latitude: loc.latlng?.latitude?.toString() ?? null,
              longitude: loc.latlng?.longitude?.toString() ?? null,
              metadata: loc.metadata ?? null,
              lastSyncAt: new Date(),
            });
          }

          syncedCount++;
        }
      } catch (locationError) {
        console.error(`Error fetching locations for account ${gmbAccount.name}:`, locationError);
        // Continue with other accounts
      }
    }

    // 8. Revalidate the locations page
    revalidatePath("/dashboard/locations");

    return {
      success: true,
      syncedCount,
    };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    console.error("Sync locations error:", errorMessage);

    return {
      success: false,
      error: `Failed to sync locations: ${errorMessage}`,
      errorCode: "SYNC_ERROR",
    };
  }
}

/**
 * Get all locations for the current user
 */
export async function getLocationsAction() {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { locations: [], error: "Not authenticated" };
    }

    // Get user's Google account
    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return { locations: [], hasGoogleAccount: false };
    }

    // Fetch locations for this account
    const userLocations = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
        address: locations.address,
        averageRating: locations.averageRating,
        totalReviewCount: locations.totalReviewCount,
        primaryCategory: locations.primaryCategory,
        lastSyncAt: locations.lastSyncAt,
        isSyncing: locations.isSyncing,
      })
      .from(locations)
      .where(eq(locations.accountId, googleAccount[0].id))
      .orderBy(locations.locationName);

    return { locations: userLocations, hasGoogleAccount: true };
  } catch (error) {
    console.error("Get locations error:", error);
    return { locations: [], error: "Failed to fetch locations" };
  }
}
