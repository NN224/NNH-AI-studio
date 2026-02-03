"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { googleAccounts, locations } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { getValidAccessToken } from "@/lib/google/api-client";
import { logError } from '@/lib/logger/newrelic';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// NOTE: getLocationsAction and getOrSyncLocationsAction have been removed
// Data fetching is now handled by app/data/locations.ts (DAL)
// Use triggerInitialSync from app/actions/sync-enhanced.ts for initial sync
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// HELPER FUNCTIONS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Sanitize payload for logging - remove sensitive data
 * Moved to module scope for reusability
 */
function sanitizePayload(
  payload: Record<string, unknown>,
): Record<string, unknown> {
  const sanitized = { ...payload };

  // Redact phone numbers (keep structure, mask value)
  if (sanitized.phoneNumbers) {
    const phoneData = sanitized.phoneNumbers as {
      primaryPhone?: string;
    };
    if (phoneData.primaryPhone) {
      const phone = phoneData.primaryPhone;
      const masked = phone.length > 4 ? `***${phone.slice(-4)}` : "***";
      sanitized.phoneNumbers = {
        primaryPhone: masked,
      };
    }
  }

  // Redact address details (keep structure, mask values)
  if (sanitized.storefrontAddress) {
    const address = sanitized.storefrontAddress as Record<string, unknown>;
    sanitized.storefrontAddress = {
      ...address,
      addressLines: address.addressLines
        ? (address.addressLines as string[]).map(() => "[REDACTED]")
        : undefined,
      locality: address.locality ? "[REDACTED]" : undefined,
      postalCode: address.postalCode ? "[REDACTED]" : undefined,
      administrativeArea: address.administrativeArea
        ? "[REDACTED]"
        : undefined,
      // Keep regionCode and languageCode as they're not sensitive
    };
  }

  // Truncate description if too long (keep first 50 chars)
  if (sanitized.profile) {
    const profile = sanitized.profile as { description?: string };
    if (profile.description && profile.description.length > 50) {
      sanitized.profile = {
        description: `${profile.description.slice(0, 50)}... [TRUNCATED]`,
      };
    }
  }

  return sanitized;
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

      // Step 4: Revalidate paths (including profile page for immediate UI refresh)
      revalidatePath("/dashboard/locations");
      revalidatePath(`/dashboard/locations/${input.locationId}`);
      revalidatePath(`/dashboard/locations/${input.locationId}/profile`);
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
      logError("❌ [Update Location] Failed", {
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
      // FIX: Use shared getValidAccessToken which checks expiration
      const accessToken = await getValidAccessToken({
        id: account.id,
        accessToken: account.accessToken,
        refreshToken: account.refreshToken,
        tokenExpiresAt: account.tokenExpiresAt,
      });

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

      // Phone numbers - use libphonenumber-js for reliable parsing
      if (loc.phone && loc.phone.trim()) {
        const rawPhone = loc.phone.trim();
        
        try {
          // Import parsePhoneNumberFromString dynamically
          const { parsePhoneNumberFromString } = await import("libphonenumber-js");
          
          // Try parsing - you can provide a default country code if known
          // For international numbers, null works fine
          const phoneNumber = parsePhoneNumberFromString(rawPhone);
          
          if (phoneNumber && phoneNumber.isValid()) {
            const normalizedPhone = phoneNumber.format("E.164");
            updatePayload.phoneNumbers = {
              primaryPhone: normalizedPhone,
            };
            updateMaskFields.push("phoneNumbers");
          } else {
            console.warn(
              "⚠️ [Sync] Invalid phone number format, skipping.",
              { rawPhone },
            );
          }
        } catch (error) {
          console.warn(
            "⚠️ [Sync] Failed to parse phone number, skipping.",
            { rawPhone, error: error instanceof Error ? error.message : "Unknown" },
          );
        }
      }

      // Website - only if we have a valid URL with proper protocol
      if (loc.websiteUrl && loc.websiteUrl.trim()) {
        let website = loc.websiteUrl.trim();
        // Ensure URL has protocol
        if (!website.startsWith("http://") && !website.startsWith("https://")) {
          website = "https://" + website;
        }
        // Basic URL validation
        try {
          new URL(website);
          updatePayload.websiteUri = website;
          updateMaskFields.push("websiteUri");
        } catch {
          // Invalid URL, skip this field
          console.warn("⚠️ [Sync] Invalid website URL, skipping:", website);
        }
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

      // Address (storefrontAddress) - Google API is strict about empty fields
      const address = loc.address as {
        addressLines?: string[] | null;
        locality?: string | null;
        administrativeArea?: string | null;
        postalCode?: string | null;
        regionCode?: string | null;
        languageCode?: string | null;
      } | null;

      if (address && (address.addressLines?.length || address.locality)) {
        // Build address object, excluding empty/null fields
        const storefrontAddress: Record<string, unknown> = {
          regionCode: address.regionCode || "AE",
          languageCode: address.languageCode || "en",
        };

        // Only include non-empty optional fields
        if (address.postalCode?.trim()) {
          storefrontAddress.postalCode = address.postalCode.trim();
        }
        if (address.administrativeArea?.trim()) {
          storefrontAddress.administrativeArea =
            address.administrativeArea.trim();
        }
        if (address.locality?.trim()) {
          storefrontAddress.locality = address.locality.trim();
        }
        if (address.addressLines && address.addressLines.length > 0) {
          // Filter out empty address lines
          const validLines = address.addressLines.filter(
            (line) => line && line.trim(),
          );
          if (validLines.length > 0) {
            storefrontAddress.addressLines = validLines.map((l) => l.trim());
          }
        }

        updatePayload.storefrontAddress = storefrontAddress;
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

      // Sanitize payload for logging (redact sensitive fields)
      // Use module-level sanitizePayload function

      // DEBUG: Log the payload being sent to Google
      const isDevelopment = process.env.NODE_ENV !== "production";
      console.warn("📤 [Sync to Google] Request details:", {
        apiUrl,
        updateMaskFields,
        ...(isDevelopment
          ? {
              payload: JSON.stringify(updatePayload, null, 2),
            }
          : {
              payload: JSON.stringify(sanitizePayload(updatePayload), null, 2),
              note: "Payload sanitized for production (sensitive fields redacted)",
            }),
      });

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
        
        // Sanitize error data before logging - remove sensitive fields
        const safeErrorData = {
          status: response.status,
          statusText: response.statusText,
          errorCode: errorData.error?.code,
          errorMessage: errorData.error?.message,
          // Only log first field violation if present (without full details)
          fieldViolation: errorData.error?.details?.[0]?.fieldViolations?.[0]?.description,
        };
        
        logError("Google API error:", JSON.stringify(safeErrorData, null, 2));
        
        // Extract detailed error info if available
        const errorDetails = errorData.error?.details?.[0];
        const errorMessage =
          errorDetails?.fieldViolations?.[0]?.description ||
          errorData.error?.message ||
          `Google API error: ${response.status}`;
        throw new Error(errorMessage);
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
      logError("❌ [Sync Location to Google] Failed", {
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
        // Supabase cached URLs (preferred over Google CDN)
        logoUrl: locations.logoUrl,
        coverUrl: locations.coverUrl,
        supabaseLogoUrl: locations.supabaseLogoUrl,
        supabaseCoverUrl: locations.supabaseCoverUrl,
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

// ==================== SAVE AUTONOMOUS SETTINGS ACTION ====================
// NOTE: syncLocationAction has been moved to sync-enhanced.ts to avoid duplication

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

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DELETE LOCATION
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Delete Location Schema
 */
const deleteLocationSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

/**
 * Delete a location
 * Verifies ownership before deletion
 */
export const deleteLocationAction = createSafeAction(
  deleteLocationSchema,
  async (input, ctx) => {
    const { db, helpers, requestId, user } = ctx;
    const startTime = Date.now();

    console.warn("🗑️ [Delete Location] Starting", {
      requestId,
      userId: user.id,
      locationId: input.locationId,
    });

    try {
      // Verify ownership
      const isOwner = await helpers.verifyLocationOwnership(input.locationId);
      if (!isOwner) {
        throw new Error(
          "Location not found or you don't have permission to delete it",
        );
      }

      // Delete the location (cascade will handle related records)
      await db.delete(locations).where(eq(locations.id, input.locationId));

      // Revalidate locations page
      revalidatePath("/dashboard/locations");

      console.warn("✅ [Delete Location] Success", {
        requestId,
        userId: user.id,
        locationId: input.locationId,
        duration: `${Date.now() - startTime}ms`,
      });

      return { success: true, message: "Location deleted successfully" };
    } catch (error) {
      logError("❌ [Delete Location] Failed", {
        requestId,
        userId: user.id,
        locationId: input.locationId,
        error: error instanceof Error ? error.message : String(error),
        duration: `${Date.now() - startTime}ms`,
      });
      throw error;
    }
  },
);
