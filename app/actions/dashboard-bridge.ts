"use server";

/**
 * Dashboard Bridge - Server Actions
 *
 * This file bridges the Service Layer with the UI Components.
 * All actions here are thin wrappers around services with authentication.
 */

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { revalidatePath } from "next/cache";
import { reviewDrafts, suggestedPosts } from "@/lib/db/schema";
import { eq, inArray } from "drizzle-orm";

// Services
import { generateDailyBrief } from "@/lib/services/daily-brief-service";
import {
  getLocationPreferences,
  learnFromEdit,
} from "@/lib/services/ai-learning-service";
import {
  getNotificationSettings,
  updateNotificationSettings,
} from "@/lib/services/notification-service";

// ============================================================================
// Schemas
// ============================================================================

const getDailyBriefSchema = z.object({
  locationId: z.string().uuid(),
});

const approveDraftSchema = z.object({
  draftId: z.string().uuid(),
});

const approveAllDraftsSchema = z.object({
  locationId: z.string().uuid(),
  draftIds: z.array(z.string().uuid()),
});

const approvePostSchema = z.object({
  postId: z.string().uuid(),
});

const editDraftSchema = z.object({
  draftId: z.string().uuid(),
  originalDraft: z.string(),
  editedDraft: z.string(),
  reviewId: z.string().uuid(),
});

// ============================================================================
// Daily Brief Actions
// ============================================================================

/**
 * Get Daily Brief for a location
 *
 * Triggers on-demand generation if no data exists,
 * otherwise returns cached data.
 */
export const getDailyBriefAction = createSafeAction(
  getDailyBriefSchema,
  async (input, ctx) => {
    const { user } = ctx;

    try {
      // 1. Verify ownership
      const isOwner = await ctx.helpers.verifyLocationOwnership(
        input.locationId,
      );
      if (!isOwner) {
        throw new Error("Location not found or access denied");
      }

      // 2. Check if data already exists
      const [existingDrafts] = await ctx.db
        .select({ count: ctx.db.$count(reviewDrafts) })
        .from(reviewDrafts)
        .where(eq(reviewDrafts.locationId, input.locationId));

      const [existingPosts] = await ctx.db
        .select({ count: ctx.db.$count(suggestedPosts) })
        .from(suggestedPosts)
        .where(eq(suggestedPosts.locationId, input.locationId));

      // If no data, trigger generation (use Number() to handle BigInt from some DBs)
      if (
        Number(existingDrafts.count) === 0 &&
        Number(existingPosts.count) === 0
      ) {
        console.warn("[Dashboard Bridge] No data found, triggering generation");
        const result = await generateDailyBrief({
          locationId: input.locationId,
          userId: user.id,
        });

        if (!result.success) {
          throw new Error(result.error || "Failed to generate daily brief");
        }
      }

      // 3. Fetch all pending data
      const drafts = await ctx.db
        .select()
        .from(reviewDrafts)
        .where(eq(reviewDrafts.locationId, input.locationId));

      const posts = await ctx.db
        .select()
        .from(suggestedPosts)
        .where(eq(suggestedPosts.locationId, input.locationId));

      return {
        drafts,
        posts,
        stats: {
          totalDrafts: drafts.length,
          pendingDrafts: drafts.filter((d) => d.status === "pending").length,
          totalPosts: posts.length,
          pendingPosts: posts.filter((p) => p.status === "pending").length,
        },
      };
    } catch (error) {
      console.error("[Dashboard Bridge] Error:", error);
      throw error;
    }
  },
);

/**
 * Approve a single draft
 *
 * Marks the draft as approved and triggers actual posting to Google.
 */
export const approveDraftAction = createSafeAction(
  approveDraftSchema,
  async (input, ctx) => {
    try {
      // 1. Get draft
      const [draft] = await ctx.db
        .select()
        .from(reviewDrafts)
        .where(eq(reviewDrafts.id, input.draftId))
        .limit(1);

      if (!draft) {
        throw new Error("Draft not found");
      }

      // 2. Verify ownership
      const isOwner = await ctx.helpers.verifyLocationOwnership(
        draft.locationId,
      );
      if (!isOwner) {
        throw new Error("Access denied");
      }

      // 3. Update status to approved
      await ctx.db
        .update(reviewDrafts)
        .set({
          status: "approved",
          updatedAt: new Date(),
        })
        .where(eq(reviewDrafts.id, input.draftId));

      // 4. TODO: Send to Inngest for actual posting to Google
      // await inngest.send({
      //   name: "review/reply.post",
      //   data: { draftId: input.draftId }
      // });

      // 5. Revalidate
      revalidatePath(`/dashboard/locations/${draft.locationId}`);

      return {
        success: true,
        draftId: input.draftId,
      };
    } catch (error) {
      console.error("[Dashboard Bridge] Approve draft error:", error);
      throw error;
    }
  },
);

/**
 * Approve all drafts at once (Batch Approval)
 *
 * High-confidence drafts for quick approval.
 */
