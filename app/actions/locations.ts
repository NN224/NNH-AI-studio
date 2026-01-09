// app/actions/locations.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq, sql, and, inArray } from "drizzle-orm";
import { z } from "zod";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { inngest } from "@/lib/inngest/client";
import { getOAuth2Client } from "@/lib/google/auth";

/**
 * Refresh Google access token using refresh token
 */
async function refreshAccessToken(
  dbClient: typeof import("@/lib/db").db,
  accountId: string,
  refreshToken: string,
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
        console.warn("✅ [Get Locations] No Google account", {
          userId: user.id,
          duration: `${Date.now() - startTime}ms`,
          requestId,
        });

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

      console.warn("✅ [Get Locations] Success", {
        userId: user.id,
        locationCount: typedLocations.length,
        duration: `${Date.now() - startTime}ms`,
        requestId,
      });

      return {
        locations: typedLocations,
        hasGoogleAccount: true,
        needsSync:
          typedLocations.length === 0 && account.status === "connected",
      };
    } catch (error) {
      console.error("❌ [Get Locations] Failed", {
        userId: user.id,
        error: error instanceof Error ? error.message : String(error),
        duration: `${Date.now() - startTime}ms`,
        requestId,
      });
      throw new Error("Failed to fetch locations");
    }
  },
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
          createdAt: googleAccounts.createdAt,
          updatedAt: googleAccounts.updatedAt,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id));

      if (googleUserAccounts.length === 0) {
        console.warn("✅ [Get Or Sync Locations] No Google account", {
          userId: user.id,
          duration: `${Date.now() - startTime}ms`,
          requestId,
        });

        return {
          locations: [],
          hasGoogleAccount: false,
        };
      }
      // Prefer connected accounts; but include all for fetching
      const connectedAccounts = googleUserAccounts.filter(
        (a) => a.status === "connected",
      );
      const activeAccounts =
        connectedAccounts.length > 0 ? connectedAccounts : googleUserAccounts;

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
        // Fields for profile score calculation
        additionalCategories: unknown;
        latitude: string | null;
        longitude: string | null;
        serviceArea: unknown;
        socialProfiles: unknown;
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
            // Fields for profile score calculation
            additionalCategories: locations.additionalCategories,
            latitude: locations.latitude,
            longitude: locations.longitude,
            serviceArea: locations.serviceArea,
            socialProfiles: locations.socialProfiles,
          })
          .from(locations)
          .where(eq(locations.accountId, acc.id))
          .orderBy(locations.locationName);
        userLocations = userLocations.concat(rows);
      }

      // AUTO-SYNC: If no locations found, trigger background sync via Inngest
      // Smart Sync Detection: Avoid infinite loop by checking if sync was actually attempted
      if (userLocations.length === 0 && connectedAccounts.length > 0) {
        const SYNC_COOLDOWN_MS = 2 * 60 * 1000; // 2 minutes
        const ACCOUNT_AGE_THRESHOLD_MS = 30 * 1000; // 30 seconds - if createdAt and updatedAt are within this, account is brand new
        const now = Date.now();

        // Determine if this is a brand new account (just connected via OAuth)
        // Brand new = updatedAt is very close to createdAt (within 30 seconds)
        // This means no sync has been attempted yet, just OAuth callback updated the record
        const isNewAccount = connectedAccounts.some((acc) => {
          if (!acc.createdAt || !acc.updatedAt) return true; // Assume new if missing timestamps
          const timeBetweenCreateAndUpdate = Math.abs(
            acc.updatedAt.getTime() - acc.createdAt.getTime(),
          );
          return timeBetweenCreateAndUpdate < ACCOUNT_AGE_THRESHOLD_MS;
        });

        // Check if sync was attempted recently (updatedAt significantly different from createdAt AND within cooldown)
        const syncAttemptedRecently = connectedAccounts.some((acc) => {
          if (!acc.createdAt || !acc.updatedAt) return false;
          const timeBetweenCreateAndUpdate = Math.abs(
            acc.updatedAt.getTime() - acc.createdAt.getTime(),
          );
          const timeSinceUpdate = now - acc.updatedAt.getTime();

          // Sync was attempted if: account is not brand new AND was updated recently
          const accountIsNotNew =
            timeBetweenCreateAndUpdate >= ACCOUNT_AGE_THRESHOLD_MS;
          const updatedRecently = timeSinceUpdate < SYNC_COOLDOWN_MS;

          return accountIsNotNew && updatedRecently;
        });

        // If sync was attempted recently and still no locations, this is truly empty
        if (!isNewAccount && syncAttemptedRecently) {
          console.warn(
            `[Locations] Sync was attempted recently but no locations found. Returning empty state (no re-sync).`,
          );

          return {
            locations: [],
            hasGoogleAccount: true,
            isSyncing: false,
          };
        }

        // New account or no recent sync attempt - trigger background sync via Inngest
        console.warn(
          `[Locations] ${isNewAccount ? "New account" : "No recent sync"} detected. Triggering Inngest sync for ${connectedAccounts.length} accounts.`,
        );

        // Trigger sync for all connected accounts in background
        await Promise.all(
          connectedAccounts.map((acc) =>
            inngest.send({
              name: "app/sync.account_locations",
              data: { accountId: acc.id },
            }),
          ),
        );

        console.warn("✅ [Get Or Sync Locations] Triggering sync", {
          userId: user.id,
          accountCount: connectedAccounts.length,
          duration: `${Date.now() - startTime}ms`,
          requestId,
        });

        // Return immediately with isSyncing flag
        return {
          locations: [],
          hasGoogleAccount: true,
          isSyncing: true,
        };
      }

      // Get pending review counts for all locations
      const locationIds = userLocations.map((l) => l.id);
      const pendingCounts =
        locationIds.length > 0
          ? await db
              .select({
                locationId: reviews.locationId,
                count: sql<number>`count(*)`,
              })
              .from(reviews)
              .where(
                and(
                  inArray(reviews.locationId, locationIds),
                  eq(reviews.isReplied, false),
                ),
              )
              .groupBy(reviews.locationId)
          : [];

      // Create a map for quick lookup
      const pendingMap = new Map(
        pendingCounts.map((p) => [p.locationId, Number(p.count)]),
      );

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
        additionalCategories: loc.additionalCategories as Array<{
          displayName: string;
          categoryId: string;
        }> | null,
        serviceArea: loc.serviceArea as {
          businessType?: string;
          places?: {
            placeInfos?: Array<{ placeName: string }>;
          };
        } | null,
        socialProfiles: loc.socialProfiles as {
          facebook?: string | null;
          instagram?: string | null;
          linkedin?: string | null;
          twitter?: string | null;
          youtube?: string | null;
          tiktok?: string | null;
          pinterest?: string | null;
        } | null,
        pendingReviewsCount: pendingMap.get(loc.id) ?? 0,
      }));

      // Determine hasGoogleAccount based on any connected accounts
      const hasConnected = googleUserAccounts.some(
        (a) => a.status === "connected",
      );

      console.warn("✅ [Get Or Sync Locations] Success", {
        userId: user.id,
        locationCount: typedLocations.length,
        duration: `${Date.now() - startTime}ms`,
        requestId,
      });

      return {
        locations: typedLocations,
        hasGoogleAccount: hasConnected,
        isSyncing: false,
      };
    } catch (error) {
      console.error("❌ [Get Or Sync Locations] Failed", {
        userId: user.id,
        error: error instanceof Error ? error.message : String(error),
        duration: `${Date.now() - startTime}ms`,
        requestId,
      });
      throw new Error("Failed to fetch locations");
    }
  },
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
    websiteUrl: z
      .string()
      .url("Invalid website URL")
      .nullable()
      .optional()
      .or(z.literal("")),
    regularHours: z
      .object({
        periods: z
          .array(
            z.object({
              openDay: z.string().nullable().optional(),
              openTime: z
                .object({
                  hours: z.number().min(0).max(23).optional(),
                  minutes: z.number().min(0).max(59).optional(),
                })
                .nullable()
                .optional(),
              closeDay: z.string().nullable().optional(),
              closeTime: z
                .object({
                  hours: z.number().min(0).max(24).optional(),
                  minutes: z.number().min(0).max(59).optional(),
                })
                .nullable()
                .optional(),
            }),
          )
          .nullable()
          .optional(),
      })
      .nullable()
      .optional(),
    specialHours: z
      .array(
        z.object({
          startDate: z.object({
            year: z.number(),
            month: z.number().min(1).max(12),
            day: z.number().min(1).max(31),
          }),
          endDate: z
            .object({
              year: z.number(),
              month: z.number().min(1).max(12),
              day: z.number().min(1).max(31),
            })
            .optional(),
          isClosed: z.boolean().optional(),
          openTime: z
            .object({
              hours: z.number().min(0).max(23).optional(),
              minutes: z.number().min(0).max(59).optional(),
            })
            .optional(),
          closeTime: z
            .object({
              hours: z.number().min(0).max(24).optional(),
              minutes: z.number().min(0).max(59).optional(),
            })
            .optional(),
        }),
      )
      .nullable()
      .optional(),
    description: z
      .string()
      .max(750, "Description must be less than 750 characters")
      .nullable()
      .optional(),
    socialProfiles: z
      .object({
        facebook: z.string().url().nullable().optional(),
        instagram: z.string().url().nullable().optional(),
        linkedin: z.string().url().nullable().optional(),
        twitter: z.string().url().nullable().optional(),
        youtube: z.string().url().nullable().optional(),
        tiktok: z.string().url().nullable().optional(),
        pinterest: z.string().url().nullable().optional(),
      })
      .nullable()
      .optional(),
    // Sensitive fields (may trigger re-verification)
    title: z.string().min(1, "Business name is required").nullable().optional(),
    primaryCategory: z
      .object({
        displayName: z.string(),
        categoryId: z.string(),
      })
      .nullable()
      .optional(),
    additionalCategories: z
      .array(
        z.object({
          displayName: z.string(),
          categoryId: z.string(),
        }),
      )
      .nullable()
      .optional(),
    storefrontAddress: z
      .object({
        regionCode: z.string().optional(),
        languageCode: z.string().optional(),
        postalCode: z.string().optional(),
        administrativeArea: z.string().optional(),
        locality: z.string().optional(),
        addressLines: z.array(z.string()).optional(),
      })
      .nullable()
      .optional(),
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

    console.warn("✏️ [Update Location] Starting", {
      requestId,
      userId: user.id,
      locationId: input.locationId,
    });

    try {
      // Step 1: Verify ownership using helper
      if (!(await helpers.verifyLocationOwnership(input.locationId))) {
        throw new Error(
          "Location not found or you don't have permission to update it.",
        );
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
        updateData.primaryCategory =
          input.data.primaryCategory?.displayName || null;
        updateData.primaryCategoryId =
          input.data.primaryCategory?.categoryId || null;
      }
      if (input.data.additionalCategories !== undefined) {
        updateData.additionalCategories =
          input.data.additionalCategories || null;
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

      console.warn("✅ [Update Location] Success", {
        userId: user.id,
        locationId: input.locationId,
        duration: `${Date.now() - startTime}ms`,
        requestId,
      });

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
        duration: `${Date.now() - startTime}ms`,
        requestId,
      });
      throw error;
    }
  },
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

    console.warn("✏️ [Sync Location to Google] Starting", {
      requestId,
      userId: user.id,
      locationId: input.locationId,
    });

    try {
      // Step 1: Verify ownership using helper
      if (!(await helpers.verifyLocationOwnership(input.locationId))) {
        throw new Error(
          "Location not found or you don't have permission to sync it.",
        );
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
        const newToken = await refreshAccessToken(
          db,
          account.id,
          account.refreshToken,
        );
        if (newToken) {
          accessToken = newToken;
        }
      }

      if (!accessToken) {
        throw new Error(
          "Invalid access token. Please reconnect your Google account.",
        );
      }

      // Step 5: Build the update payload for Google API
      // IMPORTANT: Only include fields that have valid values
      // Google API is strict about field formats
      const updatePayload: Record<string, unknown> = {};
      const updateMaskFields: string[] = [];

      // === SAFE FIELDS (no re-verification needed) ===

      // Phone numbers - only if we have a valid phone
      if (loc.phone && loc.phone.trim()) {
        updatePayload.phoneNumbers = {
          primaryPhone: loc.phone.trim(),
        };
        updateMaskFields.push("phoneNumbers");
      }

      // Website - only if we have a valid URL
      if (loc.websiteUrl && loc.websiteUrl.trim()) {
        updatePayload.websiteUri = loc.websiteUrl.trim();
        updateMaskFields.push("websiteUri");
      }

      // Regular hours - only if we have valid periods
      const regularHours = loc.regularHours as {
        periods?: Array<{
          openDay?: string | null;
          closeDay?: string | null;
          openTime?: { hours?: number; minutes?: number } | null;
          closeTime?: { hours?: number; minutes?: number } | null;
        }> | null;
      } | null;

      if (regularHours?.periods && regularHours.periods.length > 0) {
        // Filter out invalid periods and format correctly
        const validPeriods = regularHours.periods
          .filter((p) => p.openDay && p.closeDay)
          .map((p) => ({
            openDay: p.openDay,
            closeDay: p.closeDay,
            openTime: p.openTime
              ? {
                  hours: p.openTime.hours ?? 0,
                  minutes: p.openTime.minutes ?? 0,
                }
              : undefined,
            closeTime: p.closeTime
              ? {
                  hours: p.closeTime.hours ?? 0,
                  minutes: p.closeTime.minutes ?? 0,
                }
              : undefined,
          }));

        if (validPeriods.length > 0) {
          updatePayload.regularHours = { periods: validPeriods };
          updateMaskFields.push("regularHours");
        }
      }

      // Special hours (holidays, events, etc.) - only if valid
      const specialHours = loc.specialHours as Array<{
        startDate?: { year: number; month: number; day: number };
        endDate?: { year: number; month: number; day: number };
        isClosed?: boolean;
        openTime?: { hours?: number; minutes?: number };
        closeTime?: { hours?: number; minutes?: number };
      }> | null;

      if (specialHours && specialHours.length > 0) {
        const validSpecialHours = specialHours.filter((sh) => sh.startDate);
        if (validSpecialHours.length > 0) {
          updatePayload.specialHours = {
            specialHourPeriods: validSpecialHours,
          };
          updateMaskFields.push("specialHours");
        }
      }

      // Description (profile) - only if we have content
      if (loc.description && loc.description.trim()) {
        updatePayload.profile = {
          description: loc.description.trim(),
        };
        updateMaskFields.push("profile.description");
      }

      // NOTE: Social Media URLs are synced via Attributes API (separate endpoint)
      // See syncSocialProfilesToGoogle() function below
      // They cannot be sent in the main location update payload

      // === SENSITIVE FIELDS (may trigger re-verification on Google) ===
      // These fields might require Google verification, but we let the user try
      // If Google rejects, we show the error message

      // Business Name (title)
      if (loc.locationName && loc.locationName.trim()) {
        updatePayload.title = loc.locationName.trim();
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

      if (address && (address.addressLines?.length || address.locality)) {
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
      if (primaryCategoryId && primaryCategoryId.trim()) {
        updatePayload.categories = {
          primaryCategory: {
            name: primaryCategoryId.trim(),
          },
        };
        updateMaskFields.push("categories.primaryCategory");
      }

      // Service Area
      const serviceArea = loc.serviceArea as {
        businessType?: string | null;
        places?: {
          placeInfos?: Array<{
            placeName?: string | null;
            placeId?: string | null;
          }> | null;
        } | null;
        regionCode?: string | null;
      } | null;

      if (serviceArea && serviceArea.businessType) {
        updatePayload.serviceArea = {
          businessType: serviceArea.businessType,
          places: serviceArea.places?.placeInfos
            ? {
                placeInfos: serviceArea.places.placeInfos.map((p) => ({
                  placeName: p.placeName,
                  placeId: p.placeId,
                })),
              }
            : undefined,
          regionCode: serviceArea.regionCode,
        };
        updateMaskFields.push("serviceArea");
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
          errorData.error?.message || `Google API error: ${response.status}`,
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

      console.warn("✅ [Sync Location to Google] Success", {
        userId: user.id,
        locationId: input.locationId,
        syncedFields: updateMaskFields,
        duration: `${Date.now() - startTime}ms`,
        requestId,
      });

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
        duration: `${Date.now() - startTime}ms`,
        requestId,
      });
      throw error;
    }
  },
);

