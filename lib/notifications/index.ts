/**
 * NNH AI Studio - Notification System
 *
 * Proactive notifications via Dashboard (In-App) and Email
 * Respects user preferences and quiet hours
 */

import { db } from "@/lib/db";
import {
  notifications,
  notificationPreferences,
  profiles,
  locations,
  googleAccounts,
  type Notification,
  type NotificationPreference,
} from "@/lib/db/schema";
import { eq, and, desc, sql, isNull } from "drizzle-orm";
import { logError } from "@/lib/logger";

// Types
export type NotificationPriority =
  | "urgent"
  | "important"
  | "opportunity"
  | "info";
export type NotificationCategory =
  | "negative_review"
  | "positive_review"
  | "rating_change"
  | "review_surge"
  | "competitor_action"
  | "prediction_alert"
  | "anomaly_detected"
  | "action_required"
  | "system";

export interface SendNotificationInput {
  locationId: string;
  title: string;
  body: string;
  priority: NotificationPriority;
  category: NotificationCategory;
  actionUrl?: string;
  relatedReviewId?: string;
  relatedActionId?: string;
  metadata?: Record<string, unknown>;
}

export interface NotificationResult {
  success: boolean;
  notificationId?: string;
  sentVia: {
    inApp: boolean;
    email: boolean;
  };
  skippedReason?: string;
}

// ==========================================
// Preference Management
// ==========================================

/**
 * Get or create notification preferences for a user
 */
export async function getOrCreatePreferences(
  profileId: string,
  locationId?: string,
): Promise<NotificationPreference> {
  // Try to find existing preferences
  const conditions = [eq(notificationPreferences.profileId, profileId)];

  if (locationId !== undefined && locationId !== null && locationId !== "") {
    conditions.push(eq(notificationPreferences.locationId, locationId));
  } else {
    conditions.push(isNull(notificationPreferences.locationId));
  }

  const [existing] = await db
    .select()
    .from(notificationPreferences)
    .where(and(...conditions))
    .limit(1);

  if (existing !== undefined && existing !== null) {
    return existing;
  }

  // Create default preferences
  const [created] = await db
    .insert(notificationPreferences)
    .values({
      profileId,
      locationId: locationId ?? null,
    })
    .returning();

  return created;
}

/**
 * Update notification preferences
 */
export async function updatePreferences(
  profileId: string,
  updates: Partial<{
    inAppEnabled: boolean;
    emailEnabled: boolean;
    urgentEnabled: boolean;
    importantEnabled: boolean;
    opportunityEnabled: boolean;
    infoEnabled: boolean;
    quietHoursEnabled: boolean;
    quietHoursStart: string;
    quietHoursEnd: string;
    dailyDigestEnabled: boolean;
    dailyDigestTime: string;
  }>,
  locationId?: string,
): Promise<NotificationPreference> {
  const prefs = await getOrCreatePreferences(profileId, locationId);

  const [updated] = await db
    .update(notificationPreferences)
    .set({
      ...updates,
      updatedAt: new Date(),
    })
    .where(eq(notificationPreferences.id, prefs.id))
    .returning();

  return updated;
}

// ==========================================
// Notification Sending
// ==========================================

/**
 * Check if current time is within quiet hours
 */
function isQuietHours(prefs: NotificationPreference): boolean {
  if (!prefs.quietHoursEnabled) return false;

  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  const currentTime = currentHour * 60 + currentMinute;

  const [startHour, startMinute] = (prefs.quietHoursStart ?? "22:00")
    .split(":")
    .map(Number);
  const [endHour, endMinute] = (prefs.quietHoursEnd ?? "08:00")
    .split(":")
    .map(Number);

  const startTime = startHour * 60 + startMinute;
  const endTime = endHour * 60 + endMinute;

  // Handle overnight quiet hours (e.g., 22:00 - 08:00)
  if (startTime > endTime) {
    return currentTime >= startTime || currentTime < endTime;
  }

  return currentTime >= startTime && currentTime < endTime;
}

/**
 * Check if notification should be sent based on priority preferences
 */
function shouldSendForPriority(
  prefs: NotificationPreference,
  priority: NotificationPriority,
): boolean {
  switch (priority) {
    case "urgent":
      return prefs.urgentEnabled;
    case "important":
      return prefs.importantEnabled;
    case "opportunity":
      return prefs.opportunityEnabled;
    case "info":
      return prefs.infoEnabled;
    default:
      return false;
  }
}

/**
 * Get profile ID for a location
 */
async function getProfileIdForLocation(
  locationId: string,
): Promise<string | null> {
  const [result] = await db
    .select({ profileId: googleAccounts.profileId })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(eq(locations.id, locationId))
    .limit(1);

  return result?.profileId ?? null;
}

/**
 * Send a notification
 */
