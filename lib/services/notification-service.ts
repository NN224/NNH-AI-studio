/**
 * Notification Service
 *
 * Core business logic for managing user notification settings.
 * Can be used by both server actions and background jobs.
 */

import { db } from "@/lib/db";
import { notificationSettings } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

// ============================================================================
// Types
// ============================================================================

export type NotificationChannel = "push" | "email" | "in-app";

export interface NotificationSettings {
  id: string;
  userId: string;
  urgentReviews: NotificationChannel[];
  newReviews: NotificationChannel[];
  dailyDigest: boolean;
  digestTime: string; // HH:MM format
  weeklyReport: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdateNotificationSettingsOptions {
  userId: string;
  urgentReviews?: NotificationChannel[];
  newReviews?: NotificationChannel[];
  dailyDigest?: boolean;
  digestTime?: string;
  weeklyReport?: boolean;
}

export interface NotificationServiceResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}

// ============================================================================
// Public API
// ============================================================================

/**
 * Get notification settings for a user
 *
 * If settings don't exist, creates them with default values.
 */
export async function getNotificationSettings(
  userId: string,
): Promise<NotificationServiceResult<NotificationSettings>> {
  try {
    console.warn(`[Notification Service] Getting settings for user: ${userId}`);

    // Try to get existing settings
    const [existing] = await db
      .select()
      .from(notificationSettings)
      .where(eq(notificationSettings.userId, userId))
      .limit(1);

    if (existing) {
      console.warn("[Notification Service] Found existing settings");
      return {
        success: true,
        data: {
          id: existing.id,
          userId: existing.userId,
          urgentReviews: existing.urgentReviews as NotificationChannel[],
          newReviews: existing.newReviews as NotificationChannel[],
          dailyDigest: existing.dailyDigest,
          digestTime: existing.digestTime,
          weeklyReport: existing.weeklyReport,
          createdAt: existing.createdAt,
          updatedAt: existing.updatedAt,
        },
      };
    }

    // Create default settings if they don't exist
    console.warn("[Notification Service] Creating default settings");

    const [newSettings] = await db
      .insert(notificationSettings)
      .values({
        userId: userId,
        urgentReviews: ["push", "email"],
        newReviews: ["in-app"],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
      })
      .returning();

    return {
      success: true,
      data: {
        id: newSettings.id,
        userId: newSettings.userId,
        urgentReviews: newSettings.urgentReviews as NotificationChannel[],
        newReviews: newSettings.newReviews as NotificationChannel[],
        dailyDigest: newSettings.dailyDigest,
        digestTime: newSettings.digestTime,
        weeklyReport: newSettings.weeklyReport,
        createdAt: newSettings.createdAt,
        updatedAt: newSettings.updatedAt,
      },
    };
  } catch (error) {
    console.error("[Notification Service] Error getting settings:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Update notification settings for a user
 *
 * Only updates fields that are provided.
 */
export async function updateNotificationSettings(
  options: UpdateNotificationSettingsOptions,
): Promise<NotificationServiceResult<NotificationSettings>> {
  const { userId, ...updates } = options;

  try {
    console.warn(
      `[Notification Service] Updating settings for user: ${userId}`,
    );
    console.warn(`[Notification Service] Updates:`, updates);

    // Check if settings exist
    const [existing] = await db
      .select()
      .from(notificationSettings)
      .where(eq(notificationSettings.userId, userId))
      .limit(1);

    if (!existing) {
      // Create new settings with provided values
      const [newSettings] = await db
        .insert(notificationSettings)
        .values({
          userId: userId,
          urgentReviews: updates.urgentReviews || ["push", "email"],
          newReviews: updates.newReviews || ["in-app"],
          dailyDigest: updates.dailyDigest ?? true,
          digestTime: updates.digestTime || "08:00",
          weeklyReport: updates.weeklyReport ?? true,
        })
        .returning();

      console.warn("[Notification Service] Created new settings");

      return {
        success: true,
        data: {
          id: newSettings.id,
          userId: newSettings.userId,
          urgentReviews: newSettings.urgentReviews as NotificationChannel[],
          newReviews: newSettings.newReviews as NotificationChannel[],
          dailyDigest: newSettings.dailyDigest,
          digestTime: newSettings.digestTime,
          weeklyReport: newSettings.weeklyReport,
          createdAt: newSettings.createdAt,
          updatedAt: newSettings.updatedAt,
        },
      };
    }

    // Update existing settings
    const [updated] = await db
      .update(notificationSettings)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(notificationSettings.id, existing.id))
      .returning();

    console.warn("[Notification Service] Updated settings successfully");

    return {
      success: true,
      data: {
        id: updated.id,
        userId: updated.userId,
        urgentReviews: updated.urgentReviews as NotificationChannel[],
        newReviews: updated.newReviews as NotificationChannel[],
        dailyDigest: updated.dailyDigest,
        digestTime: updated.digestTime,
        weeklyReport: updated.weeklyReport,
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
      },
    };
  } catch (error) {
    console.error("[Notification Service] Error updating settings:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Check if user should receive notification for a review
 *
 * Based on review rating and user settings.
 */
export async function shouldNotifyForReview(
  userId: string,
  reviewRating: number,
): Promise<{
  shouldNotify: boolean;
  channels: NotificationChannel[];
}> {
  try {
    const result = await getNotificationSettings(userId);

    if (!result.success || !result.data) {
      return { shouldNotify: false, channels: [] };
    }

    const settings = result.data;

    // Urgent reviews (1-2 stars)
    if (reviewRating <= 2) {
      return {
        shouldNotify: settings.urgentReviews.length > 0,
        channels: settings.urgentReviews,
      };
    }

    // Normal reviews (3-5 stars)
    return {
      shouldNotify: settings.newReviews.length > 0,
      channels: settings.newReviews,
    };
  } catch (error) {
    console.error("[Notification Service] Error checking notification:", error);
    return { shouldNotify: false, channels: [] };
  }
}

/**
 * Get list of users who want daily digest at a specific time
 *
 * Useful for Inngest cron jobs.
 */
export async function getUsersForDailyDigest(
  digestTime: string,
): Promise<string[]> {
  try {
    const users = await db
      .select({ userId: notificationSettings.userId })
      .from(notificationSettings)
      .where(
        and(
          eq(notificationSettings.dailyDigest, true),
          eq(notificationSettings.digestTime, digestTime),
        ),
      );

    return users.map((u) => u.userId);
  } catch (error) {
    console.error("[Notification Service] Error getting digest users:", error);
    return [];
  }
}
