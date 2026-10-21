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
  newReviewsEnabled: z.boolean().optional(),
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
// Get Notification Settings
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

    const urgentReviewsEnabled = (
      result.data.urgentReviews ?? []
    ).includes("email");
    const newReviewsEnabled = (
      result.data.newReviews ?? []
    ).includes("email");

    return {
      urgentReviews: urgentReviewsEnabled ? ["email"] : [],
      newReviews: newReviewsEnabled ? ["email"] : [],
      urgentReviewsEnabled,
      newReviewsEnabled,
      weeklyReportEnabled: result.data.weeklyReport,
      email: user.email ?? "",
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
 *   urgentReviews: ["email"],
 *   newReviews: ["email"],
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

    // Channel arrays are only ['email'] or [] (never 'push' / 'in-app')
    const urgentReviewsChannels: string[] =
      input.urgentReviewsEnabled !== undefined
        ? input.urgentReviewsEnabled
          ? ["email"]
          : []
        : input.urgentReviews !== undefined
          ? input.urgentReviews.includes("email")
            ? ["email"]
            : []
          : ((existingSettings?.urgentReviews as string[]) ?? []).includes(
                "email",
              )
            ? ["email"]
            : ["email"];

    const newReviewsChannels: string[] =
      input.newReviewsEnabled !== undefined
        ? input.newReviewsEnabled
          ? ["email"]
          : []
        : input.newReviews !== undefined
          ? input.newReviews.includes("email")
            ? ["email"]
            : []
          : ((existingSettings?.newReviews as string[]) ?? []).includes("email")
            ? ["email"]
            : [];

    if (existingSettings !== undefined && existingSettings !== null) {
      // Update existing settings
      const updateValues: Partial<typeof notificationSettings.$inferInsert> = {
        updatedAt: new Date(),
      };

      if (
        input.urgentReviews !== undefined ||
        input.urgentReviewsEnabled !== undefined
      ) {
        updateValues.urgentReviews = urgentReviewsChannels;
      }

      if (
        input.newReviews !== undefined ||
        input.newReviewsEnabled !== undefined
      ) {
        updateValues.newReviews = newReviewsChannels;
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
        weeklyReport: input.weeklyReportEnabled ?? true,
      });
    }

    // Revalidate settings page
    revalidatePath("/dashboard/settings");

    return { success: true };
  },
);
