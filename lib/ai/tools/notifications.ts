// lib/ai/tools/notifications.ts
// Notification management tools

import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";

export const notificationTools = {
  /**
   * Tool 35: Get Notifications
   * Retrieve notifications for a location
   */
  get_notifications: tool({
    description: `Retrieve notifications for a location.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location ID"),
      unreadOnly: z
        .boolean()
        .default(false)
        .optional()
        .describe("Only return unread notifications"),
      limit: z
        .number()
        .min(1)
        .max(50)
        .default(20)
        .optional()
        .describe("Max notifications to return"),
    }),
    execute: async (input) => {
      const { locationId, unreadOnly = false, limit = 20 } = input;

      try {
        const conditions = [eq(notifications.locationId, locationId)];
        if (unreadOnly) {
          conditions.push(eq(notifications.isRead, false));
        }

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
        console.error("[get_notifications] Error:", error);
        return {
          success: false,
          message: `Failed to get notifications: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 36: Mark Notification Read
   * Mark a notification as read
   */
  mark_notification_read: tool({
    description: `Mark a notification as read.`,
    inputSchema: z.object({
      notificationId: z
        .string()
        .uuid()
        .describe("The notification ID to mark as read"),
    }),
    execute: async (input) => {
      const { notificationId } = input;

      try {
        await db
          .update(notifications)
          .set({ isRead: true, readAt: new Date() })
          .where(eq(notifications.id, notificationId));

        return {
          success: true,
          message: "Notification marked as read",
        };
      } catch (error) {
        console.error("[mark_notification_read] Error:", error);
        return {
          success: false,
          message: `Failed to mark notification as read: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 37: Mark All Notifications Read
   * Mark all notifications as read for a location
   */
  mark_all_notifications_read: tool({
    description: `Mark all notifications as read for a location.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location ID"),
    }),
    execute: async (input) => {
      const { locationId } = input;

      try {
        await db
          .update(notifications)
          .set({ isRead: true, readAt: new Date() })
          .where(
            and(
              eq(notifications.locationId, locationId),
              eq(notifications.isRead, false),
            ),
          );

        return {
          success: true,
          message: "All notifications marked as read",
        };
      } catch (error) {
        console.error("[mark_all_notifications_read] Error:", error);
        return {
          success: false,
          message: `Failed to mark notifications as read: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
