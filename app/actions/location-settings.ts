// app/actions/location-settings.ts
"use server";

import { and, count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  googleAccounts,
  locations,
  profiles,
  removedLocations,
} from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { updateSubscriptionQuantity } from "@/lib/billing/subscription-quantity";
import { logger } from "@/lib/logger";
import { rebalancePausedLocations } from "@/lib/locations/pause";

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
    // A profile Google does not report live can still be taken off the list.
    if (
      !(await helpers.verifyLocationOwnership(input.locationId, {
        allowNotLive: true,
      }))
    ) {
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

    // If profile is on Pro with an active Stripe subscription and paidLocations exceeds remaining count,
    // lower the subscription quantity to max(1, remaining count) with proration.
    try {
      const profile = await db.query.profiles.findFirst({
        where: eq(profiles.id, ctx.user.id),
        columns: {
          subscriptionTier: true,
          stripeSubscriptionId: true,
          paidLocations: true,
        },
      });

      const hasSubscription =
        (profile?.stripeSubscriptionId ?? "").trim() !== "";
      if (profile?.subscriptionTier === "pro" && hasSubscription) {
        const [remaining] = await db
          .select({ value: count() })
          .from(locations)
          .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
          .where(
            and(
              eq(googleAccounts.profileId, ctx.user.id),
              eq(locations.isLiveOnGoogle, true),
            ),
          );

        const remainingCount = Number(remaining?.value ?? 0);
        const targetQuantity = Math.max(1, remainingCount);

        if (profile.paidLocations > targetQuantity) {
          await updateSubscriptionQuantity({
            profileId: ctx.user.id,
            quantity: targetQuantity,
            db,
          });

          logger.info({
            action: "deleteLocationAction:lowerSubscriptionQuantity",
            userId: ctx.user.id,
            previousPaidLocations: profile.paidLocations,
            newQuantity: targetQuantity,
            remainingLocations: remainingCount,
          });
        }
      }
    } catch (billingError) {
      // Failures here must be logged but must not undo the location delete
      logger.error({
        action: "deleteLocationAction:lowerSubscriptionQuantityFailed",
        userId: ctx.user.id,
        error:
          billingError instanceof Error
            ? billingError.message
            : String(billingError),
      });
    }

    // A freed slot lets the oldest paused location resume.
    try {
      await rebalancePausedLocations(ctx.user.id);
    } catch (rebalanceError) {
      logger.error({
        action: "deleteLocationAction:rebalanceFailed",
        userId: ctx.user.id,
        error:
          rebalanceError instanceof Error
            ? rebalanceError.message
            : String(rebalanceError),
      });
    }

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
