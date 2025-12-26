// app/actions/locations.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq, sql, and } from "drizzle-orm";
import { google } from "googleapis";
import { z } from "zod";
import { db } from "@/lib/db";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { getOAuth2Client } from "@/lib/google/auth";
import { createSafeAction } from "@/lib/safe-action";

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

// Import media helpers from centralized API client
import {
  fetchLocationMedia as fetchMediaFromAPI,
  buildResourceName,
  parseResourceName,
} from "@/lib/google/api-client";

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
 * UPDATED: Now uses centralized API client helper with proper resource name construction
 *
 * @param accountName - Google account resource name (e.g., "accounts/123456789")
 * @param locationName - Google location resource name (e.g., "accounts/123/locations/456")
 * @param accessToken - Valid Google OAuth access token
 */
async function fetchLocationMedia(
  accountName: string,
  locationName: string,
  accessToken: string
): Promise<{ logoUrl: string | null; coverUrl: string | null }> {
  // ✅ CRITICAL FIX: Ensure we have the full resource name
  // The locationName should be in format: "accounts/{accountId}/locations/{locationId}"
  let fullResourceName = locationName;

  // If locationName doesn't include accounts prefix, build it
  if (!locationName.startsWith("accounts/")) {
    console.warn(`⚠️ [Sync] Location resource name missing accounts prefix: ${locationName}`);

    // Parse what we have
    const parsed = parseResourceName(locationName);

    if (parsed.locationId && accountName) {
      // Build the full resource name
      fullResourceName = buildResourceName(accountName, parsed.locationId);
      console.log(`📸 [Sync] Reconstructed resource name: ${fullResourceName}`);
    } else {
      console.error(`❌ [Sync] Cannot construct full resource name`);
      console.error(`   accountName: ${accountName}`);
      console.error(`   locationName: ${locationName}`);
      return { logoUrl: null, coverUrl: null };
    }
  }

  // Use the centralized API client helper
  const result = await fetchMediaFromAPI(fullResourceName, accessToken);

  return {
    logoUrl: result.logoUrl,
    coverUrl: result.coverUrl,
  };
}

/**
 * Sync locations from Google Business Profile (Safe Action)
 */
const syncLocationsSchema = z.object({});

