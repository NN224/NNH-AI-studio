"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { googleAccounts, locations } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { isOwnerEmail } from "@/lib/config/owner";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// NOTE: Profile changes are now saved via saveProfileChanges in
// app/actions/profile-save.ts (write-through save to Google).
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// ============================================================================
// Admin Actions (Owner Only)
// ============================================================================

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
