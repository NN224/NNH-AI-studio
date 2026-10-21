/**
 * Notification Service
 *
 * Core business logic for managing user notification settings.
 * Can be used by both server actions and background jobs.
 */

import { db } from "@/lib/db";
import { notificationSettings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { logError } from "@/lib/logger";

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
    // Try to get existing settings
    const [existing] = await db
      .select()
      .from(notificationSettings)
      .where(eq(notificationSettings.userId, userId))
      .limit(1);

    if (existing !== undefined && existing !== null) {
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
    const [newSettings] = await db
      .insert(notificationSettings)
      .values({
        userId: userId,
        urgentReviews: ["email"],
        newReviews: [],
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
    logError("[Notification Service] Error getting settings:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
