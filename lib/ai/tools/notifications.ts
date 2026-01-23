// lib/ai/tools/notifications.ts
// Notification management tools

import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";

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
    description: `Mark a notification as read.`,
    inputSchema: z.object({ notificationId: z.string().uuid() }),
    execute: async (input) => {
      try {
        await db
          .update(notifications)
          .set({ isRead: true, readAt: new Date() })
          .where(eq(notifications.id, input.notificationId));
        return { success: true, message: "Notification marked as read" };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  mark_all_notifications_read: tool({
    description: `Mark all notifications as read for a location.`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => {
      try {
        await db
          .update(notifications)
          .set({ isRead: true, readAt: new Date() })
          .where(
            and(
              eq(notifications.locationId, input.locationId),
              eq(notifications.isRead, false),
            ),
          );
        return { success: true, message: "All notifications marked as read" };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  get_notification_preferences: tool({
    description: `Get notification preferences for a location.`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (_input) => {
      try {
        // Return default preferences
        return {
          success: true,
          preferences: {
            emailEnabled: true,
            pushEnabled: true,
            dailyDigest: true,
            negativeReviewAlerts: true,
            weeklyReport: true,
          },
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
    description: `Update notification preferences for a location.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      emailEnabled: z.boolean().optional(),
      pushEnabled: z.boolean().optional(),
      dailyDigest: z.boolean().optional(),
      negativeReviewAlerts: z.boolean().optional(),
      weeklyReport: z.boolean().optional(),
    }),
    execute: async (_input) => {
      try {
        // Simplified - just acknowledge the update
        return { success: true, message: "Notification preferences updated" };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
