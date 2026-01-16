// app/actions/overview.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq, and, inArray } from "drizzle-orm";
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
import { ERROR_CODES } from "@/lib/errors";
import { logger } from "@/lib/logger";

// ==================== ZOD SCHEMAS ====================

const approveReviewDraftSchema = z.object({
  draftId: z.string().uuid("Invalid draft ID"),
});

const rejectReviewDraftSchema = z.object({
  draftId: z.string().uuid("Invalid draft ID"),
});

const approveSuggestedPostSchema = z.object({
  postId: z.string().uuid("Invalid post ID"),
});

const rejectSuggestedPostSchema = z.object({
  postId: z.string().uuid("Invalid post ID"),
});

const updateReviewDraftSchema = z.object({
  draftId: z.string().uuid("Invalid draft ID"),
  draftReply: z
    .string()
    .min(1, "Reply cannot be empty")
    .max(4096, "Reply is too long (max 4096 characters)"),
});

// ==================== HELPER FUNCTIONS ====================

type OwnershipResult = { isOwner: boolean; locationId?: string };

/**
 * Verify user owns a resource through ownership chain:
 * resource → location → googleAccount → profile
 *
 * @param table - "drafts" | "posts"
 */
async function verifyOwnership(
  db: PostgresJsDatabase<typeof schema>,
  userId: string,
  recordId: string,
  table: "drafts" | "posts",
): Promise<OwnershipResult> {
  const result =
    table === "drafts"
      ? await db
          .select({ locationId: reviewDrafts.locationId })
          .from(reviewDrafts)
          .innerJoin(locations, eq(reviewDrafts.locationId, locations.id))
          .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
          .where(
            and(
              eq(reviewDrafts.id, recordId),
              eq(googleAccounts.profileId, userId),
            ),
          )
          .limit(1)
      : await db
          .select({ locationId: suggestedPosts.locationId })
          .from(suggestedPosts)
          .innerJoin(locations, eq(suggestedPosts.locationId, locations.id))
          .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
          .where(
            and(
              eq(suggestedPosts.id, recordId),
              eq(googleAccounts.profileId, userId),
            ),
          )
          .limit(1);

  return result.length === 0
    ? { isOwner: false }
    : { isOwner: true, locationId: result[0].locationId };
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

    try {
      // 1. Verify ownership
      const { isOwner, locationId } = await verifyOwnership(
        db,
        user.id,
        input.draftId,
        "drafts",
      );

      if (!isOwner) {
        throw new Error(ERROR_CODES.DRAFT_NOT_FOUND);
      }

      // 2. Update draft status to 'approved' (atomic - only if still pending)
      const [updatedDraft] = await db
        .update(reviewDrafts)
        .set({
          status: "approved",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(reviewDrafts.id, input.draftId),
            eq(reviewDrafts.status, "pending"),
          ),
        )
        .returning();

      if (!updatedDraft) {
        throw new Error(ERROR_CODES.DRAFT_ALREADY_PROCESSED);
      }

      // 3. Revalidate the location-specific page cache
      if (locationId) {
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath(`/dashboard/locations/${locationId}/reviews`);
      }

      return {
        success: true,
        data: {
          draftId: updatedDraft.id,
          status: updatedDraft.status,
        },
      };
    } catch (error) {
      logger.error({
        action: "approveReviewDraft",
        requestId,
        draftId: input.draftId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });

      return {
        success: false,
        error:
          error instanceof Error ? error.message : ERROR_CODES.UPDATE_FAILED,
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

    try {
      // 1. Verify ownership
      const { isOwner, locationId } = await verifyOwnership(
        db,
        user.id,
        input.draftId,
        "drafts",
      );

      if (!isOwner) {
        throw new Error(ERROR_CODES.DRAFT_NOT_FOUND);
      }

      // 2. Update draft status to 'rejected' (atomic - only if still pending)
      const [updatedDraft] = await db
        .update(reviewDrafts)
        .set({
          status: "rejected",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(reviewDrafts.id, input.draftId),
            eq(reviewDrafts.status, "pending"),
          ),
        )
        .returning();

      if (!updatedDraft) {
        throw new Error(ERROR_CODES.DRAFT_ALREADY_PROCESSED);
      }

      // 3. Revalidate cache
      if (locationId) {
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath(`/dashboard/locations/${locationId}/reviews`);
      }

      return {
        success: true,
        data: {
          draftId: updatedDraft.id,
          status: updatedDraft.status,
        },
      };
    } catch (error) {
      logger.error({
        action: "rejectReviewDraft",
        requestId,
        draftId: input.draftId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });

      return {
        success: false,
        error:
          error instanceof Error ? error.message : ERROR_CODES.UPDATE_FAILED,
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

    try {
      // 1. Verify ownership
      const { isOwner, locationId } = await verifyOwnership(
        db,
        user.id,
        input.draftId,
        "drafts",
      );

      if (!isOwner) {
        throw new Error(ERROR_CODES.DRAFT_NOT_FOUND);
      }

      // 2. Update draft text and mark as 'edited' (atomic - only if pending/edited)
      const [updatedDraft] = await db
        .update(reviewDrafts)
        .set({
          draftReply: input.draftReply,
          status: "edited",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(reviewDrafts.id, input.draftId),
            inArray(reviewDrafts.status, ["pending", "edited"]),
          ),
        )
        .returning();

      if (!updatedDraft) {
        throw new Error(ERROR_CODES.DRAFT_ALREADY_PROCESSED);
      }

      // 3. Revalidate cache
      if (locationId) {
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath(`/dashboard/locations/${locationId}/reviews`);
      }

      return {
        success: true,
        data: {
          draftId: updatedDraft.id,
          status: updatedDraft.status,
          draftReply: updatedDraft.draftReply,
        },
      };
    } catch (error) {
      logger.error({
        action: "updateReviewDraft",
        requestId,
        draftId: input.draftId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });

      return {
        success: false,
        error:
          error instanceof Error ? error.message : ERROR_CODES.UPDATE_FAILED,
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

    try {
      // 1. Verify ownership
      const { isOwner, locationId } = await verifyOwnership(
        db,
        user.id,
        input.postId,
        "posts",
      );

      if (!isOwner) {
        throw new Error(ERROR_CODES.POST_NOT_FOUND);
      }

      // 2. Update post status to 'approved' (atomic - only if still pending)
      const [updatedPost] = await db
        .update(suggestedPosts)
        .set({
          status: "approved",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(suggestedPosts.id, input.postId),
            eq(suggestedPosts.status, "pending"),
          ),
        )
        .returning();

      if (!updatedPost) {
        throw new Error(ERROR_CODES.POST_ALREADY_PROCESSED);
      }

      // 3. Revalidate cache for location-specific pages
      if (locationId) {
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath(`/dashboard/locations/${locationId}/posts`);
      }

      return {
        success: true,
        data: {
          postId: updatedPost.id,
          status: updatedPost.status,
        },
      };
    } catch (error) {
      logger.error({
        action: "approveSuggestedPost",
        requestId,
        postId: input.postId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });

      return {
        success: false,
        error:
          error instanceof Error ? error.message : ERROR_CODES.UPDATE_FAILED,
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

    try {
      // 1. Verify ownership
      const { isOwner, locationId } = await verifyOwnership(
        db,
        user.id,
        input.postId,
        "posts",
      );

      if (!isOwner) {
        throw new Error(ERROR_CODES.POST_NOT_FOUND);
      }

      // 2. Update post status to 'rejected' (atomic - only if still pending)
      const [updatedPost] = await db
        .update(suggestedPosts)
        .set({
          status: "rejected",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(suggestedPosts.id, input.postId),
            eq(suggestedPosts.status, "pending"),
          ),
        )
        .returning();

      if (!updatedPost) {
        throw new Error(ERROR_CODES.POST_ALREADY_PROCESSED);
      }

      // 3. Revalidate cache
      if (locationId) {
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath(`/dashboard/locations/${locationId}/posts`);
      }

      return {
        success: true,
        data: {
          postId: updatedPost.id,
          status: updatedPost.status,
        },
      };
    } catch (error) {
      logger.error({
        action: "rejectSuggestedPost",
        requestId,
        postId: input.postId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });

      return {
        success: false,
        error:
          error instanceof Error ? error.message : ERROR_CODES.UPDATE_FAILED,
      };
    }
  },
);
