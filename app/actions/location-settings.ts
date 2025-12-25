"use server";

import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { locations, googleAccounts, type LocationSettings } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";

interface ActionResult {
  success: boolean;
  error?: string;
  settings?: LocationSettings;
}

/**
 * Get auto-reply settings for a location
 */
export async function getLocationSettingsAction(
  locationId: string
): Promise<ActionResult> {
  try {
    // 1. Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Please log in to view settings.",
      };
    }

    // 2. Get user's Google account
    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return {
        success: false,
        error: "No Google account connected.",
      };
    }

    // 3. Get location with ownership check
    const location = await db
      .select({
        id: locations.id,
        settings: locations.settings,
      })
      .from(locations)
      .where(
        and(
          eq(locations.id, locationId),
          eq(locations.accountId, googleAccount[0].id)
        )
      )
      .limit(1);

    if (location.length === 0) {
      return {
        success: false,
        error: "Location not found.",
      };
    }

    // 4. Return settings (or default if null)
    const defaultSettings: LocationSettings = {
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

    return {
      success: true,
      settings: location[0].settings ?? defaultSettings,
    };
  } catch (error) {
    console.error("Get location settings error:", error);
    return {
      success: false,
      error: "Failed to load settings.",
    };
  }
}

/**
 * Save auto-reply settings for a location
 */
export async function saveLocationSettingsAction(
  locationId: string,
  settings: LocationSettings
): Promise<ActionResult> {
  try {
    // 1. Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Please log in to save settings.",
      };
    }

    // 2. Get user's Google account
    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return {
        success: false,
        error: "No Google account connected.",
      };
    }

    // 3. Verify ownership and update
    const location = await db
      .select({ id: locations.id })
      .from(locations)
      .where(
        and(
          eq(locations.id, locationId),
          eq(locations.accountId, googleAccount[0].id)
        )
      )
      .limit(1);

    if (location.length === 0) {
      return {
        success: false,
        error: "Location not found.",
      };
    }

    // 4. Update settings
    await db
      .update(locations)
      .set({
        settings,
      })
      .where(eq(locations.id, locationId));

    // 5. Revalidate paths
    revalidatePath("/dashboard/reviews");
    revalidatePath(`/dashboard/locations/${locationId}`);

    return {
      success: true,
      settings,
    };
  } catch (error) {
    console.error("Save location settings error:", error);
    return {
      success: false,
      error: "Failed to save settings.",
    };
  }
}

/**
 * Toggle auto-reply on/off quickly
 */
export async function toggleAutoReplyAction(
  locationId: string,
  enabled: boolean
): Promise<ActionResult> {
  try {
    // 1. Get current settings
    const currentResult = await getLocationSettingsAction(locationId);
    
    if (!currentResult.success || !currentResult.settings) {
      return currentResult;
    }

    // 2. Update enabled status
    const updatedSettings: LocationSettings = {
      ...currentResult.settings,
      autoReply: {
        ...currentResult.settings.autoReply,
        enabled,
      },
    };

    // 3. Save
    return await saveLocationSettingsAction(locationId, updatedSettings);
  } catch (error) {
    console.error("Toggle auto-reply error:", error);
    return {
      success: false,
      error: "Failed to toggle auto-reply.",
    };
  }
}