// ============================================================================
// Admin Actions (Owner Only)
// ============================================================================

import { isOwnerEmail } from "@/lib/config/owner";

/**
 * Get ALL locations across ALL accounts (Owner/Admin only)
 * Used for admin dashboards like Embedding Management
 */
const getAllLocationsForAdminSchema = z.object({});

export const getAllLocationsForAdminAction = createSafeAction(
  getAllLocationsForAdminSchema,
  async (_input, ctx) => {
    const { db, user } = ctx;

    // Owner-only check
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    // Get all locations with their account info
    const allLocations = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
        accountId: locations.accountId,
        googleEmail: googleAccounts.googleEmail,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .orderBy(googleAccounts.googleEmail, locations.locationName);

    return {
      locations: allLocations.map((loc) => ({
        id: loc.id,
        name: loc.locationName || "Unknown Location",
        accountEmail: loc.googleEmail,
      })),
    };
  },
);

// ============================================================================
// GET SINGLE LOCATION (For Profile Data)
// ============================================================================

/**
 * Get a single location by ID (Safe Action)
 * Used by profile pages and hooks to fetch location details
 */
const getLocationSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

export const getLocationAction = createSafeAction(
  getLocationSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;

    // Verify ownership
    if (!(await helpers.verifyLocationOwnership(input.locationId))) {
      throw new Error(
        "Location not found or you don't have permission to access it.",
      );
    }

    // Fetch the location with all fields needed for profile
    const [location] = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
        primaryCategory: locations.primaryCategory,
        primaryCategoryId: locations.primaryCategoryId,
        additionalCategories: locations.additionalCategories,
        serviceArea: locations.serviceArea,
        address: locations.address,
        phone: locations.phone,
        websiteUrl: locations.websiteUrl,
        regularHours: locations.regularHours,
        specialHours: locations.specialHours,
        description: locations.description,
        socialProfiles: locations.socialProfiles,
        metadata: locations.metadata,
        averageRating: locations.averageRating,
        totalReviewCount: locations.totalReviewCount,
        settings: locations.settings,
        lastSyncAt: locations.lastSyncAt,
        latitude: locations.latitude,
        longitude: locations.longitude,
        autonomousEnabled: locations.autonomousEnabled,
        autonomousSettings: locations.autonomousSettings,
      })
      .from(locations)
      .where(eq(locations.id, input.locationId))
      .limit(1);

    if (!location) {
      throw new Error("Location not found");
    }

    return { location };
  },
);

