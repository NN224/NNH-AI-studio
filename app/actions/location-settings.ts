// app/actions/location-settings.ts
"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { locations, removedLocations } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// LOCATION SETTINGS ACTIONS (With Ownership Verification)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Ownership Chain: User → GoogleAccount → Location
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DELETE LOCATION
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Delete a location (soft delete - removes from user's view)
 */
const deleteLocationSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

export const deleteLocationAction = createSafeAction(
  deleteLocationSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;

    // Verify ownership
    if (!(await helpers.verifyLocationOwnership(input.locationId))) {
      throw new Error(
        "Location not found or you don't have permission to delete it.",
      );
    }

    // Get location details before deleting to remember removed location
    const location = await db
      .select({
        googleLocationId: locations.googleLocationId,
        locationName: locations.locationName,
      })
      .from(locations)
      .where(eq(locations.id, input.locationId))
      .limit(1);

    if (location.length > 0) {
      await db
        .insert(removedLocations)
        .values({
          profileId: ctx.user.id,
          googleLocationId: location[0].googleLocationId,
          locationName: location[0].locationName,
        })
        .onConflictDoNothing();
    }

    // Delete the location (cascade will handle related records)
    await db.delete(locations).where(eq(locations.id, input.locationId));

    revalidatePath("/dashboard/locations");

    return { success: true, message: "Location deleted successfully" };
  },
);

// ============================================================================
// NOTES
// ============================================================================
// Auto-Reply Settings:
//   Use app/actions/auto-reply.ts for auto-reply preferences
//   - updateAutoReplyPreferences: Update autonomousEnabled + settings
//   - getAutoReplyPreferences: Get current auto-reply state
//
// Location Settings (Read):
//   Use app/data/settings.ts (DAL) for read operations in Server Components
//
// This file only contains:
//   - deleteLocationAction: Delete a location
// ============================================================================
