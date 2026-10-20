// app/actions/auto-reply.ts
"use server";

import { eq, and, or, gte, count, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { locations, reviews, agentActions } from "@/lib/db/schema";
import { normalizeAutoReplyFlags } from "@/lib/reviews/auto-reply-settings";
import { createSafeAction } from "@/lib/safe-action";
import { assertFeature } from "@/lib/billing-gate";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// AUTO-REPLY PREFERENCES (Autonomous Agent Settings)
// Updates autonomousEnabled + autonomousSettings on the locations table
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const updateAutoReplySchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  enabled: z.boolean(),
  autoReplyPositive: z.boolean(),
  autoReplyNegative: z.boolean(),
});

/**
 * Update Auto-Reply Preferences
 *
 * Updates the `autonomousEnabled` flag and `autonomousSettings`
 * (autoReplyPositive / autoReplyNegative) on the locations table.
 *
 * These fields control whether the Inngest handler (`handleNewReview`)
 * auto-generates and posts replies for new reviews.
 */
export const updateAutoReplyPreferences = createSafeAction(
  updateAutoReplySchema,
  async (input, ctx) => {
    const { db, helpers, user } = ctx;

    // Verify ownership
    if ((await helpers.verifyLocationOwnership(input.locationId)) !== true) {
      throw new Error(
        "Location not found or you don't have permission to modify it.",
      );
    }

    // Enforce subscription plan feature gate when enabling auto-reply
    if (input.enabled) {
      await assertFeature(user.id, "autoReply");
    }

    // Get current autonomous settings to preserve other fields
    const [location] = await db
      .select({ autonomousSettings: locations.autonomousSettings })
      .from(locations)
      .where(eq(locations.id, input.locationId))
      .limit(1);

    if (location === undefined || location === null) {
      throw new Error("Location not found");
    }

    const currentSettings = location.autonomousSettings ?? {
      monitorRatings: false,
      createTickets: false,
      notifyOnAnomaly: false,
      maxActionsPerDay: 50,
      requireApprovalFor: ["negative_reply"],
    };

    const normalizedFlags = normalizeAutoReplyFlags({
      enabled: input.enabled,
      settings: {
        autoReplyPositive: input.autoReplyPositive,
        autoReplyNegative: input.autoReplyNegative,
      },
    });

    // Update only the auto-reply related fields
    const updatedSettings = {
      ...currentSettings,
      autoReplyPositive: normalizedFlags.autoReplyPositive,
      autoReplyNegative: normalizedFlags.autoReplyNegative,
    };

    await db
      .update(locations)
      .set({
        autonomousEnabled: input.enabled,
        autonomousSettings: updatedSettings,
        updatedAt: new Date(),
      })
      .where(eq(locations.id, input.locationId));

    revalidatePath(`/dashboard/locations/${input.locationId}/reviews`);

    return {
      success: true,
      enabled: input.enabled,
      autoReplyPositive: normalizedFlags.autoReplyPositive,
      autoReplyNegative: normalizedFlags.autoReplyNegative,
    };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET AUTO-REPLY PREFERENCES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const getAutoReplySchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

export const getAutoReplyPreferences = createSafeAction(
  getAutoReplySchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;

    if ((await helpers.verifyLocationOwnership(input.locationId)) !== true) {
      throw new Error(
        "Location not found or you don't have permission to view it.",
      );
    }

    const [location] = await db
      .select({
        autonomousEnabled: locations.autonomousEnabled,
        autonomousSettings: locations.autonomousSettings,
      })
      .from(locations)
      .where(eq(locations.id, input.locationId))
      .limit(1);

    if (location === undefined || location === null) {
      throw new Error("Location not found");
    }

    const settings = normalizeAutoReplyFlags({
      enabled: location.autonomousEnabled,
      settings: location.autonomousSettings,
    });

    return {
      autonomousEnabled: location.autonomousEnabled,
      autoReplyPositive: settings.autoReplyPositive,
      autoReplyNegative: settings.autoReplyNegative,
    };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET UNREPLIED REVIEWS FOR AUTO-REPLY
// Returns unreplied reviews matching the auto-reply scope
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const getUnrepliedReviewsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  scope: z.enum(["all", "positive_only", "negative_only"]),
});

/**
 * Get Unreplied Reviews for Auto-Reply
 *
 * Returns the count and IDs of unreplied reviews matching the scope.
 * Used when enabling auto-reply to offer batch processing of existing reviews.
 */
export const getUnrepliedReviewsForAutoReply = createSafeAction(
  getUnrepliedReviewsSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;

    if ((await helpers.verifyLocationOwnership(input.locationId)) !== true) {
      throw new Error(
        "Location not found or you don't have permission to view it.",
      );
    }

    // Build rating filter based on scope
    const ratingFilter =
      input.scope === "positive_only"
        ? or(eq(reviews.starRating, 4), eq(reviews.starRating, 5))
        : input.scope === "negative_only"
          ? or(
              eq(reviews.starRating, 1),
              eq(reviews.starRating, 2),
              eq(reviews.starRating, 3),
            )
          : undefined; // "all" - no rating filter

    // Get unreplied reviews matching scope and skip reviews that already have
    // a saved draft reply pending approval.
    const conditions = [
      eq(reviews.locationId, input.locationId),
      eq(reviews.isReplied, false),
      or(isNull(reviews.reply), eq(reviews.reply, "")),
    ];

    if (ratingFilter !== undefined) {
      conditions.push(ratingFilter);
    }

    const whereClause = and(...conditions);

    const [[countsResult], unrepliedReviews] = await Promise.all([
      db
        .select({
          totalCount: count(),
          positiveCount: sql<number>`count(*) filter (where ${reviews.starRating} >= 4)`,
          negativeCount: sql<number>`count(*) filter (where ${reviews.starRating} <= 3)`,
        })
        .from(reviews)
        .where(whereClause),
      db
        .select({
          id: reviews.id,
        })
        .from(reviews)
        .where(whereClause)
        .limit(100),
    ]);

    return {
      count: Number(countsResult?.totalCount ?? 0),
      reviewIds: unrepliedReviews.map((r) => r.id),
      positiveCount: Number(countsResult?.positiveCount ?? 0),
      negativeCount: Number(countsResult?.negativeCount ?? 0),
    };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET AUTO-REPLY STATS
// Returns stats about auto-replies: sent today, pending approval
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const getAutoReplyStatsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

/**
 * Get Auto-Reply Stats
 *
 * Returns the number of auto-replies sent today and pending approval.
 * Used to display activity stats in the auto-reply settings panel.
 */
export const getAutoReplyStatsAction = createSafeAction(
  getAutoReplyStatsSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;

    if ((await helpers.verifyLocationOwnership(input.locationId)) !== true) {
      throw new Error(
        "Location not found or you don't have permission to view it.",
      );
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Count auto-replies executed today
    const [todayStats] = await db
      .select({ count: count() })
      .from(agentActions)
      .where(
        and(
          eq(agentActions.locationId, input.locationId),
          eq(agentActions.actionType, "reply_to_review"),
          eq(agentActions.status, "executed"),
          gte(agentActions.executedAt, today),
        ),
      );

    // Count pending approvals
    const [pendingStats] = await db
      .select({ count: count() })
      .from(agentActions)
      .where(
        and(
          eq(agentActions.locationId, input.locationId),
          eq(agentActions.actionType, "reply_to_review"),
          eq(agentActions.status, "pending_approval"),
        ),
      );

    return {
      repliesSentToday: Number(todayStats?.count ?? 0),
      pendingApproval: Number(pendingStats?.count ?? 0),
    };
  },
);
