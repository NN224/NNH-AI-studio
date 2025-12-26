// app/actions/location-settings.ts
"use server";

import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  locations,
  googleAccounts,
  type LocationSettings,
} from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// LOCATION SETTINGS ACTIONS (With Ownership Verification)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Ownership Chain: User → GoogleAccount → Location
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Default Location Settings
 *
 * Used when no custom settings exist for a location
 */
const defaultLocationSettings: LocationSettings = {
  autoReply: {
    enabled: false,
    rules: {
      fiveStar: {
        action: "auto",
        tone: "grateful",
        delay: "immediate",
      },
      fourStar: {
        action: "auto",
        tone: "professional",
        delay: "1h",
      },
      threeStar: {
        action: "manual",
        notify: true,
      },
      negative: {
        action: "manual",
        notifyEmail: true,
      },
    },
  },
};

/**
 * Get Location Settings
 *
 * Verifies ownership: User → GoogleAccount → Location
 */
const getLocationSettingsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

export const getLocationSettings = createSafeAction(
  "getLocationSettings",
  getLocationSettingsSchema,
  async (input, user) => {
    // Step 1: Get user's Google account
    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      throw new Error("No Google account connected. Please connect your account first.");
    }

    // Step 2: Get location with ownership verification
    const location = await db
      .select({
        id: locations.id,
        settings: locations.settings,
        locationName: locations.locationName,
      })
      .from(locations)
      .where(
        and(
          eq(locations.id, input.locationId),
          eq(locations.accountId, googleAccount[0].id) // ✅ Ownership check
        )
      )
      .limit(1);

    if (location.length === 0) {
      throw new Error("Location not found or you don't have permission to access it.");
    }

    // Return settings (or default if null)
    return {
      locationId: location[0].id,
      locationName: location[0].locationName,
      settings: location[0].settings ?? defaultLocationSettings,
    };
  }
);

/**
 * Save Location Settings
 *
 * Verifies ownership before updating
 */
const saveLocationSettingsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  settings: z.object({
    autoReply: z.object({
      enabled: z.boolean(),
      rules: z.object({
        fiveStar: z.object({
          action: z.enum(["auto", "manual"]),
          tone: z.enum(["grateful", "professional", "friendly"]).optional(),
          delay: z.enum(["immediate", "1h", "24h"]).optional(),
        }),
        fourStar: z.object({
          action: z.enum(["auto", "manual"]),
          tone: z.enum(["grateful", "professional", "friendly"]).optional(),
          delay: z.enum(["immediate", "1h", "24h"]).optional(),
        }),
        threeStar: z.object({
          action: z.enum(["auto", "manual"]),
          notify: z.boolean().optional(),
        }),
        negative: z.object({
          action: z.enum(["auto", "manual"]),
          notifyEmail: z.boolean().optional(),
        }),
      }),
    }),
  }),
});

export const saveLocationSettings = createSafeAction(
  "saveLocationSettings",
  saveLocationSettingsSchema,
  async (input, user) => {
    // Step 1: Get user's Google account
    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      throw new Error("No Google account connected.");
    }

    // Step 2: Verify ownership before updating
    const location = await db
      .select({ id: locations.id, locationName: locations.locationName })
      .from(locations)
      .where(
        and(
          eq(locations.id, input.locationId),
          eq(locations.accountId, googleAccount[0].id) // ✅ Ownership check
        )
      )
      .limit(1);

    if (location.length === 0) {
      throw new Error("Location not found or you don't have permission to modify it.");
    }

    // Step 3: Update settings
    await db
      .update(locations)
      .set({
        settings: input.settings,
        updatedAt: new Date(),
      })
      .where(eq(locations.id, input.locationId));

    // Step 4: Revalidate paths
    revalidatePath("/dashboard/reviews");
    revalidatePath(`/dashboard/locations/${input.locationId}`);

    return {
      success: true,
      locationId: input.locationId,
      locationName: location[0].locationName,
      settings: input.settings,
      message: "Settings saved successfully!",
    };
  }
);

/**
 * Toggle Auto-Reply (Quick Enable/Disable)
 *
 * Verifies ownership and updates only the enabled flag
 */
const toggleAutoReplySchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  enabled: z.boolean(),
});

export const toggleAutoReply = createSafeAction(
  "toggleAutoReply",
  toggleAutoReplySchema,
  async (input, user) => {
    // Step 1: Get current settings (includes ownership verification)
    const currentResult = await getLocationSettings(
      { locationId: input.locationId }
    );

    // Step 2: Update only the enabled flag
    const updatedSettings: LocationSettings = {
      ...currentResult.settings,
      autoReply: {
        ...currentResult.settings.autoReply,
        enabled: input.enabled,
      },
    };

    // Step 3: Save updated settings (includes ownership verification)
    const saveResult = await saveLocationSettings({
      locationId: input.locationId,
      settings: updatedSettings,
    });

    return {
      success: true,
      locationId: input.locationId,
      enabled: input.enabled,
      message: input.enabled
        ? "Auto-reply enabled successfully!"
        : "Auto-reply disabled successfully!",
    };
  }
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// LEGACY ACTIONS (Keep for backward compatibility)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * @deprecated Use getLocationSettings instead
 */
export async function getLocationSettingsAction(locationId: string) {
  try {
    const result = await getLocationSettings({ locationId });
    return {
      success: true,
      settings: result.settings,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to load settings",
    };
  }
}

/**
 * @deprecated Use saveLocationSettings instead
 */
export async function saveLocationSettingsAction(
  locationId: string,
  settings: LocationSettings
) {
  try {
    const result = await saveLocationSettings({ locationId, settings });
    return {
      success: true,
      settings: result.settings,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to save settings",
    };
  }
}

/**
 * @deprecated Use toggleAutoReply instead
 */
export async function toggleAutoReplyAction(
  locationId: string,
  enabled: boolean
) {
  try {
    const result = await toggleAutoReply({ locationId, enabled });
    return {
      success: true,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to toggle auto-reply",
    };
  }
}
