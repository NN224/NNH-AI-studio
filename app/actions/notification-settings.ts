"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { notificationSettings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { logger } from "@/lib/logger";
import { getNotificationSettings as getNotificationSettingsService } from "@/lib/services/notification-service";

// ============================================================================
// Schemas
// ============================================================================

const updateNotificationSettingsSchema = z.object({
  urgentReviewsEnabled: z.boolean(),
  dailyDigestEnabled: z.boolean(),
  digestTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
  weeklyReportEnabled: z.boolean(),
});

const getNotificationSettingsSchema = z.object({});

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
// Update Notification Settings
// ============================================================================

export const getNotificationSettingsAction = createSafeAction(
  getNotificationSettingsSchema,
  async (_input, ctx) => {
    const { user } = ctx;

    if (verifyOwnership(user.id) !== true) {
      throw new Error("Unauthorized");
    }

    const result = await getNotificationSettingsService(user.id);

    if (!result.success || result.data === undefined) {
      throw new Error(result.error ?? "Failed to load notification settings");
    }

    return {
      urgentReviewsEnabled: result.data.urgentReviews.length > 0,
      dailyDigestEnabled: result.data.dailyDigest,
      digestTime: result.data.digestTime,
      weeklyReportEnabled: result.data.weeklyReport,
    };
  },
);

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
