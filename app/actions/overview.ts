// app/actions/overview.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq, and, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { z } from "zod";
import {
  reviewDrafts,
  suggestedPosts,
  locations,
  googleAccounts,
} from "@/lib/db/schema";
import type * as schema from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";

// ==================== ZOD SCHEMAS ====================

const approveReviewDraftSchema = z.object({
  draftId: z.string().uuid("Invalid draft ID"),
});

const rejectReviewDraftSchema = z.object({
  draftId: z.string().uuid("Invalid draft ID"),
  reason: z.string().optional(),
});

const batchApproveReviewDraftsSchema = z.object({
  draftIds: z
    .array(z.string().uuid("Invalid draft ID"))
    .min(1, "At least one draft ID required"),
});

const approveSuggestedPostSchema = z.object({
  postId: z.string().uuid("Invalid post ID"),
});

const rejectSuggestedPostSchema = z.object({
  postId: z.string().uuid("Invalid post ID"),
  reason: z.string().optional(),
});

const updateReviewDraftSchema = z.object({
  draftId: z.string().uuid("Invalid draft ID"),
  draftReply: z
    .string()
    .min(1, "Reply cannot be empty")
    .max(4096, "Reply is too long (max 4096 characters)"),
});

// ==================== HELPER FUNCTIONS ====================

/**
 * Verify user owns the review draft through ownership chain:
 * reviewDraft → location → googleAccount → profile
 */
async function verifyDraftOwnership(
  db: PostgresJsDatabase<typeof schema>,
  userId: string,
  draftId: string,
): Promise<{ isOwner: boolean; locationId?: string }> {
  const result = await db
    .select({
      locationId: reviewDrafts.locationId,
    })
    .from(reviewDrafts)
    .innerJoin(locations, eq(reviewDrafts.locationId, locations.id))
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(eq(reviewDrafts.id, draftId), eq(googleAccounts.profileId, userId)),
    )
    .limit(1);

  if (result.length === 0) {
    return { isOwner: false };
  }

  return { isOwner: true, locationId: result[0].locationId };
}

/**
 * Verify user owns the suggested post through ownership chain:
 * suggestedPost → location → googleAccount → profile
 */
async function verifyPostOwnership(
  db: PostgresJsDatabase<typeof schema>,
  userId: string,
  postId: string,
): Promise<{ isOwner: boolean; locationId?: string }> {
  const result = await db
    .select({
      locationId: suggestedPosts.locationId,
    })
    .from(suggestedPosts)
    .innerJoin(locations, eq(suggestedPosts.locationId, locations.id))
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(eq(suggestedPosts.id, postId), eq(googleAccounts.profileId, userId)),
    )
    .limit(1);

  if (result.length === 0) {
    return { isOwner: false };
  }

  return { isOwner: true, locationId: result[0].locationId };
}

// ==================== SAFE ACTIONS ====================

/**
 * Approve a review draft
 *
 * Changes status from 'pending' to 'approved'.
 * NOTE: This does NOT post to Google - it only marks the draft as approved in our DB.
 * The actual posting to Google should be handled separately (e.g., via a button or scheduled job).
 *
 * @example
 * ```tsx
 * const result = await approveReviewDraft({ draftId: "uuid" });
 * if (result.success) {
 *   toast.success("Draft approved!");
 * }
 * ```
 */
export const approveReviewDraft = createSafeAction(
  approveReviewDraftSchema,
  async (input, ctx) => {
    const { user, db, requestId } = ctx;

    console.warn("✅ [Approve Draft] Starting", {
      requestId,
      userId: user.id,
      draftId: input.draftId,
    });

    try {
      // 1. Verify ownership
      const { isOwner, locationId } = await verifyDraftOwnership(
        db,
        user.id,
        input.draftId,
      );

      if (!isOwner) {
        throw new Error("Draft not found or permission denied");
      }

      // 2. Update draft status to 'approved'
      const [updatedDraft] = await db
        .update(reviewDrafts)
        .set({
          status: "approved",
          updatedAt: new Date(),
        })
        .where(eq(reviewDrafts.id, input.draftId))
        .returning();

      if (!updatedDraft) {
        throw new Error("Failed to update draft");
      }

      // 3. Revalidate the location-specific page cache
      if (locationId) {
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath(`/dashboard/locations/${locationId}/reviews`);
      }

      console.warn("✅ [Approve Draft] Success", {
        requestId,
        draftId: input.draftId,
      });

      return {
        success: true,
        data: {
          draftId: updatedDraft.id,
          status: updatedDraft.status,
        },
      };
    } catch (error) {
      console.error("❌ [Approve Draft] Error", {
        requestId,
        error: error instanceof Error ? error.message : String(error),
      });

      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to approve draft",
      };
    }
  },
);

