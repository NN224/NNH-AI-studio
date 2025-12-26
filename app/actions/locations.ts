// app/actions/locations.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq, sql, and } from "drizzle-orm";
import { google } from "googleapis";
import { z } from "zod";
import { db } from "@/lib/db";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { getOAuth2Client } from "@/lib/google/auth";
import { createSafeAction } from "@/lib/safe-action";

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
  latlng?: {
    latitude?: number | null;
    longitude?: number | null;
  } | null;
  metadata?: {
    mapsUri?: string | null;
  } | null;
  // New SEO fields
  phoneNumbers?: {
    primaryPhone?: string | null;
    additionalPhones?: string[] | null;
  } | null;
  websiteUri?: string | null;
  regularHours?: {
    periods?: Array<{
      openDay?: string | null;
      openTime?: { hours?: number; minutes?: number } | null;
      closeDay?: string | null;
      closeTime?: { hours?: number; minutes?: number } | null;
    }> | null;
  } | null;
  profile?: {
    description?: string | null;
  } | null;
}

interface GoogleAccount {
  name?: string | null;
}

// Media item interface from Google API
interface MediaItem {
  name?: string | null;
  mediaFormat?: string | null;
  googleUrl?: string | null;
  thumbnailUrl?: string | null;
  locationAssociation?: {
    category?: "COVER" | "PROFILE" | "LOGO" | "EXTERIOR" | "INTERIOR" | "PRODUCT" | "AT_WORK" | "FOOD_AND_DRINK" | "MENU" | "COMMON_AREA" | "ROOMS" | "TEAMS" | "ADDITIONAL" | null;
  } | null;
}

