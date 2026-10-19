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
  urgentReviews: z.array(z.string()).optional(),
  newReviews: z.array(z.string()).optional(),
  urgentReviewsEnabled: z.boolean().optional(),
  dailyDigestEnabled: z.boolean().optional(),
  digestTime: z
    .string()
    .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .optional(),
  weeklyReportEnabled: z.boolean().optional(),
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
      urgentReviews: result.data.urgentReviews,
      newReviews: result.data.newReviews,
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
 *   urgentReviews: ["email"],
 *   newReviews: ["in-app", "email"],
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

    // Check if settings exist
    const [existingSettings] = await dbClient
      .select()
      .from(notificationSettings)
      .where(eq(notificationSettings.userId, user.id))
      .limit(1);

    const urgentReviewsChannels: string[] =
      input.urgentReviews !== undefined
        ? input.urgentReviews
        : input.urgentReviewsEnabled !== undefined
          ? input.urgentReviewsEnabled
            ? ["push", "email"]
            : []
          : ((existingSettings?.urgentReviews as string[]) ?? [
              "push",
              "email",
            ]);

    const newReviewsChannels: string[] =
      input.newReviews !== undefined
        ? input.newReviews
        : ((existingSettings?.newReviews as string[]) ?? ["in-app"]);

    if (existingSettings !== undefined && existingSettings !== null) {
      // Update existing settings
      const updateValues: Partial<typeof notificationSettings.$inferInsert> = {
        urgentReviews: urgentReviewsChannels,
        newReviews: newReviewsChannels,
        updatedAt: new Date(),
      };
      if (input.dailyDigestEnabled !== undefined) {
        updateValues.dailyDigest = input.dailyDigestEnabled;
      }
      if (input.digestTime !== undefined) {
        updateValues.digestTime = input.digestTime;
      }
      if (input.weeklyReportEnabled !== undefined) {
        updateValues.weeklyReport = input.weeklyReportEnabled;
      }

      await dbClient
        .update(notificationSettings)
        .set(updateValues)
        .where(eq(notificationSettings.userId, user.id));
    } else {
      // Create new settings
      await dbClient.insert(notificationSettings).values({
        userId: user.id,
        urgentReviews: urgentReviewsChannels,
        newReviews: newReviewsChannels,
        dailyDigest: input.dailyDigestEnabled ?? true,
        digestTime: input.digestTime ?? "08:00",
        weeklyReport: input.weeklyReportEnabled ?? true,
      });
    }

    // Revalidate settings page
    revalidatePath("/dashboard/settings");

    return { success: true };
  },
);