/**
 * Reject a review draft
 *
 * Changes status from 'pending' to 'rejected'.
 * Optionally stores a reason for rejection for future AI learning.
 */
export const rejectReviewDraft = createSafeAction(
  rejectReviewDraftSchema,
  async (input, ctx) => {
    const { user, db, requestId } = ctx;

    console.warn("❌ [Reject Draft] Starting", {
      requestId,
      userId: user.id,
      draftId: input.draftId,
    });

    try {
      // 1. Verify ownership
      const { isOwner, locationId } = await verifyDraftOwnership(
        db,
        user.id,
        input.draftId,
      );

      if (!isOwner) {
        throw new Error("Draft not found or permission denied");
      }

      // 2. Update draft status to 'rejected'
      // Note: We could store the reason in a separate field or metadata in the future
      const [updatedDraft] = await db
        .update(reviewDrafts)
        .set({
          status: "rejected",
          updatedAt: new Date(),
        })
        .where(eq(reviewDrafts.id, input.draftId))
        .returning();

      if (!updatedDraft) {
        throw new Error("Failed to update draft");
      }

      // 3. Revalidate cache
      if (locationId) {
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath(`/dashboard/locations/${locationId}/reviews`);
      }

      console.warn("❌ [Reject Draft] Success", {
        requestId,
        draftId: input.draftId,
      });

      return {
        success: true,
        data: {
          draftId: updatedDraft.id,
          status: updatedDraft.status,
        },
      };
    } catch (error) {
      console.error("❌ [Reject Draft] Error", {
        requestId,
        error: error instanceof Error ? error.message : String(error),
      });

      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to reject draft",
      };
    }
  },
);

/**
 * Batch approve multiple review drafts
 *
 * Approves multiple drafts at once for efficiency.
 * This is useful for the "Approve All High-Confidence" feature.
 */
export const batchApproveReviewDrafts = createSafeAction(
  batchApproveReviewDraftsSchema,
  async (input, ctx) => {
    const { user, db, requestId } = ctx;

    console.warn("✅ [Batch Approve] Starting", {
      requestId,
      userId: user.id,
      count: input.draftIds.length,
    });

    try {
      // 1. Verify ownership for all drafts
      // We'll verify ownership by checking each draft belongs to user's locations
      const draftsCheck = await db
        .select({
          draftId: reviewDrafts.id,
          locationId: reviewDrafts.locationId,
        })
        .from(reviewDrafts)
        .innerJoin(locations, eq(reviewDrafts.locationId, locations.id))
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .where(
          and(
            eq(googleAccounts.profileId, user.id),
            // Only check drafts in the provided list
            sql`${reviewDrafts.id} = ANY(${input.draftIds})`,
          ),
        );

      // Check if all provided drafts were found and owned by user
      if (draftsCheck.length !== input.draftIds.length) {
        throw new Error("Some drafts not found or permission denied");
      }

      // 2. Update all drafts to 'approved'
      const updatedDrafts = await db
        .update(reviewDrafts)
        .set({
          status: "approved",
          updatedAt: new Date(),
        })
        .where(sql`${reviewDrafts.id} = ANY(${input.draftIds})`)
        .returning();

      // 3. Revalidate cache (we don't have locationId here, so revalidate all)
      revalidatePath(`/dashboard/locations`, "layout");

      console.warn("✅ [Batch Approve] Success", {
        requestId,
        approvedCount: updatedDrafts.length,
      });

      return {
        success: true,
        data: {
          approvedCount: updatedDrafts.length,
          draftIds: updatedDrafts.map((d) => d.id),
        },
      };
    } catch (error) {
      console.error("❌ [Batch Approve] Error", {
        requestId,
        error: error instanceof Error ? error.message : String(error),
      });

      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to batch approve drafts",
      };
    }
  },
);

/**
 * Update a review draft (edit the AI-generated reply)
 *
 * When user edits a draft, we:
 * 1. Update the draft text
 * 2. Change status to 'edited' to track that it was modified
 * 3. (Future) Learn from the edit to improve AI suggestions
 */
