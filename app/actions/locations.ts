"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { googleAccounts, locations } from "@/lib/db/schema";
import { toGoogleServiceArea } from "@/lib/profile/service-area";
import { createSafeAction } from "@/lib/safe-action";
import { getValidAccessToken } from "@/lib/google/api-client";
import { buildSocialAttributesPatch } from "@/lib/google/social-attributes";
import { logger } from "@/lib/logger";

const isDefined = <T>(value: T | null | undefined): value is T =>
  value !== null && value !== undefined;

const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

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
  const phoneNumbers = sanitized.phoneNumbers;
  if (
    phoneNumbers !== null &&
    phoneNumbers !== undefined &&
    typeof phoneNumbers === "object"
  ) {
    const phoneData = phoneNumbers as { primaryPhone?: string | null };
    const primaryPhone = phoneData.primaryPhone ?? null;
    if (hasValue(primaryPhone)) {
      const masked =
        primaryPhone.length > 4 ? `***${primaryPhone.slice(-4)}` : "***";
      sanitized.phoneNumbers = {
        primaryPhone: masked,
      };
    }
  }

  // Redact address details (keep structure, mask values)
  const storefrontAddress = sanitized.storefrontAddress;
  if (
    storefrontAddress !== null &&
    storefrontAddress !== undefined &&
    typeof storefrontAddress === "object"
  ) {
    const address = storefrontAddress as Record<string, unknown>;
    const addressLines = Array.isArray(address.addressLines)
      ? (address.addressLines as string[])
      : [];
    const hasAddressLines = addressLines.length > 0;
    const locality =
      typeof address.locality === "string" ? address.locality : null;
    const postalCode =
      typeof address.postalCode === "string" ? address.postalCode : null;
    const administrativeArea =
      typeof address.administrativeArea === "string"
        ? address.administrativeArea
        : null;

    sanitized.storefrontAddress = {
      ...address,
      addressLines: hasAddressLines
        ? addressLines.map(() => "[REDACTED]")
        : undefined,
      locality: hasValue(locality) ? "[REDACTED]" : undefined,
      postalCode: hasValue(postalCode) ? "[REDACTED]" : undefined,
      administrativeArea: hasValue(administrativeArea)
        ? "[REDACTED]"
        : undefined,
      // Keep regionCode and languageCode as they're not sensitive
    };
  }

  // Truncate description if too long (keep first 50 chars)
  const profileData = sanitized.profile;
  if (
    profileData !== null &&
    profileData !== undefined &&
    typeof profileData === "object"
  ) {
    const profile = profileData as { description?: string | null };
    const description = profile.description ?? null;
    if (hasValue(description) && description.length > 50) {
      sanitized.profile = {
        description: `${description.slice(0, 50)}... [TRUNCATED]`,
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
        whatsapp: z.string().url().nullable().optional(),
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
    serviceArea: z
      .object({
        businessType: z
          .enum(["CUSTOMER_LOCATION_ONLY", "CUSTOMER_AND_BUSINESS_LOCATION"])
          .optional(),
        places: z
          .object({
            places: z
              .array(
                z.object({
                  placeId: z.string().optional(),
                  placeName: z.string().optional(),
                }),
              )
              .optional(),
          })
          .optional(),
        regionCode: z.string().optional(),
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

    logger.info({
      action: "updateLocation",
      requestId,
      userId: user.id,
      locationId: input.locationId,
      status: "starting",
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
        serviceArea: input.data.serviceArea,
        updatedAt: new Date(),
      };

      // Update sensitive fields if provided
      if (input.data.title !== undefined) {
        updateData.locationName = input.data.title;
      }
      if (input.data.primaryCategory !== undefined) {
        updateData.primaryCategory =
          input.data.primaryCategory?.displayName ?? null;
        updateData.primaryCategoryId =
          input.data.primaryCategory?.categoryId ?? null;
      }
      if (input.data.additionalCategories !== undefined) {
        updateData.additionalCategories =
          input.data.additionalCategories ?? null;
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

      logger.info({
        action: "updateLocation",
        requestId,
        userId: user.id,
        locationId: input.locationId,
        status: "success",
        duration: Date.now() - startTime,
      });

      return {
        success: true,
        locationId: input.locationId,
        message: "Location updated successfully!",
      };
    } catch (error) {
      logger.error({
        action: "updateLocation",
        requestId,
        userId: user.id,
        locationId: input.locationId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: Date.now() - startTime,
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

    logger.info({
      action: "syncLocationToGoogle",
      requestId,
      userId: user.id,
      locationId: input.locationId,
      status: "starting",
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

      if ((accessToken ?? "").trim() === "") {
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
      const phone = loc.phone ?? null;
      if (hasValue(phone)) {
        const rawPhone = phone.trim();

        try {
          // Import parsePhoneNumberFromString dynamically
          const { parsePhoneNumberFromString } =
            await import("libphonenumber-js");

          // Try parsing - you can provide a default country code if known
          // For international numbers, null works fine
          const phoneNumber = parsePhoneNumberFromString(rawPhone);

          if (
            phoneNumber !== null &&
            phoneNumber !== undefined &&
            phoneNumber.isValid()
          ) {
            const normalizedPhone = phoneNumber.format("E.164");
            updatePayload.phoneNumbers = {
              primaryPhone: normalizedPhone,
            };
            updateMaskFields.push("phoneNumbers");
          } else {
            logger.warn({
              action: "syncLocationToGoogle",
              requestId,
              userId: user.id,
              locationId: input.locationId,
              warning: "invalidPhoneNumber",
              rawPhone,
            });
          }
        } catch (error) {
          logger.warn({
            action: "syncLocationToGoogle",
            requestId,
            userId: user.id,
            locationId: input.locationId,
            warning: "phoneParseFailed",
            rawPhone,
            error: error instanceof Error ? error.message : "Unknown",
          });
        }
      }

      // Website - only if we have a valid URL with proper protocol
      const websiteUrl = loc.websiteUrl ?? null;
      if (hasValue(websiteUrl)) {
        let website = websiteUrl.trim();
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
          logger.warn({
            action: "syncLocationToGoogle",
            requestId,
            userId: user.id,
            locationId: input.locationId,
            warning: "invalidWebsiteUrl",
            website,
          });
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

      const regularPeriods = regularHours?.periods ?? [];
      if (regularPeriods.length > 0) {
        // Filter out invalid periods and format correctly
        const validPeriods = regularPeriods
          .map((period) => {
            const openDay = period.openDay ?? null;
            const closeDay = period.closeDay ?? null;
            if (!hasValue(openDay) || !hasValue(closeDay)) {
              return null;
            }

            return {
              openDay,
              closeDay,
              openTime: period.openTime
                ? {
                    hours: period.openTime.hours ?? 0,
                    minutes: period.openTime.minutes ?? 0,
                  }
                : undefined,
              closeTime: period.closeTime
                ? {
                    hours: period.closeTime.hours ?? 0,
                    minutes: period.closeTime.minutes ?? 0,
                  }
                : undefined,
            };
          })
          .filter(isDefined);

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

      const specialHoursList = specialHours ?? [];
      if (specialHoursList.length > 0) {
        const validSpecialHours = specialHoursList.filter((sh) =>
          isDefined(sh.startDate),
        );
        if (validSpecialHours.length > 0) {
          updatePayload.specialHours = {
            specialHourPeriods: validSpecialHours,
          };
          updateMaskFields.push("specialHours");
        }
      }

      // Description (profile) - only if we have content
      const description = loc.description ?? null;
      if (hasValue(description)) {
        updatePayload.profile = {
          description: description.trim(),
        };
        updateMaskFields.push("profile.description");
      }

      // Social media URLs are synced via the Google Business Information Attributes API endpoint after the main location update.

      // === SENSITIVE FIELDS (may trigger re-verification on Google) ===
      // These fields might require Google verification, but we let the user try
      // If Google rejects, we show the error message

      // Business Name (title)
      const locationName = loc.locationName ?? null;
      if (hasValue(locationName)) {
        updatePayload.title = locationName.trim();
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

      if (address !== null && address !== undefined) {
        const addressLines = address.addressLines ?? [];
        const hasAddressLines = addressLines.length > 0;
        const locality = address.locality ?? null;

        if (hasAddressLines || hasValue(locality)) {
          // Build address object, excluding empty/null fields
          const storefrontAddress: Record<string, unknown> = {
            regionCode: hasValue(address.regionCode ?? null)
              ? address.regionCode
              : "AE",
            languageCode: hasValue(address.languageCode ?? null)
              ? address.languageCode
              : "en",
          };

          // Only include non-empty optional fields
          const postalCode = address.postalCode ?? null;
          if (hasValue(postalCode)) {
            storefrontAddress.postalCode = postalCode.trim();
          }
          const administrativeArea = address.administrativeArea ?? null;
          if (hasValue(administrativeArea)) {
            storefrontAddress.administrativeArea = administrativeArea.trim();
          }
          if (hasValue(locality)) {
            storefrontAddress.locality = locality.trim();
          }
          if (hasAddressLines) {
            // Filter out empty address lines
            const validLines = addressLines.filter((line) => hasValue(line));
            if (validLines.length > 0) {
              storefrontAddress.addressLines = validLines.map((line) =>
                line.trim(),
              );
            }
          }

          updatePayload.storefrontAddress = storefrontAddress;
          updateMaskFields.push("storefrontAddress");
        }
      }

      // Categories (Primary and Additional must be updated together)
      const primaryCategoryId = loc.primaryCategoryId as string | null;
      const additionalCategories = loc.additionalCategories as Array<{
        displayName: string;
        categoryId: string;
      }> | null;

      if (
        hasValue(primaryCategoryId) ||
        (additionalCategories && additionalCategories.length > 0)
      ) {
        const categories: Record<string, unknown> = {};

        if (hasValue(primaryCategoryId)) {
          categories.primaryCategory = {
            name: primaryCategoryId.trim(),
          };
        }

        if (additionalCategories && additionalCategories.length > 0) {
          categories.additionalCategories = additionalCategories.map((cat) => ({
            name: cat.categoryId.trim(),
          }));
        }

        updatePayload.categories = categories;
        updateMaskFields.push("categories");
      }

      // Service Area
      const googleServiceArea = toGoogleServiceArea(loc.serviceArea);

      if (
        googleServiceArea !== null &&
        hasValue(googleServiceArea.businessType ?? null)
      ) {
        updatePayload.serviceArea = googleServiceArea;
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
      const payloadForLog = isDevelopment
        ? JSON.stringify(updatePayload, null, 2)
        : JSON.stringify(sanitizePayload(updatePayload), null, 2);

      logger.info({
        action: "syncLocationToGoogle",
        requestId,
        userId: user.id,
        locationId: input.locationId,
        status: "request",
        apiUrl,
        updateMaskFields,
        payload: payloadForLog,
        note: isDevelopment
          ? "Payload logged in development"
          : "Payload sanitized for production (sensitive fields redacted)",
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
          fieldViolation:
            errorData.error?.details?.[0]?.fieldViolations?.[0]?.description,
        };

        logger.error({
          action: "syncLocationToGoogle",
          requestId,
          userId: user.id,
          locationId: input.locationId,
          error: "Google API error",
          details: safeErrorData,
        });

        // Extract detailed error info if available
        const errorDetails = errorData.error?.details?.[0];
        const fieldViolation =
          errorDetails?.fieldViolations?.[0]?.description ?? null;
        const apiMessage = errorData.error?.message ?? null;
        const errorMessage = hasValue(fieldViolation)
          ? fieldViolation
          : hasValue(apiMessage)
            ? apiMessage
            : `Google API error: ${response.status}`;
        throw new Error(errorMessage);
      }

      // Step 6b: Sync social profiles via Google Attributes API if present on location
      let socialSyncError: string | undefined;

      const socialPatch =
        loc.socialProfiles !== null && loc.socialProfiles !== undefined
          ? buildSocialAttributesPatch(
              googleLocationId,
              loc.socialProfiles as Record<string, string | null | undefined>,
            )
          : null;

      if (socialPatch !== null && socialPatch.attributeMask !== "") {
        try {
          const { attributeMask, body } = socialPatch;

          const attributesUrl = `https://mybusinessbusinessinformation.googleapis.com/v1/${googleLocationId}/attributes?attributeMask=${encodeURIComponent(attributeMask)}`;

          const attrResponse = await fetch(attributesUrl, {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
          });

          if (!attrResponse.ok) {
            const errorText = await attrResponse.text();
            logger.warn({
              action: "syncLocationToGoogle",
              requestId,
              userId: user.id,
              locationId: input.locationId,
              status: "social_attributes_patch_failed",
              statusCode: attrResponse.status,
              error: errorText,
            });

            if (attrResponse.status === 404) {
              socialSyncError =
                "Attribute not found. Social attributes may not be available for your business category.";
            } else if (attrResponse.status === 400) {
              socialSyncError =
                "Invalid attribute value. Please check your selections and try again.";
            } else if (attrResponse.status === 403) {
              socialSyncError =
                "Permission denied. Please reconnect your Google account.";
            } else {
              socialSyncError = `Failed to update attributes: ${attrResponse.status}`;
            }
          }
        } catch (attrError) {
          const message =
            attrError instanceof Error ? attrError.message : String(attrError);
          logger.warn({
            action: "syncLocationToGoogle",
            requestId,
            userId: user.id,
            locationId: input.locationId,
            status: "social_attributes_patch_error",
            error: message,
          });
          socialSyncError = `Failed to update attributes: ${message}`;
        }
      }

      // Step 7: Update last sync time using db
      await db
        .update(locations)
        .set({ lastSyncAt: new Date() })
        .where(eq(locations.id, input.locationId));

      // Step 8: Revalidate paths
      revalidatePath("/dashboard/locations");
      revalidatePath(`/dashboard/locations/${input.locationId}`);

      logger.info({
        action: "syncLocationToGoogle",
        requestId,
        userId: user.id,
        locationId: input.locationId,
        status: "success",
        syncedFields: updateMaskFields,
        duration: Date.now() - startTime,
      });

      return {
        success: true,
        locationId: input.locationId,
        message: "Changes synced to Google successfully!",
        syncedFields: updateMaskFields,
        ...(socialSyncError !== undefined ? { socialSyncError } : {}),
      };
    } catch (error) {
      logger.error({
        action: "syncLocationToGoogle",
        requestId,
        userId: user.id,
        locationId: input.locationId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: Date.now() - startTime,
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
        name: loc.locationName ?? "Unknown Location",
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
        // Supabase cached URLs (preferred over Google CDN)
        logoUrl: locations.logoUrl,
        coverUrl: locations.coverUrl,
        supabaseLogoUrl: locations.supabaseLogoUrl,
        supabaseCoverUrl: locations.supabaseCoverUrl,
      })
      .from(locations)
      .where(eq(locations.id, input.locationId))
      .limit(1);

    if (location === undefined || location === null) {
      throw new Error("Location not found");
    }

    return { location };
  },
);

// ==================== SAVE AUTONOMOUS SETTINGS ACTION ====================
// NOTE: syncLocationAction has been moved to sync-enhanced.ts to avoid duplication

// NOTE: deleteLocationAction has been moved to location-settings.ts