// ==================== SYNC LOCATION ACTION ====================

const syncLocationSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

/**
 * Mark a location as synced (updates lastSyncAt timestamp)
 */
export const syncLocationAction = createSafeAction(
  syncLocationSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;

    // Verify ownership
    const isOwner = await helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) {
      throw new Error("Location not found or access denied");
    }

    // Update lastSyncAt
    await db
      .update(locations)
      .set({ lastSyncAt: new Date() })
      .where(eq(locations.id, input.locationId));

    return {
      success: true,
      message: "Sync completed",
      locationId: input.locationId,
      syncedAt: new Date().toISOString(),
    };
  },
);

// ==================== SAVE AUTONOMOUS SETTINGS ACTION ====================

const saveAutonomousSettingsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  enabled: z.boolean(),
  settings: z
    .object({
      autoReplyPositive: z.boolean().optional(),
      autoReplyNegative: z.boolean().optional(),
      monitorRatings: z.boolean().optional(),
      createTickets: z.boolean().optional(),
      notifyOnAnomaly: z.boolean().optional(),
      maxActionsPerDay: z.number().int().min(0).optional(),
      requireApprovalFor: z.array(z.string()).optional(),
    })
    .optional(),
});

/**
 * Save autonomous AI agent settings for a location
 */
export const saveAutonomousSettingsAction = createSafeAction(
  saveAutonomousSettingsSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;

    // Verify ownership
    const isOwner = await helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) {
      throw new Error("Location not found or access denied");
    }

    // Build settings object with defaults
    const settings = {
      autoReplyPositive: input.settings?.autoReplyPositive ?? false,
      autoReplyNegative: input.settings?.autoReplyNegative ?? false,
      monitorRatings: input.settings?.monitorRatings ?? true,
      createTickets: input.settings?.createTickets ?? true,
      notifyOnAnomaly: input.settings?.notifyOnAnomaly ?? true,
      maxActionsPerDay: input.settings?.maxActionsPerDay ?? 10,
      requireApprovalFor: input.settings?.requireApprovalFor ?? [],
    };

    // Update autonomous settings
    await db
      .update(locations)
      .set({
        autonomousEnabled: input.enabled,
        autonomousSettings: settings,
      })
      .where(eq(locations.id, input.locationId));

    return { success: true };
  },
);
