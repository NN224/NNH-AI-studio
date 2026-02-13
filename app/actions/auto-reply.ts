// app/actions/auto-reply.ts
"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { locations } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// AUTO-REPLY PREFERENCES (Autonomous Agent Settings)
// Updates autonomousEnabled + autonomousSettings on the locations table
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const updateAutoReplySchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  enabled: z.boolean(),
  autoReplyPositive: z.boolean(),
  autoReplyNegative: z.boolean(),
});

/**
 * Update Auto-Reply Preferences
 *
 * Updates the `autonomousEnabled` flag and `autonomousSettings`
 * (autoReplyPositive / autoReplyNegative) on the locations table.
 *
 * These fields control whether the Inngest handler (`handleNewReview`)
 * auto-generates and posts replies for new reviews.
 */
export const updateAutoReplyPreferences = createSafeAction(
  updateAutoReplySchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;

    // Verify ownership
    if (!(await helpers.verifyLocationOwnership(input.locationId))) {
      throw new Error(
        "Location not found or you don't have permission to modify it.",
      );
    }

    // Get current autonomous settings to preserve other fields
    const [location] = await db
      .select({ autonomousSettings: locations.autonomousSettings })
      .from(locations)
      .where(eq(locations.id, input.locationId))
      .limit(1);

    if (!location) {
      throw new Error("Location not found");
    }

    const currentSettings = location.autonomousSettings || {
      autoReplyPositive: false,
      autoReplyNegative: false,
      monitorRatings: false,
      createTickets: false,
      notifyOnAnomaly: false,
      maxActionsPerDay: 50,
      requireApprovalFor: ["negative_reply"],
    };

    // Update only the auto-reply related fields
    const updatedSettings = {
      ...currentSettings,
      autoReplyPositive: input.autoReplyPositive,
      autoReplyNegative: input.autoReplyNegative,
    };

    await db
      .update(locations)
      .set({
        autonomousEnabled: input.enabled,
        autonomousSettings: updatedSettings,
        updatedAt: new Date(),
      })
      .where(eq(locations.id, input.locationId));

    revalidatePath(`/dashboard/locations/${input.locationId}/reviews`);

    return {
      success: true,
      enabled: input.enabled,
      autoReplyPositive: input.autoReplyPositive,
      autoReplyNegative: input.autoReplyNegative,
    };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET AUTO-REPLY PREFERENCES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const getAutoReplySchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

export const getAutoReplyPreferences = createSafeAction(
  getAutoReplySchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;

    if (!(await helpers.verifyLocationOwnership(input.locationId))) {
      throw new Error(
        "Location not found or you don't have permission to view it.",
      );
    }

    const [location] = await db
      .select({
        autonomousEnabled: locations.autonomousEnabled,
        autonomousSettings: locations.autonomousSettings,
      })
      .from(locations)
      .where(eq(locations.id, input.locationId))
      .limit(1);

    if (!location) {
      throw new Error("Location not found");
    }

    const settings = location.autonomousSettings || {
      autoReplyPositive: false,
      autoReplyNegative: false,
    };

    return {
      autonomousEnabled: location.autonomousEnabled,
      autoReplyPositive: settings.autoReplyPositive,
      autoReplyNegative: settings.autoReplyNegative,
    };
  },
);