// Internal function - not exported anymore (use global sync button instead)
const syncLocationsAction = createSafeAction(
  "syncLocations",
  syncLocationsSchema,
  async (input, ctx) => {
    const startTime = Date.now();

    console.log("\n🔄 [Sync Locations] Starting", {
      timestamp: new Date().toISOString(),
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      requestId: ctx.requestId,
    });

    try {
      // 1. Get Google account for this user
      const googleAccount = await ctx.db
      .select({
        id: googleAccounts.id,
        accessToken: googleAccounts.accessToken,
        refreshToken: googleAccounts.refreshToken,
        tokenExpiresAt: googleAccounts.tokenExpiresAt,
        status: googleAccounts.status,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, ctx.user.id))
      .limit(1);

      if (googleAccount.length === 0) {
        throw new Error("No Google account connected. Please connect your Google Business Profile first.");
      }

      const account = googleAccount[0];

      // Check if account is disconnected
      if (account.status === "disconnected" || account.status === "expired") {
        throw new Error("Your Google account connection has expired. Please reconnect.");
      }

    // 3. Get valid access token
    const accessToken = await getValidAccessToken(account);

      if (!accessToken) {
        // Mark account as expired
        await ctx.db
          .update(googleAccounts)
          .set({ status: "expired", updatedAt: new Date() })
          .where(eq(googleAccounts.id, account.id));

        throw new Error("Google token expired. Please reconnect your Google account.");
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
        const duration = Date.now() - startTime;
        console.log("✅ [Sync Locations] Success (No accounts)", {
          userId: ctx.user.id,
          syncedCount: 0,
          duration: `${duration}ms`,
          requestId: ctx.requestId,
        });

        return {
          success: true,
          syncedCount: 0,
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

          // Debug log for categories (structured)
          if (fetchedLocations.length > 0) {
            console.log("📋 [Sync Locations] Categories from Google", {
              userId: ctx.user.id,
              accountName: gmbAccount.name,
              locationCount: fetchedLocations.length,
              categories: fetchedLocations[0].categories,
              requestId: ctx.requestId,
            });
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
          const existing = await ctx.db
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
            await ctx.db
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
            await ctx.db.insert(locations).values({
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
        console.error("❌ [Sync Locations] Account error", {
          userId: ctx.user.id,
          accountName: gmbAccount.name,
          error: locationError instanceof Error ? locationError.message : String(locationError),
          requestId: ctx.requestId,
        });
        // Continue with other accounts
      }
    }

    // 8. Revalidate the locations page
    revalidatePath("/dashboard/locations");

    const duration = Date.now() - startTime;
    console.log("✅ [Sync Locations] Success", {
      userId: ctx.user.id,
      syncedCount,
      duration: `${duration}ms`,
      requestId: ctx.requestId,
    });

    return {
      success: true,
      syncedCount,
    };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error("❌ [Sync Locations] Failed", {
        userId: ctx.user.id,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });
      throw error;
    }
  }
);

/**
 * Get all locations for the current user (Safe Action)
 * If no locations exist, automatically sync from Google
 * 
 * Note: Returns empty locations array if no Google account is connected (not an error state)
 */
const getLocationsSchema = z.object({});

export const getLocationsAction = createSafeAction(
  getLocationsSchema,
  async (input, ctx) => {
    const startTime = Date.now();

    console.log("\n📋 [Get Locations] Starting", {
      timestamp: new Date().toISOString(),
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      requestId: ctx.requestId,
    });

    try {
      // Get user's Google account
      const googleAccount = await ctx.db
        .select({ id: googleAccounts.id, status: googleAccounts.status })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, ctx.user.id))
        .limit(1);

      // If no Google account, return empty array (not an error - user just needs to connect)
      if (googleAccount.length === 0) {
        const duration = Date.now() - startTime;
        console.log("✅ [Get Locations] Success (No Google account)", {
          userId: ctx.user.id,
          locationCount: 0,
          duration: `${duration}ms`,
          requestId: ctx.requestId,
        });

        return { 
          locations: [], 
          hasGoogleAccount: false,
          needsSync: false,
        };
      }

      const account = googleAccount[0];

      // Fetch locations for this account
      const userLocations = await ctx.db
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

      const duration = Date.now() - startTime;
      console.log("✅ [Get Locations] Success", {
        userId: ctx.user.id,
        locationCount: typedLocations.length,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });

      return { 
        locations: typedLocations, 
        hasGoogleAccount: true,
        needsSync: typedLocations.length === 0 && account.status === "connected",
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error("❌ [Get Locations] Failed", {
        userId: ctx.user.id,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });
      throw new Error("Failed to fetch locations");
    }
  }
);

/**
 * Get locations with automatic sync if empty (Safe Action)
 * This is the main function to use on page load
 */
const getOrSyncLocationsSchema = z.object({});

export const getOrSyncLocationsAction = createSafeAction(
  getOrSyncLocationsSchema,
  async (input, ctx) => {
    const startTime = Date.now();

    console.log("\n📥 [Get Or Sync Locations] Starting", {
      timestamp: new Date().toISOString(),
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      requestId: ctx.requestId,
    });

    try {
      // Get user's Google account
      const googleAccount = await ctx.db
        .select({ 
          id: googleAccounts.id, 
          status: googleAccounts.status,
          accessToken: googleAccounts.accessToken,
          refreshToken: googleAccounts.refreshToken,
          tokenExpiresAt: googleAccounts.tokenExpiresAt,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, ctx.user.id))
        .limit(1);

      if (googleAccount.length === 0) {
        const duration = Date.now() - startTime;
        console.log("✅ [Get Or Sync Locations] Success (No Google account)", {
          userId: ctx.user.id,
          locationCount: 0,
          duration: `${duration}ms`,
          requestId: ctx.requestId,
        });

        return { 
          locations: [], 
          hasGoogleAccount: false,
        };
      }

      const account = googleAccount[0];

      // Check if account is disconnected or expired
      if (account.status === "disconnected" || account.status === "expired") {
        const duration = Date.now() - startTime;
        console.log("⚠️ [Get Or Sync Locations] Token expired", {
          userId: ctx.user.id,
          accountStatus: account.status,
          duration: `${duration}ms`,
          requestId: ctx.requestId,
        });

        return { 
          locations: [], 
          hasGoogleAccount: true,
          error: "Google account connection expired. Please reconnect.",
          errorCode: "TOKEN_EXPIRED" as const,
        };
      }

      // Fetch existing locations
      let userLocations = await ctx.db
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
      console.log("📥 [Get Locations] No locations found, initiating auto-sync...", {
        userId: ctx.user.id,
        requestId: ctx.requestId,
      });
      
      const syncResult = await syncLocationsAction({});
      
      if (syncResult.success && syncResult.data?.syncedCount && syncResult.data.syncedCount > 0) {
        // Re-fetch locations after sync
        userLocations = await ctx.db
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
        ? await ctx.db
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

      const duration = Date.now() - startTime;
      console.log("✅ [Get Or Sync Locations] Success", {
        userId: ctx.user.id,
        locationCount: typedLocations.length,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });

      return { 
        locations: typedLocations, 
        hasGoogleAccount: true,
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error("❌ [Get Or Sync Locations] Failed", {
        userId: ctx.user.id,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });
      throw new Error("Failed to fetch locations");
    }
  }
);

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
 * Uses Enhanced Safe Action Context pattern
 */
export const updateLocation = createSafeAction(
  updateLocationSchema,
  async (input, ctx) => {
    const startTime = Date.now();

    console.log("\n✏️ [Update Location] Starting", {
      timestamp: new Date().toISOString(),
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      locationId: input.locationId,
      requestId: ctx.requestId,
    });

    try {
      // Step 1: Verify ownership using helper
      if (!(await ctx.helpers.verifyLocationOwnership(input.locationId))) {
        throw new Error("Location not found or you don't have permission to update it.");
      }

      // Step 2: Build update data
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

      // Step 3: Update the location in DB using ctx.db
      await ctx.db
        .update(locations)
        .set(updateData)
        .where(eq(locations.id, input.locationId));

      // Step 4: Revalidate paths
      revalidatePath("/dashboard/locations");
      revalidatePath(`/dashboard/locations/${input.locationId}`);
      revalidatePath("/dashboard");

      const duration = Date.now() - startTime;
      console.log("✅ [Update Location] Success", {
        userId: ctx.user.id,
        locationId: input.locationId,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });

      return {
        success: true,
        locationId: input.locationId,
        message: "Location updated successfully!",
      };
    } catch (error) {
      console.error("❌ [Update Location] Failed", {
        userId: ctx.user.id,
        locationId: input.locationId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        requestId: ctx.requestId,
      });
      throw error;
    }
  }
);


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
 * Uses Enhanced Safe Action Context pattern
 */
export const syncLocationToGoogle = createSafeAction(
  syncToGoogleSchema,
  async (input, ctx) => {
    const startTime = Date.now();

    console.log("\n🔄 [Sync Location to Google] Starting", {
      timestamp: new Date().toISOString(),
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      locationId: input.locationId,
      requestId: ctx.requestId,
    });

    try {
      // Step 1: Verify ownership using helper
      if (!(await ctx.helpers.verifyLocationOwnership(input.locationId))) {
        throw new Error("Location not found or you don't have permission to sync it.");
      }

      // Step 2: Get the location data using ctx.db
      const locationData = await ctx.db
        .select()
        .from(locations)
        .where(eq(locations.id, input.locationId))
        .limit(1);

      if (locationData.length === 0) {
        throw new Error("Location not found.");
      }

      const loc = locationData[0];

      // Step 3: Get Google account with tokens for token refresh
      // Ownership already verified, so we can safely use loc.accountId
      const accountData = await ctx.db
        .select()
        .from(googleAccounts)
        .where(eq(googleAccounts.id, loc.accountId))
        .limit(1);

      if (accountData.length === 0) {
        throw new Error("Google account not found.");
      }

      const account = accountData[0];

      // Step 4: Get valid access token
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

      // Step 5: Build the update payload for Google API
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

      // Step 6: Call Google API to update the location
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

      // Step 7: Update last sync time using ctx.db
      await ctx.db
        .update(locations)
        .set({ lastSyncAt: new Date() })
        .where(eq(locations.id, input.locationId));

      // Step 8: Revalidate paths
      revalidatePath("/dashboard/locations");
      revalidatePath(`/dashboard/locations/${input.locationId}`);

      const duration = Date.now() - startTime;
      console.log("✅ [Sync Location to Google] Success", {
        userId: ctx.user.id,
        locationId: input.locationId,
        syncedFields: updateMaskFields,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });

      return {
        success: true,
        locationId: input.locationId,
        message: "Changes synced to Google successfully!",
        syncedFields: updateMaskFields,
      };
    } catch (error) {
      console.error("❌ [Sync Location to Google] Failed", {
        userId: ctx.user.id,
        locationId: input.locationId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        requestId: ctx.requestId,
      });
      throw error;
    }
  }
);