export const approveAllDraftsAction = createSafeAction(
  approveAllDraftsSchema,
  async (input, ctx) => {
    try {
      // 1. Verify ownership
      const isOwner = await ctx.helpers.verifyLocationOwnership(
        input.locationId,
      );
      if (!isOwner) {
        throw new Error("Access denied");
      }

      // 2. Update all drafts in a single query (more efficient than N queries)
      await ctx.db
        .update(reviewDrafts)
        .set({
          status: "approved",
          updatedAt: new Date(),
        })
        .where(inArray(reviewDrafts.id, input.draftIds));

      // 3. TODO: Send batch to Inngest
      // await inngest.send({
      //   name: "review/reply.post_batch",
      //   data: { draftIds: input.draftIds }
      // });

      // 4. Revalidate
      revalidatePath(`/dashboard/locations/${input.locationId}`);

      return {
        success: true,
        approvedCount: input.draftIds.length,
      };
    } catch (error) {
      console.error("[Dashboard Bridge] Approve all drafts error:", error);
      throw error;
    }
  },
);

/**
 * Approve a post suggestion
 */
export const approvePostAction = createSafeAction(
  approvePostSchema,
  async (input, ctx) => {
    try {
      // 1. Get post
      const [post] = await ctx.db
        .select()
        .from(suggestedPosts)
        .where(eq(suggestedPosts.id, input.postId))
        .limit(1);

      if (!post) {
        throw new Error("Post not found");
      }

      // 2. Verify ownership
      const isOwner = await ctx.helpers.verifyLocationOwnership(
        post.locationId,
      );
      if (!isOwner) {
        throw new Error("Access denied");
      }

      // 3. Update status
      await ctx.db
        .update(suggestedPosts)
        .set({
          status: "approved",
          updatedAt: new Date(),
        })
        .where(eq(suggestedPosts.id, input.postId));

      // 4. TODO: Send to Inngest for posting
      // await inngest.send({
      //   name: "post/create",
      //   data: { postId: input.postId }
      // });

      // 5. Revalidate
      revalidatePath(`/dashboard/locations/${post.locationId}`);

      return {
        success: true,
        postId: input.postId,
      };
    } catch (error) {
      console.error("[Dashboard Bridge] Approve post error:", error);
      throw error;
    }
  },
);

// ============================================================================
// AI Learning Actions
// ============================================================================

/**
 * Learn from user edit
 *
 * When user edits a draft, analyze the changes and update preferences.
 * Now stores preferences per-location in business_memory.
 */
export const learnFromEditAction = createSafeAction(
  editDraftSchema,
  async (input, ctx) => {
    try {
      // Get locationId from the draft
      const [draft] = await ctx.db
        .select({ locationId: reviewDrafts.locationId })
        .from(reviewDrafts)
        .where(eq(reviewDrafts.id, input.draftId))
        .limit(1);

      if (!draft?.locationId) {
        throw new Error("Draft not found or missing locationId");
      }

      // Call service with locationId
      const result = await learnFromEdit({
        locationId: draft.locationId,
        originalDraft: input.originalDraft,
        editedDraft: input.editedDraft,
        reviewId: input.reviewId,
      });

      if (!result.success) {
        throw new Error(result.error || "Failed to learn from edit");
      }

      // Update draft status
      await ctx.db
        .update(reviewDrafts)
        .set({
          status: "edited",
          draftReply: input.editedDraft,
          updatedAt: new Date(),
        })
        .where(eq(reviewDrafts.id, input.draftId));

      return {
        success: true,
        ...result.data,
      };
    } catch (error) {
      console.error("[Dashboard Bridge] Learn from edit error:", error);
      throw error;
    }
  },
);

/**
 * Get AI learning stats
 *
 * Returns location preferences and learning progress.
 * Now uses business_memory system (location-based).
 */
export const getAILearningStatsAction = createSafeAction(
  z.object({ locationId: z.string().uuid().optional() }),
  async (input, ctx) => {
    const { user, db: dbClient } = ctx;

    try {
      // If locationId provided, get stats for that location
      // Otherwise, get aggregate stats (via overview.ts getAiLearningStats)
      if (input.locationId) {
        // Verify ownership before fetching preferences
        if (!(await ctx.helpers.verifyLocationOwnership(input.locationId))) {
          // Return empty stats if user doesn't own the location
          return {
            totalEdits: 0,
            accuracyScore: 0,
            preferences: [],
          };
        }
        const preferences = await getLocationPreferences(input.locationId);

        const totalEdits = preferences.reduce(
          (sum, p) => sum + (p.usageCount || 0),
          0,
        );
        const avgConfidence =
          preferences.reduce((sum, p) => sum + p.confidence, 0) /
            (preferences.length || 1) || 0;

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
      console.error("[Dashboard Bridge] Get AI stats error:", error);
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

      if (!result.success) {
        throw new Error(result.error || "Failed to get settings");
      }

      return result.data;
    } catch (error) {
      console.error(
        "[Dashboard Bridge] Get notification settings error:",
        error,
      );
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

      if (!result.success) {
        throw new Error(result.error || "Failed to update settings");
      }

      revalidatePath("/dashboard/settings");

      return result.data;
    } catch (error) {
      console.error(
        "[Dashboard Bridge] Update notification settings error:",
        error,
      );
      throw error;
    }
  },
);