export const updateReviewDraft = createSafeAction(
  updateReviewDraftSchema,
  async (input, ctx) => {
    const { user, db, requestId } = ctx;

    console.warn("✏️ [Update Draft] Starting", {
      requestId,
      userId: user.id,
      draftId: input.draftId,
    });

    try {
      // 1. Verify ownership
      const { isOwner, locationId } = await verifyDraftOwnership(
        db,
        user.id,
        input.draftId,
      );

      if (!isOwner) {
        throw new Error("Draft not found or permission denied");
      }

      // 2. Update draft text and mark as 'edited'
      const [updatedDraft] = await db
        .update(reviewDrafts)
        .set({
          draftReply: input.draftReply,
          status: "edited",
          updatedAt: new Date(),
        })
        .where(eq(reviewDrafts.id, input.draftId))
        .returning();

      if (!updatedDraft) {
        throw new Error("Failed to update draft");
      }

      // 3. Revalidate cache
      if (locationId) {
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath(`/dashboard/locations/${locationId}/reviews`);
      }

      console.warn("✏️ [Update Draft] Success", {
        requestId,
        draftId: input.draftId,
      });

      return {
        success: true,
        data: {
          draftId: updatedDraft.id,
          status: updatedDraft.status,
          draftReply: updatedDraft.draftReply,
        },
      };
    } catch (error) {
      console.error("❌ [Update Draft] Error", {
        requestId,
        error: error instanceof Error ? error.message : String(error),
      });

      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to update draft",
      };
    }
  },
);

/**
 * Approve a suggested post
 *
 * Changes status from 'pending' to 'approved'.
 * NOTE: This does NOT publish to Google - it only marks as approved.
 */
export const approveSuggestedPost = createSafeAction(
  approveSuggestedPostSchema,
  async (input, ctx) => {
    const { user, db, requestId } = ctx;

    console.warn("✅ [Approve Post] Starting", {
      requestId,
      userId: user.id,
      postId: input.postId,
    });

    try {
      // 1. Verify ownership
      const { isOwner, locationId } = await verifyPostOwnership(
        db,
        user.id,
        input.postId,
      );

      if (!isOwner) {
        throw new Error("Post not found or permission denied");
      }

      // 2. Update post status to 'approved'
      const [updatedPost] = await db
        .update(suggestedPosts)
        .set({
          status: "approved",
          updatedAt: new Date(),
        })
        .where(eq(suggestedPosts.id, input.postId))
        .returning();

      if (!updatedPost) {
        throw new Error("Failed to update post");
      }

      // 3. Revalidate cache for location-specific pages
      if (locationId) {
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath(`/dashboard/locations/${locationId}/posts`);
      }

      console.warn("✅ [Approve Post] Success", {
        requestId,
        postId: input.postId,
      });

      return {
        success: true,
        data: {
          postId: updatedPost.id,
          status: updatedPost.status,
        },
      };
    } catch (error) {
      console.error("❌ [Approve Post] Error", {
        requestId,
        error: error instanceof Error ? error.message : String(error),
      });

      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to approve post",
      };
    }
  },
);

/**
 * Reject a suggested post
 *
 * Changes status from 'pending' to 'rejected'.
 * Optionally stores a reason for rejection for future AI learning.
 */
export const rejectSuggestedPost = createSafeAction(
  rejectSuggestedPostSchema,
  async (input, ctx) => {
    const { user, db, requestId } = ctx;

    console.warn("❌ [Reject Post] Starting", {
      requestId,
      userId: user.id,
      postId: input.postId,
    });

    try {
      // 1. Verify ownership
      const { isOwner, locationId } = await verifyPostOwnership(
        db,
        user.id,
        input.postId,
      );

      if (!isOwner) {
        throw new Error("Post not found or permission denied");
      }

      // 2. Update post status to 'rejected'
      const [updatedPost] = await db
        .update(suggestedPosts)
        .set({
          status: "rejected",
          updatedAt: new Date(),
        })
        .where(eq(suggestedPosts.id, input.postId))
        .returning();

      if (!updatedPost) {
        throw new Error("Failed to update post");
      }

      // 3. Revalidate cache
      if (locationId) {
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath(`/dashboard/locations/${locationId}/posts`);
      }

      console.warn("❌ [Reject Post] Success", {
        requestId,
        postId: input.postId,
      });

      return {
        success: true,
        data: {
          postId: updatedPost.id,
          status: updatedPost.status,
        },
      };
    } catch (error) {
      console.error("❌ [Reject Post] Error", {
        requestId,
        error: error instanceof Error ? error.message : String(error),
      });

      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to reject post",
      };
    }
  },
);
