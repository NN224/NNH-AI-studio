"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { notificationSettings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { logger } from "@/lib/logger";

// ============================================================================
// Schemas
// ============================================================================

const getNotificationSettingsSchema = z.object({});

const updateNotificationSettingsSchema = z.object({
  urgentReviewsEnabled: z.boolean(),
  dailyDigestEnabled: z.boolean(),
  digestTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
  weeklyReportEnabled: z.boolean(),
});

// ============================================================================
// Ownership Verification
// ============================================================================

/**
 * Verify user ownership (user-scoped resource)
 * Notification settings are user-scoped, so ownership is implicit via auth
 */
function verifyOwnership(userId: string): boolean {
  return Boolean(userId); // Auth is handled by createSafeAction
}

// ============================================================================
// Get Notification Settings
// ============================================================================

/**
 * Get current user's notification settings
 *
 * Returns default values if settings don't exist yet.
 *
 * @example
 * ```tsx
 * const result = await getNotificationSettings({});
 * if (result.success) {
 *   console.warn(result.data.urgentReviewsEnabled);
 * }
 * ```
 */
export const getNotificationSettings = createSafeAction(
  getNotificationSettingsSchema,
  async (input, ctx) => {
    const { user, db: dbClient } = ctx;

    // Verify ownership (user-scoped resource)
    if (verifyOwnership(user.id) !== true) {
      throw new Error("Unauthorized");
    }

    logger.debug({
      action: "getNotificationSettings",
      userId: user.id,
    });

    // Get user's notification settings
    const [settings] = await dbClient
      .select()
      .from(notificationSettings)
      .where(eq(notificationSettings.userId, user.id))
      .limit(1);

    // Return defaults if not found
    if (settings === undefined || settings === null) {
      return {
        urgentReviewsEnabled: true, // Default: enabled
        dailyDigestEnabled: true, // Default: enabled
        digestTime: "08:00", // Default: 8 AM
        weeklyReportEnabled: true, // Default: enabled
      };
    }

    // Parse urgentReviews array to determine if enabled
    const urgentChannels = (settings.urgentReviews as string[]) ?? [];
    const urgentReviewsEnabled = urgentChannels.length > 0;

    return {
      urgentReviewsEnabled,
      dailyDigestEnabled: settings.dailyDigest,
      digestTime: settings.digestTime,
      weeklyReportEnabled: settings.weeklyReport,
    };
  },
);

// ============================================================================
// Update Notification Settings
// ============================================================================

/**
 * Update user's notification settings
 *
 * Creates settings if they don't exist (upsert behavior).
 * Revalidates settings page after update.
 *
 * @example
 * ```tsx
 * const result = await updateNotificationSettings({
 *   urgentReviewsEnabled: true,
 *   dailyDigestEnabled: true,
 *   digestTime: "09:00",
 *   weeklyReportEnabled: false,
 * });
 * ```
 */
export const updateNotificationSettings = createSafeAction(
  updateNotificationSettingsSchema,
  async (input, ctx) => {
    const { user, db: dbClient } = ctx;

    // Verify ownership (user-scoped resource)
    if (verifyOwnership(user.id) !== true) {
      throw new Error("Unauthorized");
    }

    logger.debug({
      action: "updateNotificationSettings",
      userId: user.id,
    });

    // Determine urgentReviews channels based on enabled flag
    const urgentReviewsChannels: string[] = input.urgentReviewsEnabled
      ? ["push", "email"] // Enable both push and email for urgent reviews
      : []; // Disable all channels

    // Check if settings exist
    const [existingSettings] = await dbClient
      .select()
      .from(notificationSettings)
      .where(eq(notificationSettings.userId, user.id))
      .limit(1);

    if (existingSettings !== undefined && existingSettings !== null) {
      // Update existing settings
      await dbClient
        .update(notificationSettings)
        .set({
          urgentReviews: urgentReviewsChannels,
          dailyDigest: input.dailyDigestEnabled,
          digestTime: input.digestTime,
          weeklyReport: input.weeklyReportEnabled,
          updatedAt: new Date(),
        })
        .where(eq(notificationSettings.userId, user.id));
    } else {
      // Create new settings
      await dbClient.insert(notificationSettings).values({
        userId: user.id,
        urgentReviews: urgentReviewsChannels,
        dailyDigest: input.dailyDigestEnabled,
        digestTime: input.digestTime,
        weeklyReport: input.weeklyReportEnabled,
      });
    }

    // Revalidate settings page
    revalidatePath("/dashboard/settings");

    return { success: true };
  },
);