// Extended metadata with images
interface LocationMetadata {
  mapsUri?: string | null;
  placeId?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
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
 * Fetch media (logo & cover) for a location
 * Uses: GET https://mybusiness.googleapis.com/v4/{accountName}/{locationName}/media
 */
async function fetchLocationMedia(
  accountName: string,
  locationName: string,
  accessToken: string
): Promise<{ logoUrl: string | null; coverUrl: string | null }> {
  try {
    // Build the correct endpoint
    // accountName = "accounts/123456789"
    // locationName = "locations/987654321"
    // Full path = "accounts/123456789/locations/987654321/media"
    const mediaPath = `${accountName}/${locationName}/media`;
    
    // Try v4 API first (recommended by Google)
    const response = await fetch(
      `https://mybusiness.googleapis.com/v4/${mediaPath}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.log(`Media fetch returned ${response.status} for ${mediaPath}:`, errorText);
      return { logoUrl: null, coverUrl: null };
    }

    const data = await response.json();
    const mediaItems: MediaItem[] = data.mediaItems || [];

    let logoUrl: string | null = null;
    let coverUrl: string | null = null;
    let fallbackUrl: string | null = null;

    for (const item of mediaItems) {
      const category = item.locationAssociation?.category;
      const url = item.googleUrl || item.thumbnailUrl;

      if (!url) continue;

      // Find PROFILE/LOGO for logo
      if (category === "PROFILE" || category === "LOGO") {
        logoUrl = url;
      }
      // Find COVER for cover
      else if (category === "COVER") {
        coverUrl = url;
      }
      // Keep first image as fallback
      else if (!fallbackUrl) {
        fallbackUrl = url;
      }
    }

    // Use fallback if no specific images found
    if (!logoUrl && fallbackUrl) {
      logoUrl = fallbackUrl;
    }
    if (!coverUrl && fallbackUrl) {
      coverUrl = fallbackUrl;
    }

    // Fix Google image URLs - replace =s0 with proper size
    // Logo: 200px, Cover: 800px
    if (logoUrl) {
      logoUrl = logoUrl.replace(/=s\d+$/, '=s200').replace(/=s0$/, '=s200');
      if (!logoUrl.includes('=s')) logoUrl += '=s200';
    }
    if (coverUrl) {
      coverUrl = coverUrl.replace(/=s\d+$/, '=s800').replace(/=s0$/, '=s800');
      if (!coverUrl.includes('=s')) coverUrl += '=s800';
    }

    console.log(`Media fetched for ${locationName}: logo=${!!logoUrl}, cover=${!!coverUrl}`);
    return { logoUrl, coverUrl };
  } catch (error) {
    console.error(`Error fetching media for ${locationName}:`, error);
    return { logoUrl: null, coverUrl: null };
  }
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
            readMask: "name,title,storeCode,storefrontAddress,categories,serviceArea,latlng,metadata,phoneNumbers,websiteUri,regularHours,profile",
          });

        const fetchedLocations = (locationsResponse.data.locations || []) as GoogleLocation[];

        // Debug log for categories
        if (fetchedLocations.length > 0) {
          console.log("=== SYNC DEBUG: Categories from Google ===");
          console.log(JSON.stringify(fetchedLocations[0].categories, null, 2));
        }

        // 7. Upsert locations with media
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

          // Extract new SEO fields
          const phone = loc.phoneNumbers?.primaryPhone ?? null;
          const websiteUrl = loc.websiteUri ?? null;
          const regularHours = loc.regularHours ?? null;
          const description = loc.profile?.description ?? null;

          // Note: socialMediaUrls cannot be read from Google API (only write)
          // Social profiles must be added manually by users

          // Fetch media (logo & cover) for this location
          const { logoUrl, coverUrl } = await fetchLocationMedia(
            gmbAccount.name,
            loc.name,
            accessToken
          );

          // Build enhanced metadata with images
          const enhancedMetadata: LocationMetadata = {
            mapsUri: loc.metadata?.mapsUri ?? null,
            logoUrl,
            coverUrl,
          };

          // Extract additional categories
          const additionalCats = loc.categories?.additionalCategories?.map(cat => ({
            displayName: cat.displayName ?? "",
            categoryId: cat.name?.replace("categories/", "") ?? "",
          })) ?? null;

          // Check if location exists
          const existing = await db
            .select({ id: locations.id, metadata: locations.metadata })
            .from(locations)
            .where(eq(locations.googleLocationId, googleLocationId))
            .limit(1);

          if (existing.length > 0) {
            // Preserve existing images if new ones weren't found
            const existingMeta = existing[0].metadata as LocationMetadata | null;
            if (!logoUrl && existingMeta?.logoUrl) {
              enhancedMetadata.logoUrl = existingMeta.logoUrl;
            }
            if (!coverUrl && existingMeta?.coverUrl) {
              enhancedMetadata.coverUrl = existingMeta.coverUrl;
            }

            // Update existing location
            await db
              .update(locations)
              .set({
                locationName: loc.title,
                storeCode: loc.storeCode ?? null,
                address,
                primaryCategory: loc.categories?.primaryCategory?.displayName ?? null,
                primaryCategoryId: loc.categories?.primaryCategory?.name?.replace("categories/", "") ?? null,
                additionalCategories: additionalCats,
                serviceArea: loc.serviceArea ?? null,
                latitude: loc.latlng?.latitude?.toString() ?? null,
                longitude: loc.latlng?.longitude?.toString() ?? null,
                metadata: enhancedMetadata,
                phone,
                websiteUrl,
                regularHours,
                description,
                // Note: socialProfiles not synced from Google (read not supported)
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
              primaryCategoryId: loc.categories?.primaryCategory?.name?.replace("categories/", "") ?? null,
              additionalCategories: additionalCats,
              serviceArea: loc.serviceArea ?? null,
              latitude: loc.latlng?.latitude?.toString() ?? null,
              longitude: loc.latlng?.longitude?.toString() ?? null,
              metadata: enhancedMetadata,
              phone,
              websiteUrl,
              regularHours,
              description,
              // Note: socialProfiles not synced from Google (read not supported)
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
 * If no locations exist, automatically sync from Google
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
      .select({ id: googleAccounts.id, status: googleAccounts.status })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return { locations: [], hasGoogleAccount: false };
    }

    const account = googleAccount[0];

    // Fetch locations for this account
    const userLocations = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
        storeCode: locations.storeCode,
        address: locations.address,
        averageRating: locations.averageRating,
        totalReviewCount: locations.totalReviewCount,
        primaryCategory: locations.primaryCategory,
        lastSyncAt: locations.lastSyncAt,
        isSyncing: locations.isSyncing,
      })
      .from(locations)
      .where(eq(locations.accountId, account.id))
      .orderBy(locations.locationName);

    // Cast the address field to proper type
    const typedLocations = userLocations.map((loc) => ({
      ...loc,
      address: loc.address as {
        addressLines?: string[] | null;
        locality?: string | null;
        administrativeArea?: string | null;
        postalCode?: string | null;
        regionCode?: string | null;
      } | null,
    }));

    return { 
      locations: typedLocations, 
      hasGoogleAccount: true,
      needsSync: typedLocations.length === 0 && account.status === "connected",
    };
  } catch (error) {
    console.error("Get locations error:", error);
    return { locations: [], error: "Failed to fetch locations" };
  }
}

/**
 * Get locations with automatic sync if empty
 * This is the main function to use on page load
 */
export async function getOrSyncLocationsAction() {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { 
        locations: [], 
        hasGoogleAccount: false,
        error: "Not authenticated",
        errorCode: "NO_AUTH" as const,
      };
    }

    // Get user's Google account
    const googleAccount = await db
      .select({ 
        id: googleAccounts.id, 
        status: googleAccounts.status,
        accessToken: googleAccounts.accessToken,
        refreshToken: googleAccounts.refreshToken,
        tokenExpiresAt: googleAccounts.tokenExpiresAt,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return { 
        locations: [], 
        hasGoogleAccount: false,
        error: "No Google account connected",
        errorCode: "NO_GOOGLE_ACCOUNT" as const,
      };
    }

    const account = googleAccount[0];

    // Check if account is disconnected or expired
    if (account.status === "disconnected" || account.status === "expired") {
      return { 
        locations: [], 
        hasGoogleAccount: true,
        error: "Google account connection expired. Please reconnect.",
        errorCode: "TOKEN_EXPIRED" as const,
      };
    }

    // Fetch existing locations
    let userLocations = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
        storeCode: locations.storeCode,
        address: locations.address,
        averageRating: locations.averageRating,
        totalReviewCount: locations.totalReviewCount,
        primaryCategory: locations.primaryCategory,
        lastSyncAt: locations.lastSyncAt,
        isSyncing: locations.isSyncing,
        metadata: locations.metadata,
        phone: locations.phone,
        websiteUrl: locations.websiteUrl,
        regularHours: locations.regularHours,
      })
      .from(locations)
      .where(eq(locations.accountId, account.id))
      .orderBy(locations.locationName);

    // AUTO-SYNC: If no locations found, try to sync from Google
    if (userLocations.length === 0) {
      console.log("No locations found, initiating auto-sync...");
      
      const syncResult = await syncLocationsAction();
      
      if (syncResult.success && syncResult.syncedCount && syncResult.syncedCount > 0) {
        // Re-fetch locations after sync
        userLocations = await db
          .select({
            id: locations.id,
            locationName: locations.locationName,
            storeCode: locations.storeCode,
            address: locations.address,
            averageRating: locations.averageRating,
            totalReviewCount: locations.totalReviewCount,
            primaryCategory: locations.primaryCategory,
            lastSyncAt: locations.lastSyncAt,
            isSyncing: locations.isSyncing,
            metadata: locations.metadata,
            phone: locations.phone,
            websiteUrl: locations.websiteUrl,
            regularHours: locations.regularHours,
          })
          .from(locations)
          .where(eq(locations.accountId, account.id))
          .orderBy(locations.locationName);
      }
    }

    // Get pending review counts for all locations
    const locationIds = userLocations.map(l => l.id);
    const pendingCounts = locationIds.length > 0 
      ? await db
          .select({
            locationId: reviews.locationId,
            count: sql<number>`count(*)`,
          })
          .from(reviews)
          .where(and(
            sql`${reviews.locationId} IN (${sql.join(locationIds.map(id => sql`${id}`), sql`, `)})`,
            eq(reviews.isReplied, false)
          ))
          .groupBy(reviews.locationId)
      : [];
    
    // Create a map for quick lookup
    const pendingMap = new Map(pendingCounts.map(p => [p.locationId, Number(p.count)]));

    // Cast the address and metadata fields to proper types
    const typedLocations = userLocations.map((loc) => ({
      ...loc,
      address: loc.address as {
        addressLines?: string[] | null;
        locality?: string | null;
        administrativeArea?: string | null;
        postalCode?: string | null;
        regionCode?: string | null;
      } | null,
      metadata: loc.metadata as {
        mapsUri?: string | null;
        placeId?: string | null;
        logoUrl?: string | null;
        coverUrl?: string | null;
      } | null,
      regularHours: loc.regularHours as {
        periods?: Array<{
          openDay: string;
          closeDay: string;
          openTime?: { hours?: number; minutes?: number };
          closeTime?: { hours?: number; minutes?: number };
        }> | null;
      } | null,
      pendingReviewsCount: pendingMap.get(loc.id) ?? 0,
    }));

    return { 
      locations: typedLocations, 
      hasGoogleAccount: true,
    };
  } catch (error) {
    console.error("Get or sync locations error:", error);
    return { 
      locations: [], 
      hasGoogleAccount: true,
      error: "Failed to fetch locations",
      errorCode: "SYNC_ERROR" as const,
    };
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// LOCATION UPDATE ACTIONS (With Ownership Verification)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Ownership Chain: User → GoogleAccount → Location
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Update Location Schema
 *
 * Matches BusinessInfoFormData from the client
 */
const updateLocationSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  data: z.object({
    // Safe fields (no re-verification needed)
    phone: z.string().nullable().optional(),
    websiteUrl: z.string().url("Invalid website URL").nullable().optional().or(z.literal("")),
    regularHours: z.object({
      periods: z.array(z.object({
        openDay: z.string().nullable().optional(),
        openTime: z.object({
          hours: z.number().min(0).max(23).optional(),
          minutes: z.number().min(0).max(59).optional(),
        }).nullable().optional(),
        closeDay: z.string().nullable().optional(),
        closeTime: z.object({
          hours: z.number().min(0).max(23).optional(),
          minutes: z.number().min(0).max(59).optional(),
        }).nullable().optional(),
      })).nullable().optional(),
    }).nullable().optional(),
    description: z.string().max(750, "Description must be less than 750 characters").nullable().optional(),
    socialProfiles: z.object({
      facebook: z.string().url().nullable().optional(),
      instagram: z.string().url().nullable().optional(),
      linkedin: z.string().url().nullable().optional(),
      twitter: z.string().url().nullable().optional(),
      youtube: z.string().url().nullable().optional(),
      tiktok: z.string().url().nullable().optional(),
      pinterest: z.string().url().nullable().optional(),
    }).nullable().optional(),
    // Sensitive fields (may trigger re-verification)
    title: z.string().min(1, "Business name is required").nullable().optional(),
    primaryCategory: z.object({
      displayName: z.string(),
      categoryId: z.string(),
    }).nullable().optional(),
    storefrontAddress: z.object({
      regionCode: z.string().optional(),
      languageCode: z.string().optional(),
      postalCode: z.string().optional(),
      administrativeArea: z.string().optional(),
      locality: z.string().optional(),
      addressLines: z.array(z.string()).optional(),
    }).nullable().optional(),
  }),
});

/**
 * Update Location (Safe Action)
 *
 * Updates location data with strict ownership verification
 */
export const updateLocation = createSafeAction(
  "updateLocation",
  updateLocationSchema,
  async (input, user) => {
    // Step 1: Get user's Google account
    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      throw new Error("No Google account connected. Please connect your account first.");
    }

    // Step 2: Verify user owns this location (ownership check)
    const location = await db
      .select({ id: locations.id, accountId: locations.accountId })
      .from(locations)
      .where(
        and(
          eq(locations.id, input.locationId),
          eq(locations.accountId, googleAccount[0].id) // ✅ Ownership check
        )
      )
      .limit(1);

    if (location.length === 0) {
      throw new Error("Location not found or you don't have permission to update it.");
    }

    // Step 3: Build update data
    const updateData: Record<string, unknown> = {
      phone: input.data.phone,
      websiteUrl: input.data.websiteUrl,
      regularHours: input.data.regularHours,
      description: input.data.description,
      socialProfiles: input.data.socialProfiles,
      updatedAt: new Date(),
    };

    // Update sensitive fields if provided
    if (input.data.title !== undefined) {
      updateData.locationName = input.data.title;
    }
    if (input.data.primaryCategory !== undefined) {
      updateData.primaryCategory = input.data.primaryCategory?.displayName || null;
      updateData.primaryCategoryId = input.data.primaryCategory?.categoryId || null;
    }
    if (input.data.storefrontAddress !== undefined) {
      updateData.address = input.data.storefrontAddress;
    }

    // Step 4: Update the location in DB
    await db
      .update(locations)
      .set(updateData)
      .where(eq(locations.id, input.locationId));

    // Step 5: Revalidate paths
    revalidatePath("/dashboard/locations");
    revalidatePath(`/dashboard/locations/${input.locationId}`);
    revalidatePath("/dashboard");

    return {
      success: true,
      locationId: input.locationId,
      message: "Location updated successfully!",
    };
  }
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// LEGACY ACTIONS (Keep for backward compatibility)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * @deprecated Use updateLocation instead
 */
interface UpdateLocationData {
  phone?: string | null;
  websiteUrl?: string | null;
  regularHours?: {
    periods?: Array<{
      openDay?: string | null;
      openTime?: { hours?: number; minutes?: number } | null;
      closeDay?: string | null;
      closeTime?: { hours?: number; minutes?: number } | null;
    }> | null;
  } | null;
  description?: string | null;
  socialProfiles?: {
    facebook?: string | null;
    instagram?: string | null;
    linkedin?: string | null;
    twitter?: string | null;
    youtube?: string | null;
    tiktok?: string | null;
    pinterest?: string | null;
  } | null;
  title?: string | null;
  primaryCategory?: {
    displayName: string;
    categoryId: string;
  } | null;
  storefrontAddress?: {
    regionCode?: string;
    languageCode?: string;
    postalCode?: string;
    administrativeArea?: string;
    locality?: string;
    addressLines?: string[];
  } | null;
}

export async function updateLocationAction(
  locationId: string,
  data: UpdateLocationData
): Promise<{ success: boolean; error?: string }> {
  try {
    const result = await updateLocation({ locationId, data });
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update location",
    };
  }
}

/**
 * Sync to Google Schema
 */
const syncToGoogleSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

/**
 * Sync Location to Google (Safe Action)
 *
 * Syncs local changes to Google Business Profile with ownership verification
 */
export const syncLocationToGoogle = createSafeAction(
  "syncLocationToGoogle",
  syncToGoogleSchema,
  async (input, user) => {
    // Step 1: Get user's Google account with tokens
    const googleAccount = await db
      .select()
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      throw new Error("No Google account connected. Please connect your account first.");
    }

    const account = googleAccount[0];

    // Step 2: Get the location data with ownership verification
    const locationData = await db
      .select()
      .from(locations)
      .where(
        and(
          eq(locations.id, input.locationId),
          eq(locations.accountId, account.id) // ✅ Ownership check
        )
      )
      .limit(1);

    if (locationData.length === 0) {
      throw new Error("Location not found or you don't have permission to sync it.");
    }

    const loc = locationData[0];

    // Step 3: Get valid access token
    let accessToken = account.accessToken;

    if (account.refreshToken) {
      const newToken = await refreshAccessToken(account.id, account.refreshToken);
      if (newToken) {
        accessToken = newToken;
      }
    }

    if (!accessToken) {
      throw new Error("Invalid access token. Please reconnect your Google account.");
    }

    // Step 4: Build the update payload for Google API
    const updatePayload: Record<string, unknown> = {};
    const updateMaskFields: string[] = [];

    // === SAFE FIELDS (no re-verification needed) ===

    // Phone numbers
    if (loc.phone) {
      updatePayload.phoneNumbers = {
        primaryPhone: loc.phone,
      };
      updateMaskFields.push("phoneNumbers");
    }

    // Website
    if (loc.websiteUrl) {
      updatePayload.websiteUri = loc.websiteUrl;
      updateMaskFields.push("websiteUri");
    }

    // Regular hours
    if (loc.regularHours) {
      updatePayload.regularHours = loc.regularHours;
      updateMaskFields.push("regularHours");
    }

    // Description (profile)
    if (loc.description) {
      updatePayload.profile = {
        description: loc.description,
      };
      updateMaskFields.push("profile.description");
    }

    // Social Media URLs (Google API format)
    const socialProfiles = loc.socialProfiles as {
      facebook?: string | null;
      instagram?: string | null;
      linkedin?: string | null;
      twitter?: string | null;
      youtube?: string | null;
      tiktok?: string | null;
      pinterest?: string | null;
    } | null;

    if (socialProfiles && Object.keys(socialProfiles).length > 0) {
      const socialMediaUrls: Array<{ platform: string; url: string }> = [];

      if (socialProfiles.facebook) {
        socialMediaUrls.push({ platform: "FACEBOOK", url: socialProfiles.facebook });
      }
      if (socialProfiles.instagram) {
        socialMediaUrls.push({ platform: "INSTAGRAM", url: socialProfiles.instagram });
      }
      if (socialProfiles.linkedin) {
        socialMediaUrls.push({ platform: "LINKEDIN", url: socialProfiles.linkedin });
      }
      if (socialProfiles.twitter) {
        socialMediaUrls.push({ platform: "TWITTER", url: socialProfiles.twitter });
      }
      if (socialProfiles.youtube) {
        socialMediaUrls.push({ platform: "YOUTUBE", url: socialProfiles.youtube });
      }
      if (socialProfiles.tiktok) {
        socialMediaUrls.push({ platform: "TIKTOK", url: socialProfiles.tiktok });
      }
      if (socialProfiles.pinterest) {
        socialMediaUrls.push({ platform: "PINTEREST", url: socialProfiles.pinterest });
      }

      if (socialMediaUrls.length > 0) {
        updatePayload.socialMediaUrls = socialMediaUrls;
        updateMaskFields.push("socialMediaUrls");
      }
    }

    // === SENSITIVE FIELDS (may trigger re-verification) ===

    // Business Name (title)
    if (loc.locationName) {
      updatePayload.title = loc.locationName;
      updateMaskFields.push("title");
    }

    // Address (storefrontAddress)
    const address = loc.address as {
      addressLines?: string[] | null;
      locality?: string | null;
      administrativeArea?: string | null;
      postalCode?: string | null;
      regionCode?: string | null;
      languageCode?: string | null;
    } | null;

    if (address) {
      updatePayload.storefrontAddress = {
        regionCode: address.regionCode || "AE",
        languageCode: address.languageCode || "en",
        postalCode: address.postalCode || "",
        administrativeArea: address.administrativeArea || "",
        locality: address.locality || "",
        addressLines: address.addressLines || [],
      };
      updateMaskFields.push("storefrontAddress");
    }

    // Primary Category
    const primaryCategoryId = loc.primaryCategoryId as string | null;
    if (primaryCategoryId) {
      updatePayload.categories = {
        primaryCategory: {
          name: primaryCategoryId,
        },
      };
      updateMaskFields.push("categories.primaryCategory");
    }

    if (updateMaskFields.length === 0) {
      throw new Error("No changes to sync. Please make some updates first.");
    }

    // Step 5: Call Google API to update the location
    const googleLocationId = loc.googleLocationId;
    const apiUrl = `https://mybusinessbusinessinformation.googleapis.com/v1/${googleLocationId}?updateMask=${updateMaskFields.join(",")}`;

    const response = await fetch(apiUrl, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updatePayload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("Google API error:", errorData);
      throw new Error(
        errorData.error?.message || `Google API error: ${response.status}`
      );
    }

    // Step 6: Update last sync time
    await db
      .update(locations)
      .set({ lastSyncAt: new Date() })
      .where(eq(locations.id, input.locationId));

    // Step 7: Revalidate paths
    revalidatePath("/dashboard/locations");
    revalidatePath(`/dashboard/locations/${input.locationId}`);

    return {
      success: true,
      locationId: input.locationId,
      message: "Changes synced to Google successfully!",
      syncedFields: updateMaskFields,
    };
  }
);

/**
 * @deprecated Use syncLocationToGoogle instead
 */
export async function syncToGoogleAction(
  locationId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const result = await syncLocationToGoogle({ locationId });
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to sync to Google",
    };
  }
}
