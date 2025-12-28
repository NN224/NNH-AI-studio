// app/actions/locations.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq, sql, and } from "drizzle-orm";
import { z } from "zod";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { inngest } from "@/lib/inngest/client";
import { getOAuth2Client } from "@/lib/google/auth";
import {
  fetchLocationMedia as fetchMediaFromAPI,
  buildResourceName,
  parseResourceName,
} from "@/lib/google/api-client";

type DbClient = typeof import("@/lib/db").db;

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
  dbClient: DbClient,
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
    await dbClient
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
  dbClient: DbClient,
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
    return refreshAccessToken(dbClient, account.id, account.refreshToken);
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
 *
 * Refactored to trigger Inngest event instead of manual sync
 * This eliminates code duplication with lib/inngest/functions/sync-locations.ts
 */
const syncLocationsSchema = z.object({});

// Internal function - triggers async sync via Inngest
const syncLocationsAction = createSafeAction(
  syncLocationsSchema,
  async (_input, ctx) => {
    const { db, user, requestId } = ctx;
    const startTime = Date.now();

    try {
      // 1. Verify ownership: Get Google account for this user
      const googleAccount = await db
        .select({
          id: googleAccounts.id,
          status: googleAccounts.status,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id))
        .limit(1);

      if (googleAccount.length === 0) {
        throw new Error("No Google account connected. Please connect your Google Business Profile first.");
      }

      const account = googleAccount[0];

      // 2. Check if account is disconnected/expired
      if (account.status === "disconnected" || account.status === "expired") {
        throw new Error("Your Google account connection has expired. Please reconnect.");
      }

      // 3. Trigger Inngest event for async location sync
      await inngest.send({
        name: "app/sync.account_locations",
        data: {
          accountId: account.id,
        },
      });

      const _duration = Date.now() - startTime;

      // 4. Return success immediately (sync happens in background)
      return {
        success: true,
        message: "Location sync started in background",
      };
    } catch (error) {
      const _duration = Date.now() - startTime;
      console.error("❌ [Sync Locations] Failed to trigger sync", {
        userId: user.id,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${_duration}ms`,
        requestId,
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
    const { db, user, requestId } = ctx;
    const startTime = Date.now();

    try {
      // Get user's Google account
      const googleAccount = await db
        .select({ id: googleAccounts.id, status: googleAccounts.status })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id))
        .limit(1);

      // If no Google account, return empty array (not an error - user just needs to connect)
      if (googleAccount.length === 0) {
        const _duration = Date.now() - startTime;

        return {
          locations: [],
          hasGoogleAccount: false,
          needsSync: false,
        };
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

      const _duration = Date.now() - startTime;

      return {
        locations: typedLocations,
        hasGoogleAccount: true,
        needsSync: typedLocations.length === 0 && account.status === "connected",
      };
    } catch (error) {
      const _duration = Date.now() - startTime;
      console.error("❌ [Get Locations] Failed", {
        userId: user.id,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${_duration}ms`,
        requestId,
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
    const { db, user, requestId } = ctx;
    const startTime = Date.now();

    try {
      // Get all user's Google accounts (connected ones preferred)
      const googleUserAccounts = await db
        .select({
          id: googleAccounts.id,
          status: googleAccounts.status,
          accessToken: googleAccounts.accessToken,
          refreshToken: googleAccounts.refreshToken,
          tokenExpiresAt: googleAccounts.tokenExpiresAt,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id));

      if (googleUserAccounts.length === 0) {
        const _duration = Date.now() - startTime;

        return {
          locations: [],
          hasGoogleAccount: false,
        };
      }
      // Prefer connected accounts; but include all for fetching
      const connectedAccounts = googleUserAccounts.filter(a => a.status === "connected");
      const activeAccounts = connectedAccounts.length > 0 ? connectedAccounts : googleUserAccounts;

      // Fetch existing locations across all accounts
      let userLocations = [] as Array<{
        id: string;
        locationName: string;
        storeCode: string | null;
        address: unknown;
        averageRating: string | null;
        totalReviewCount: number | null;
        primaryCategory: string | null;
        lastSyncAt: Date | null;
        isSyncing: boolean | null;
        metadata: unknown;
        phone: string | null;
        websiteUrl: string | null;
        regularHours: unknown;
        description: string | null;
      }>;

      for (const acc of activeAccounts) {
        const rows = await db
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
            description: locations.description,
          })
          .from(locations)
          .where(eq(locations.accountId, acc.id))
          .orderBy(locations.locationName);
        userLocations = userLocations.concat(rows);
      }

    // AUTO-SYNC: If no locations found, trigger background sync (fire and forget)
    if (userLocations.length === 0 && connectedAccounts.length > 0) {
      // Fire and forget - don't await the sync
      syncLocationsAction({}).catch((error) => {
        console.error("❌ [Auto-sync] Failed to trigger location sync", {
          userId: user.id,
          error: error instanceof Error ? error.message : String(error),
          requestId,
        });
      });

      const _duration = Date.now() - startTime;

      // Return immediately with isSyncing flag
      return {
        locations: [],
        hasGoogleAccount: true,
        isSyncing: true,
      };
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

      const _duration = Date.now() - startTime;

      // Determine hasGoogleAccount based on any connected accounts
      const hasConnected = googleUserAccounts.some(a => a.status === "connected");

      return {
        locations: typedLocations,
        hasGoogleAccount: hasConnected,
        isSyncing: false,
      };
    } catch (error) {
      const _duration = Date.now() - startTime;
      console.error("❌ [Get Or Sync Locations] Failed", {
        userId: user.id,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${_duration}ms`,
        requestId,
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
          hours: z.number().min(0).max(24).optional(),
          minutes: z.number().min(0).max(59).optional(),
        }).nullable().optional(),
      })).nullable().optional(),
    }).nullable().optional(),
    specialHours: z.array(z.object({
      startDate: z.object({
        year: z.number(),
        month: z.number().min(1).max(12),
        day: z.number().min(1).max(31),
      }),
      endDate: z.object({
        year: z.number(),
        month: z.number().min(1).max(12),
        day: z.number().min(1).max(31),
      }).optional(),
      isClosed: z.boolean().optional(),
      openTime: z.object({
        hours: z.number().min(0).max(23).optional(),
        minutes: z.number().min(0).max(59).optional(),
      }).optional(),
      closeTime: z.object({
        hours: z.number().min(0).max(24).optional(),
        minutes: z.number().min(0).max(59).optional(),
      }).optional(),
    })).nullable().optional(),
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
    additionalCategories: z.array(z.object({
      displayName: z.string(),
      categoryId: z.string(),
    })).nullable().optional(),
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
    const { db, user, requestId, helpers } = ctx;
    const startTime = Date.now();

    try {
      // Step 1: Verify ownership using helper
      if (!(await helpers.verifyLocationOwnership(input.locationId))) {
        throw new Error("Location not found or you don't have permission to update it.");
      }

      // Step 2: Build update data
      const updateData: Record<string, unknown> = {
        phone: input.data.phone,
        websiteUrl: input.data.websiteUrl,
        regularHours: input.data.regularHours,
        specialHours: input.data.specialHours,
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
      if (input.data.additionalCategories !== undefined) {
        updateData.additionalCategories = input.data.additionalCategories || null;
      }
      if (input.data.storefrontAddress !== undefined) {
        updateData.address = input.data.storefrontAddress;
      }

      // Step 3: Update the location in DB using db
      await db
        .update(locations)
        .set(updateData)
        .where(eq(locations.id, input.locationId));

      // Step 4: Revalidate paths
      revalidatePath("/dashboard/locations");
      revalidatePath(`/dashboard/locations/${input.locationId}`);
      revalidatePath("/dashboard");

      const _duration = Date.now() - startTime;

      return {
        success: true,
        locationId: input.locationId,
        message: "Location updated successfully!",
      };
    } catch (error) {
      console.error("❌ [Update Location] Failed", {
        userId: user.id,
        locationId: input.locationId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        requestId,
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
    const { db, user, requestId, helpers } = ctx;
    const startTime = Date.now();

    try {
      // Step 1: Verify ownership using helper
      if (!(await helpers.verifyLocationOwnership(input.locationId))) {
        throw new Error("Location not found or you don't have permission to sync it.");
      }

      // Step 2: Get the location data using db
      const locationData = await db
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
      const accountData = await db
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
        const newToken = await refreshAccessToken(db, account.id, account.refreshToken);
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

    // Special hours (holidays, events, etc.)
    if (loc.specialHours) {
      updatePayload.specialHours = {
        specialHourPeriods: loc.specialHours,
      };
      updateMaskFields.push("specialHours");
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

      // Step 7: Update last sync time using db
      await db
        .update(locations)
        .set({ lastSyncAt: new Date() })
        .where(eq(locations.id, input.locationId));

      // Step 8: Revalidate paths
      revalidatePath("/dashboard/locations");
      revalidatePath(`/dashboard/locations/${input.locationId}`);

      const _duration = Date.now() - startTime;

      return {
        success: true,
        locationId: input.locationId,
        message: "Changes synced to Google successfully!",
        syncedFields: updateMaskFields,
      };
    } catch (error) {
      console.error("❌ [Sync Location to Google] Failed", {
        userId: user.id,
        locationId: input.locationId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        requestId,
      });
      throw error;
    }
  }
);
