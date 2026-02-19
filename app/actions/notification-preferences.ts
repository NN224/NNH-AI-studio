// app/actions/notification-preferences.ts
"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { getOrCreatePreferences, updatePreferences } from "@/lib/notifications";

// ============================================================================
// Zod Schemas
// ============================================================================

const getPreferencesSchema = z.object({
  locationId: z.string().uuid().optional(),
});

const updatePreferencesSchema = z.object({
  locationId: z.string().uuid().optional(),
  inAppEnabled: z.boolean().optional(),
  emailEnabled: z.boolean().optional(),
  urgentEnabled: z.boolean().optional(),
  importantEnabled: z.boolean().optional(),
  opportunityEnabled: z.boolean().optional(),
  infoEnabled: z.boolean().optional(),
  quietHoursEnabled: z.boolean().optional(),
  quietHoursStart: z.string().optional(),
  quietHoursEnd: z.string().optional(),
  dailyDigestEnabled: z.boolean().optional(),
  dailyDigestTime: z.string().optional(),
});

// ============================================================================
// Safe Actions
// ============================================================================

/**
 * Get notification preferences for the current user
 */
export const getNotificationPreferencesAction = createSafeAction(
  getPreferencesSchema,
  async (input, ctx) => {
    const { user } = ctx;

    // If locationId is provided, verify user owns it
    if ((input.locationId ?? "").trim() !== "") {
      const locId = input.locationId as string;
      const isOwner = await ctx.helpers.verifyLocationOwnership(locId);
      if (!isOwner) {
        throw new Error("Unauthorized: You don't have access to this location");
      }
    }

    const prefs = await getOrCreatePreferences(user.id, input.locationId);

    return {
      preferences: {
        id: prefs.id,
        channels: {
          inApp: prefs.inAppEnabled,
          email: prefs.emailEnabled,
        },
        priorities: {
          urgent: prefs.urgentEnabled,
          important: prefs.importantEnabled,
          opportunity: prefs.opportunityEnabled,
          info: prefs.infoEnabled,
        },
        quietHours: {
          enabled: prefs.quietHoursEnabled,
          start: prefs.quietHoursStart,
          end: prefs.quietHoursEnd,
        },
        dailyDigest: {
          enabled: prefs.dailyDigestEnabled,
          time: prefs.dailyDigestTime,
        },
        locationId: prefs.locationId,
      },
    };
  },
);

/**
 * Update notification preferences for the current user
 */
export const updateNotificationPreferencesAction = createSafeAction(
  updatePreferencesSchema,
  async (input, ctx) => {
    const { user } = ctx;
    const { locationId } = input;

    // If locationId is provided, verify user owns it
    if ((locationId ?? "").trim() !== "") {
      const locId = locationId as string;
      const isOwner = await ctx.helpers.verifyLocationOwnership(locId);
      if (!isOwner) {
        throw new Error("Unauthorized: You don't have access to this location");
      }
    }

    // Build updates object with only defined values
    const updateData: Record<string, boolean | string | undefined> = {};

    if (input.inAppEnabled !== undefined)
      updateData.inAppEnabled = input.inAppEnabled;
    if (input.emailEnabled !== undefined)
      updateData.emailEnabled = input.emailEnabled;
    if (input.urgentEnabled !== undefined)
      updateData.urgentEnabled = input.urgentEnabled;
    if (input.importantEnabled !== undefined)
      updateData.importantEnabled = input.importantEnabled;
    if (input.opportunityEnabled !== undefined)
      updateData.opportunityEnabled = input.opportunityEnabled;
    if (input.infoEnabled !== undefined)
      updateData.infoEnabled = input.infoEnabled;
    if (input.quietHoursEnabled !== undefined)
      updateData.quietHoursEnabled = input.quietHoursEnabled;
    if (input.quietHoursStart !== undefined)
      updateData.quietHoursStart = input.quietHoursStart;
    if (input.quietHoursEnd !== undefined)
      updateData.quietHoursEnd = input.quietHoursEnd;
    if (input.dailyDigestEnabled !== undefined)
      updateData.dailyDigestEnabled = input.dailyDigestEnabled;
    if (input.dailyDigestTime !== undefined)
      updateData.dailyDigestTime = input.dailyDigestTime;

    const updated = await updatePreferences(user.id, updateData, locationId);

    return {
      preferences: {
        id: updated.id,
        channels: {
          inApp: updated.inAppEnabled,
          email: updated.emailEnabled,
        },
        priorities: {
          urgent: updated.urgentEnabled,
          important: updated.importantEnabled,
          opportunity: updated.opportunityEnabled,
          info: updated.infoEnabled,
        },
        quietHours: {
          enabled: updated.quietHoursEnabled,
          start: updated.quietHoursStart,
          end: updated.quietHoursEnd,
        },
        dailyDigest: {
          enabled: updated.dailyDigestEnabled,
          time: updated.dailyDigestTime,
        },
      },
      message: "Preferences updated successfully",
    };
  },
);
