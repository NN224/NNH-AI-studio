"use server";

/**
 * Dashboard Bridge - Server Actions
 *
 * This file bridges the Service Layer with the UI Components.
 * Overview approve actions moved to app/actions/overview.ts.
 */

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { revalidatePath } from "next/cache";

// Services
import { getLocationPreferences } from "@/lib/services/ai-learning-service";
import {
  getNotificationSettings,
  updateNotificationSettings,
} from "@/lib/services/notification-service";
import { logError, logger } from "@/lib/logger";

// ============================================================================
// AI Learning Actions
// ============================================================================

/**
 * Get AI learning stats
 *
 * Returns location preferences and learning progress.
 * Now uses business_memory system (location-based).
 */
export const getAILearningStatsAction = createSafeAction(
  z.object({ locationId: z.string().uuid().optional() }),
  async (input, ctx) => {
    try {
      // If locationId provided, get stats for that location
      // Otherwise, get aggregate stats (via overview.ts getAiLearningStats)
      if ((input.locationId ?? "").trim() !== "") {
        const locId = input.locationId as string;
        // Verify ownership before fetching preferences
        const isOwner = await ctx.helpers.verifyLocationOwnership(locId);
        if ((isOwner ?? false) !== true) {
          logger.warn({
            action: "getAILearningStatsAction",
            message: "Denied location access",
            locationId: input.locationId,
            userId: ctx.user?.id,
          });
          // Return empty stats if user doesn't own the location
          return {
            totalEdits: 0,
            accuracyScore: 0,
            preferences: [],
          };
        }
        const preferences = await getLocationPreferences(locId);

        const totalEdits = preferences.reduce(
          (sum, p) => sum + (p.usageCount ?? 0),
          0,
        );
        const avgConfidence =
          preferences.length === 0
            ? 0
            : preferences.reduce((sum, p) => sum + p.confidence, 0) /
              preferences.length;

        return {
          totalEdits,
          accuracyScore: Math.round(avgConfidence * 100),
          preferences: preferences.slice(0, 5).map((p) => ({
            type: p.type,
            value: p.value,
            confidence: p.confidence,
          })),
        };
      }

      // Fallback: return empty stats for now
      // Full user-level aggregation is available via getAiLearningStats in overview.ts
      return {
        totalEdits: 0,
        accuracyScore: 0,
        preferences: [],
      };
    } catch (error) {
      logError("[Dashboard Bridge] Get AI stats error:", error);
      throw error;
    }
  },
);

// ============================================================================
// Notification Actions
// ============================================================================

/**
 * Get notification settings
 */
export const getNotificationSettingsAction = createSafeAction(
  z.object({}),
  async (_, ctx) => {
    const { user } = ctx;

    try {
      const result = await getNotificationSettings(user.id);

      if (result.success !== true) {
        throw new Error(
          (result.error ?? "").trim() !== ""
            ? (result.error as string)
            : "Failed to get settings",
        );
      }

      return result.data;
    } catch (error) {
      logError("[Dashboard Bridge] Get notification settings error:", error);
      throw error;
    }
  },
);

/**
 * Update notification settings
 */
const updateNotificationSettingsSchema = z.object({
  urgentReviews: z.array(z.enum(["push", "email", "in-app"])).optional(),
  newReviews: z.array(z.enum(["push", "email", "in-app"])).optional(),
  dailyDigest: z.boolean().optional(),
  digestTime: z.string().optional(),
  weeklyReport: z.boolean().optional(),
});

export const updateNotificationSettingsAction = createSafeAction(
  updateNotificationSettingsSchema,
  async (input, ctx) => {
    const { user } = ctx;

    try {
      const result = await updateNotificationSettings({
        userId: user.id,
        ...input,
      });

      if (result.success !== true) {
        throw new Error(
          (result.error ?? "").trim() !== ""
            ? (result.error as string)
            : "Failed to update settings",
        );
      }

      revalidatePath("/dashboard/settings");

      return result.data;
    } catch (error) {
      logError("[Dashboard Bridge] Update notification settings error:", error);
      throw error;
    }
  },
);
