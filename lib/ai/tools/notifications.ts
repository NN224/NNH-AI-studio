// lib/ai/tools/notifications.ts
// Notification management tools

import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import { googleAccounts, locations, notifications } from "@/lib/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { getNotificationSettings } from "@/lib/services/notification-service";
import { mapNotificationSettingsToToolPreferences } from "./notification-preferences";

async function getLocationOwnerUserId(locationId: string): Promise<string> {
  const [locationOwner] = await db
    .select({ userId: googleAccounts.profileId })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(eq(locations.id, locationId))
    .limit(1);

  if (locationOwner === undefined) {
    throw new Error("Location not found");
  }

  return locationOwner.userId;
}

export const notificationTools = {
  get_notifications: tool({
    description: `Get notifications for a location.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      unreadOnly: z.boolean().default(false).optional(),
      limit: z.number().min(1).max(50).default(20).optional(),
    }),
    execute: async (input) => {
      const { locationId, unreadOnly = false, limit = 20 } = input;
      try {
        const conditions = [eq(notifications.locationId, locationId)];
        if (unreadOnly) conditions.push(eq(notifications.isRead, false));
        const notifs = await db
          .select()
          .from(notifications)
          .where(and(...conditions))
          .orderBy(desc(notifications.createdAt))
          .limit(limit);
        const [unreadCount] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(notifications)
          .where(
            and(
              eq(notifications.locationId, locationId),
              eq(notifications.isRead, false),
            ),
          );
        return {
          success: true,
          notifications: notifs,
          count: notifs.length,
          unreadCount: unreadCount?.count || 0,
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  mark_notification_read: tool({
    description: `Preview marking a notification as read.`,
    inputSchema: z.object({ notificationId: z.string().uuid() }),
    execute: async (input) => {
      const [notification] = await db
        .select({
          title: notifications.title,
          category: notifications.category,
          priority: notifications.priority,
        })
        .from(notifications)
        .where(eq(notifications.id, input.notificationId))
        .limit(1);

      return {
        success: true,
        message: "Preview ready. Approve to mark this notification as read.",
        preview: {
          title: notification?.title ?? "Selected notification",
          category: notification?.category ?? "general",
          priority: notification?.priority ?? "medium",
        },
        action: "execute_mark_notification_read",
        confirmationData: input,
        requiresConfirmation: true,
      };
    },
  }),

  mark_all_notifications_read: tool({
    description: `Preview marking all notifications as read for a location.`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => {
      const [unreadCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(notifications)
        .where(
          and(
            eq(notifications.locationId, input.locationId),
            eq(notifications.isRead, false),
          ),
        );

      return {
        success: true,
        message: "Preview ready. Approve to mark all notifications as read.",
        preview: {
          unreadCount: unreadCount?.count ?? 0,
        },
        action: "execute_mark_all_notifications_read",
        confirmationData: input,
        requiresConfirmation: true,
      };
    },
  }),

  get_notification_preferences: tool({
    description: `Get notification preferences for a location.`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => {
      try {
        const userId = await getLocationOwnerUserId(input.locationId);
        const result = await getNotificationSettings(userId);

        if (!result.success || result.data === undefined) {
          return {
            success: false,
            message: result.error ?? "Failed to get notification preferences",
          };
        }

        return {
          success: true,
          preferences: mapNotificationSettingsToToolPreferences(result.data),
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  update_notification_preferences: tool({
    description: `Preview notification preference updates for a location.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      emailEnabled: z.boolean().optional(),
      pushEnabled: z.boolean().optional(),
      dailyDigest: z.boolean().optional(),
      digestTime: z
        .string()
        .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
        .optional(),
      negativeReviewAlerts: z.boolean().optional(),
      weeklyReport: z.boolean().optional(),
    }),
    execute: async (input) => {
      try {
        const userId = await getLocationOwnerUserId(input.locationId);
        const currentSettingsResult = await getNotificationSettings(userId);

        if (
          !currentSettingsResult.success ||
          currentSettingsResult.data === undefined
        ) {
          return {
            success: false,
            message:
              currentSettingsResult.error ??
              "Failed to load current notification preferences",
          };
        }

        const currentPreferences = mapNotificationSettingsToToolPreferences(
          currentSettingsResult.data,
        );
        const nextPreferences = {
          locationId: input.locationId,
          emailEnabled: input.emailEnabled ?? currentPreferences.emailEnabled,
          pushEnabled: input.pushEnabled ?? currentPreferences.pushEnabled,
          dailyDigest: input.dailyDigest ?? currentPreferences.dailyDigest,
          digestTime: input.digestTime ?? currentPreferences.digestTime,
          negativeReviewAlerts:
            input.negativeReviewAlerts ??
            currentPreferences.negativeReviewAlerts,
          weeklyReport: input.weeklyReport ?? currentPreferences.weeklyReport,
        };

        return {
          success: true,
          preferences: nextPreferences,
          message: "Preview ready. Approve to update notification preferences.",
          preview: {
            emailEnabled: nextPreferences.emailEnabled,
            pushEnabled: nextPreferences.pushEnabled,
            dailyDigest: nextPreferences.dailyDigest,
            digestTime: nextPreferences.digestTime,
            negativeReviewAlerts: nextPreferences.negativeReviewAlerts,
            weeklyReport: nextPreferences.weeklyReport,
          },
          action: "execute_notification_preferences_update",
          confirmationData: nextPreferences,
          requiresConfirmation: true,
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
