/**
 * NNH AI Studio - Notification Inngest Functions
 *
 * Background jobs for notifications:
 * 1. Process notification - Send via channels
 * 2. Daily digest - Morning summary email
 */

import { inngest } from "../client";
import { db } from "@/lib/db";
import { notifications, notificationPreferences, profiles, locations, googleAccounts } from "@/lib/db/schema";
import { eq, and, gte, desc, sql } from "drizzle-orm";
import {
  sendNotification,
  getOrCreatePreferences,
  type NotificationPriority,
  type NotificationCategory,
} from "@/lib/notifications";
import { sendDigestEmail, isEmailConfigured } from "@/lib/notifications/channels/email";

/**
 * Process Notification
 * Triggered when a notification needs to be sent
 */
export const processNotification = inngest.createFunction(
  {
    id: "process-notification",
    name: "Notifications: Process & Send",
    concurrency: {
      limit: 10,
    },
    retries: 2,
  },
  { event: "app/notification.send" },
  async ({ event, step }) => {
    const { locationId, title, body, priority, category, actionUrl, metadata } = event.data;

    const result = await step.run("send-notification", async () => {
      return sendNotification({
        locationId,
        title,
        body,
        priority: priority as NotificationPriority,
        category: category as NotificationCategory,
        actionUrl,
        metadata,
      });
    });

    return {
      status: result.success ? "success" : "skipped",
      notificationId: result.notificationId,
      sentVia: result.sentVia,
      skippedReason: result.skippedReason,
    };
  }
);

/**
 * Daily Digest Scheduler
 * Runs daily at 9 AM to send digest emails
 */
export const dailyDigestScheduler = inngest.createFunction(
  {
    id: "daily-digest-scheduler",
    name: "Notifications: Daily Digest (9 AM)",
  },
  { cron: "0 9 * * *" }, // 9 AM daily
  async ({ step }) => {
    // Check if email is configured
    if (!isEmailConfigured()) {
      return {
        status: "skipped",
        message: "Email not configured",
      };
    }

    // Get all users with daily digest enabled
    const usersWithDigest = await step.run("get-users", async () => {
      return db
        .select({
          profileId: notificationPreferences.profileId,
          locationId: notificationPreferences.locationId,
        })
        .from(notificationPreferences)
        .where(eq(notificationPreferences.dailyDigestEnabled, true))
        .groupBy(notificationPreferences.profileId, notificationPreferences.locationId);
    });

    if (usersWithDigest.length === 0) {
      return {
        status: "no_users",
        message: "No users have daily digest enabled",
      };
    }

    // Fan out to send digests
    const events = usersWithDigest.map((user) => ({
      name: "app/notification.send_digest" as const,
      data: {
        profileId: user.profileId,
        locationId: user.locationId ?? undefined,
      },
    }));

    await step.sendEvent("fan-out-digests", events);

    return {
      status: "scheduled",
      usersCount: usersWithDigest.length,
    };
  }
);

/**
 * Send Daily Digest to a user
 */
export const sendDailyDigest = inngest.createFunction(
  {
    id: "send-daily-digest",
    name: "Notifications: Send Digest",
    concurrency: {
      limit: 5,
    },
  },
  { event: "app/notification.send_digest" },
  async ({ event, step }) => {
    const { profileId, locationId } = event.data;

    // Get user email
    const profile = await step.run("get-profile", async () => {
      const [p] = await db
        .select({ email: profiles.email, fullName: profiles.fullName })
        .from(profiles)
        .where(eq(profiles.id, profileId))
        .limit(1);
      return p;
    });

    if (!profile?.email) {
      return { status: "error", message: "User email not found" };
    }

    // Get location name
    let locationName = "All Locations";
    if (locationId) {
      const location = await step.run("get-location", async () => {
        const [l] = await db
          .select({ name: locations.locationName })
          .from(locations)
          .where(eq(locations.id, locationId))
          .limit(1);
        return l;
      });
      locationName = location?.name ?? locationName;
    }

    // Get yesterday's notifications
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);

    const recentNotifications = await step.run("get-notifications", async () => {
      const conditions = [
        eq(notifications.profileId, profileId),
        gte(notifications.createdAt, yesterday),
      ];

      if (locationId) {
        conditions.push(eq(notifications.locationId, locationId));
      }

      return db
        .select()
        .from(notifications)
        .where(and(...conditions))
        .orderBy(desc(notifications.createdAt))
        .limit(50);
    });

    if (recentNotifications.length === 0) {
      return { status: "skipped", message: "No notifications to digest" };
    }

    // Build summary
    const summary = {
      urgentCount: recentNotifications.filter((n) => n.priority === "urgent").length,
      importantCount: recentNotifications.filter((n) => n.priority === "important").length,
      opportunityCount: recentNotifications.filter((n) => n.priority === "opportunity").length,
      highlights: recentNotifications.slice(0, 5).map((n) => ({
        title: n.title,
        body: n.body,
        actionUrl: n.actionUrl ?? undefined,
      })),
    };

    // Send digest email
    const sent = await step.run("send-email", async () => {
      return sendDigestEmail({
        to: profile.email,
        userName: profile.fullName ?? undefined,
        locationName,
        summary,
      });
    });

    return {
      status: sent ? "success" : "failed",
      notificationCount: recentNotifications.length,
      summary: {
        urgent: summary.urgentCount,
        important: summary.importantCount,
        opportunity: summary.opportunityCount,
      },
    };
  }
);

/**
 * Cleanup old notifications
 * Runs weekly to delete notifications older than 30 days
 */
export const cleanupOldNotifications = inngest.createFunction(
  {
    id: "cleanup-old-notifications",
    name: "Notifications: Weekly Cleanup",
  },
  { cron: "0 3 * * 0" }, // Sundays at 3 AM
  async ({ step }) => {
    const result = await step.run("cleanup", async () => {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - 30);

      await db
        .delete(notifications)
        .where(sql`${notifications.createdAt} < ${cutoff}`);

      return { cleaned: true };
    });

    return {
      status: "success",
      message: "Old notifications cleaned up",
    };
  }
);
