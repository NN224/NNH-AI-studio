"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { googleAccounts, locations } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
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