export async function sendNotification(
  input: SendNotificationInput,
): Promise<NotificationResult> {
  const {
    locationId,
    title,
    body,
    priority,
    category,
    actionUrl,
    relatedReviewId,
    relatedActionId,
    metadata,
  } = input;

  // Get profile ID for the location
  const profileId = await getProfileIdForLocation(locationId);

  if (profileId === undefined || profileId === null || profileId === "") {
    return {
      success: false,
      sentVia: { inApp: false, email: false },
      skippedReason: "No profile found for location",
    };
  }

  // Get user preferences
  const prefs = await getOrCreatePreferences(profileId, locationId);

  // Check if notification should be sent based on priority
  if (!shouldSendForPriority(prefs, priority)) {
    return {
      success: false,
      sentVia: { inApp: false, email: false },
      skippedReason: `User has disabled ${priority} notifications`,
    };
  }

  // Determine channels
  const sendInApp = prefs.inAppEnabled;
  const sendEmail = prefs.emailEnabled && !isQuietHours(prefs);

  // Create notification record
  const [notification] = await db
    .insert(notifications)
    .values({
      profileId,
      locationId,
      title,
      body,
      priority,
      category,
      actionUrl,
      relatedReviewId: relatedReviewId ?? null,
      relatedActionId: relatedActionId ?? null,
      sentViaInApp: sendInApp,
      sentViaEmail: false, // Will be updated after email is sent
      metadata,
    })
    .returning();

  // Send via In-App (just record, frontend will fetch)
  // The notification is already in the database, frontend polls or uses websocket

  // Send via Email if enabled
  if (sendEmail) {
    try {
      const { sendNotificationEmail } = await import("./channels/email");

      // Get user email
      const [profile] = await db
        .select({ email: profiles.email })
        .from(profiles)
        .where(eq(profiles.id, profileId))
        .limit(1);

      if (profile?.email) {
        await sendNotificationEmail({
          to: profile.email,
          notification: {
            title,
            body,
            priority,
            category,
            actionUrl,
          },
        });

        // Update notification record
        await db
          .update(notifications)
          .set({
            sentViaEmail: true,
            emailSentAt: new Date(),
          })
          .where(eq(notifications.id, notification.id));
      }
    } catch (error) {
      logError("[Notifications] Email send failed:", error);
      // Don't fail the whole notification, just log the error
    }
  }

  return {
    success: true,
    notificationId: notification.id,
    sentVia: {
      inApp: sendInApp,
      email: sendEmail,
    },
  };
}

// ==========================================
// Notification Retrieval
// ==========================================

/**
 * Get notifications for a user
 */
export async function getNotifications(
  profileId: string,
  options: {
    unreadOnly?: boolean;
    locationId?: string;
    limit?: number;
    offset?: number;
  } = {},
): Promise<{ notifications: Notification[]; unreadCount: number }> {
  const { unreadOnly = false, locationId, limit = 50, offset = 0 } = options;

  const conditions = [eq(notifications.profileId, profileId)];

  if (unreadOnly) {
    conditions.push(eq(notifications.isRead, false));
  }

  if (locationId !== undefined && locationId !== null && locationId !== "") {
    conditions.push(eq(notifications.locationId, locationId));
  }

  const results = await db
    .select()
    .from(notifications)
    .where(and(...conditions))
    .orderBy(desc(notifications.createdAt))
    .limit(limit)
    .offset(offset);

  // Get unread count
  const [countResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(
      and(
        eq(notifications.profileId, profileId),
        eq(notifications.isRead, false),
      ),
    );

  return {
    notifications: results,
    unreadCount: countResult?.count ?? 0,
  };
}

/**
 * Mark notification as read
 */
export async function markAsRead(notificationId: string): Promise<boolean> {
  await db
    .update(notifications)
    .set({
      isRead: true,
      readAt: new Date(),
    })
    .where(eq(notifications.id, notificationId));

  return true;
}

/**
 * Mark all notifications as read for a user
 */
export async function markAllAsRead(
  profileId: string,
  locationId?: string,
): Promise<number> {
  const conditions = [
    eq(notifications.profileId, profileId),
    eq(notifications.isRead, false),
  ];

  if (locationId !== undefined && locationId !== null && locationId !== "") {
    conditions.push(eq(notifications.locationId, locationId));
  }

  await db
    .update(notifications)
    .set({
      isRead: true,
      readAt: new Date(),
    })
    .where(and(...conditions));

  return 1; // Drizzle doesn't return count easily, return success
}

/**
 * Delete old notifications (cleanup)
 */
export async function deleteOldNotifications(
  daysOld: number = 30,
): Promise<number> {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - daysOld);

  await db
    .delete(notifications)
    .where(sql`${notifications.createdAt} < ${cutoff}`);

  return 1;
}

/**
 * Get unread count for a user
 */
export async function getUnreadCount(
  profileId: string,
  locationId?: string,
): Promise<number> {
  const conditions = [
    eq(notifications.profileId, profileId),
    eq(notifications.isRead, false),
  ];

  if (locationId !== undefined && locationId !== null && locationId !== "") {
    conditions.push(eq(notifications.locationId, locationId));
  }

  const [result] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(...conditions));

  return result?.count ?? 0;
}
