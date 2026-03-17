// app/actions/overview.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq, and, inArray, ne, desc, gte } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { z } from "zod";
import {
  reviewDrafts,
  agentActions,
  suggestedPosts,
  posts,
  locations,
  googleAccounts,
  media,
  businessDna,
  keywords,
  reviews,
} from "@/lib/db/schema";
import type * as schema from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { checkAIAccess } from "@/lib/billing-gate";
import { ERROR_CODES } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { extractReviewIdFromActionData } from "@/lib/reviews/review-agent-actions";
import { postReply } from "@/app/actions/reviews";
import { generatePostSuggestion } from "@/lib/services/daily-brief-service";

// ==================== ZOD SCHEMAS ====================

const approveReviewDraftSchema = z.object({
  draftId: z.uuid({ message: "Invalid draft ID" }),
});

const approveReviewDraftsBatchSchema = z.object({
  locationId: z.uuid({ message: "Invalid location ID" }),
  draftIds: z.array(z.uuid({ message: "Invalid draft ID" })).min(1),
});

const rejectReviewDraftSchema = z.object({
  draftId: z.uuid({ message: "Invalid draft ID" }),
});

const approveSuggestedPostSchema = z.object({
  postId: z.uuid({ message: "Invalid post ID" }),
});

const rejectSuggestedPostSchema = z.object({
  postId: z.uuid({ message: "Invalid post ID" }),
});

const updateReviewDraftSchema = z.object({
  draftId: z.uuid({ message: "Invalid draft ID" }),
  draftReply: z.string().min(1).max(4096),
});

const regenerateSuggestedPostSchema = z.object({
  postId: z.uuid({ message: "Invalid post ID" }),
  language: z.enum(["en", "ar"]).default("en"),
});

// ==================== HELPER FUNCTIONS ====================

type DraftOwnershipSource = "review_draft" | "agent_action";

type OwnershipResult = {
  isOwner: boolean;
  locationId?: string;
  source?: DraftOwnershipSource;
  reviewId?: string;
  actionData?: unknown;
  actionStatus?: string;
};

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

  if (table === "drafts" && result.length > 0) {
    return {
      isOwner: true,
      locationId: result[0].locationId,
      source: "review_draft",
    };
  }

  if (table === "drafts") {
    const actionResult = await db
      .select({
        locationId: agentActions.locationId,
        actionData: agentActions.actionData,
        actionStatus: agentActions.status,
      })
      .from(agentActions)
      .innerJoin(locations, eq(agentActions.locationId, locations.id))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(agentActions.id, recordId),
          eq(agentActions.actionType, "reply_to_review"),
          eq(googleAccounts.profileId, userId),
        ),
      )
      .limit(1);

    if (actionResult.length > 0) {
      return {
        isOwner: true,
        locationId: actionResult[0].locationId,
        source: "agent_action",
        reviewId:
          extractReviewIdFromActionData(actionResult[0].actionData) ??
          undefined,
        actionData: actionResult[0].actionData,
        actionStatus: actionResult[0].actionStatus,
      };
    }
  }

  return result.length === 0
    ? { isOwner: false }
    : { isOwner: true, locationId: result[0].locationId };
}

// ==================== SAFE ACTIONS ====================

/**
 * Approve a review draft
 *
 * Approves a review draft by posting it to Google.
 * Legacy review_drafts are marked approved after posting.
 * agentActions-backed drafts are marked executed by postReply cleanup.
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
      const {
        isOwner,
        locationId,
        source,
        reviewId,
        actionData,
        actionStatus,
      } = await verifyOwnership(db, user.id, input.draftId, "drafts");

      if (!isOwner) {
        throw new Error(ERROR_CODES.DRAFT_NOT_FOUND);
      }

      let reviewIdToPost = reviewId ?? "";
      let replyTextToPost = "";

      if (source === "agent_action") {
        if (actionStatus !== "pending_approval") {
          throw new Error(ERROR_CODES.DRAFT_ALREADY_PROCESSED);
        }

        const payload = actionData as Record<string, unknown>;
        const draftReply = payload.draftReply;
        replyTextToPost =
          typeof draftReply === "string" ? draftReply.trim() : "";
      } else {
        const [draft] = await db
          .select({
            reviewId: reviewDrafts.reviewId,
            draftReply: reviewDrafts.draftReply,
            status: reviewDrafts.status,
          })
          .from(reviewDrafts)
          .where(eq(reviewDrafts.id, input.draftId))
          .limit(1);

        if (
          draft === undefined ||
          !["pending", "edited"].includes(draft.status)
        ) {
          throw new Error(ERROR_CODES.DRAFT_ALREADY_PROCESSED);
        }

        reviewIdToPost = draft.reviewId;
        replyTextToPost = draft.draftReply.trim();
      }

      if (reviewIdToPost === "" || replyTextToPost === "") {
        throw new Error("Draft is missing reply content or review reference");
      }

      const postResult = await postReply({
        reviewId: reviewIdToPost,
        replyText: replyTextToPost,
      });

      if (!postResult.success) {
        throw new Error(postResult.error ?? "Failed to post review reply");
      }

      let updatedStatus = "executed";
      if (source !== "agent_action") {
        const [updatedDraft] = await db
          .update(reviewDrafts)
          .set({
            status: "approved",
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(reviewDrafts.id, input.draftId),
              inArray(reviewDrafts.status, ["pending", "edited"]),
            ),
          )
          .returning();

        if (updatedDraft === undefined) {
          throw new Error(ERROR_CODES.DRAFT_ALREADY_PROCESSED);
        }

        updatedStatus = updatedDraft.status;
      }

      // 3. Revalidate the location-specific page cache
      if (locationId !== undefined && locationId !== "") {
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath(`/dashboard/locations/${locationId}/overview`);
        revalidatePath(`/dashboard/locations/${locationId}/reviews`);
      }

      return {
        success: true,
        data: {
          draftId: input.draftId,
          status: updatedStatus,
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

      throw error;
    }
  },
);

/**
 * Approve multiple review drafts in batch (for "Approve All" flow)
 *
 * Approves multiple review drafts by posting them to Google.
 * SECURITY: Filters by both draftIds AND locationId to prevent cross-tenant approval.
 */
export const approveReviewDraftsBatch = createSafeAction(
  approveReviewDraftsBatchSchema,
  async (input, ctx) => {
    const { user: _user, db, requestId } = ctx;

    try {
      const isOwner = await ctx.helpers.verifyLocationOwnership(
        input.locationId,
      );
      if (!isOwner) {
        throw new Error(ERROR_CODES.PERMISSION_DENIED);
      }

      const legacyDraftRows = await db
        .select({
          id: reviewDrafts.id,
          reviewId: reviewDrafts.reviewId,
          draftReply: reviewDrafts.draftReply,
          status: reviewDrafts.status,
        })
        .from(reviewDrafts)
        .where(
          and(
            inArray(reviewDrafts.id, input.draftIds),
            eq(reviewDrafts.locationId, input.locationId),
          ),
        );

      const actionDraftRows = await db
        .select({
          id: agentActions.id,
          actionData: agentActions.actionData,
        })
        .from(agentActions)
        .where(
          and(
            inArray(agentActions.id, input.draftIds),
            eq(agentActions.locationId, input.locationId),
            eq(agentActions.actionType, "reply_to_review"),
            eq(agentActions.status, "pending_approval"),
          ),
        );

      let approvedCount = 0;
      let failedCount = 0;

      for (const draft of legacyDraftRows) {
        if (!["pending", "edited"].includes(draft.status)) {
          continue;
        }

        const postResult = await postReply({
          reviewId: draft.reviewId,
          replyText: draft.draftReply,
        });

        if (!postResult.success) {
          failedCount += 1;
          continue;
        }

        await db
          .update(reviewDrafts)
          .set({
            status: "approved",
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(reviewDrafts.id, draft.id),
              inArray(reviewDrafts.status, ["pending", "edited"]),
            ),
          );

        approvedCount += 1;
      }

      for (const draft of actionDraftRows) {
        const payload = draft.actionData as Record<string, unknown>;
        const reviewId = extractReviewIdFromActionData(draft.actionData) ?? "";
        const draftReply =
          typeof payload.draftReply === "string"
            ? payload.draftReply.trim()
            : "";

        if (reviewId === "" || draftReply === "") {
          failedCount += 1;
          continue;
        }

        const postResult = await postReply({
          reviewId,
          replyText: draftReply,
        });

        if (!postResult.success) {
          failedCount += 1;
          continue;
        }

        approvedCount += 1;
      }

      revalidatePath(`/dashboard/locations/${input.locationId}`);
      revalidatePath(`/dashboard/locations/${input.locationId}/overview`);
      revalidatePath(`/dashboard/locations/${input.locationId}/reviews`);

      if (approvedCount === 0 && failedCount > 0) {
        throw new Error("Failed to post the selected review replies");
      }

      return {
        success: true,
        data: { approvedCount, failedCount },
      };
    } catch (error) {
      logger.error({
        action: "approveReviewDraftsBatch",
        requestId,
        locationId: input.locationId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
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
      const { isOwner, locationId, source, reviewId } = await verifyOwnership(
        db,
        user.id,
        input.draftId,
        "drafts",
      );

      if (!isOwner) {
        throw new Error(ERROR_CODES.DRAFT_NOT_FOUND);
      }

      // 2. Update draft status to 'rejected' (atomic - only if still pending)
      let updatedStatus: string | undefined;
      if (source === "agent_action") {
        const [updatedAction] = await db
          .update(agentActions)
          .set({
            status: "rejected",
            userDecision: "reject",
            decidedAt: new Date(),
            decidedBy: user.id,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(agentActions.id, input.draftId),
              eq(agentActions.status, "pending_approval"),
            ),
          )
          .returning({ id: agentActions.id, status: agentActions.status });

        if (updatedAction === undefined) {
          throw new Error(ERROR_CODES.DRAFT_ALREADY_PROCESSED);
        }

        if ((reviewId ?? "") !== "") {
          await db
            .update(reviews)
            .set({ reply: null })
            .where(eq(reviews.id, reviewId as string));
        }

        updatedStatus = updatedAction.status;
      } else {
        const [updatedDraft] = await db
          .update(reviewDrafts)
          .set({
            status: "rejected",
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(reviewDrafts.id, input.draftId),
              inArray(reviewDrafts.status, ["pending", "edited"]),
            ),
          )
          .returning();

        if (updatedDraft === undefined) {
          throw new Error(ERROR_CODES.DRAFT_ALREADY_PROCESSED);
        }

        updatedStatus = updatedDraft.status;
      }

      // 3. Revalidate cache
      if (locationId !== undefined && locationId !== "") {
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath(`/dashboard/locations/${locationId}/reviews`);
      }

      return {
        success: true,
        data: {
          draftId: input.draftId,
          status: updatedStatus,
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

      throw error;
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
      const { isOwner, locationId, source, actionData, reviewId } =
        await verifyOwnership(db, user.id, input.draftId, "drafts");

      if (!isOwner) {
        throw new Error(ERROR_CODES.DRAFT_NOT_FOUND);
      }

      let updatedStatus: string | undefined;
      if (source === "agent_action") {
        const updatedActionData = {
          ...((actionData ?? {}) as Record<string, unknown>),
          draftReply: input.draftReply,
        };

        const [updatedAction] = await db
          .update(agentActions)
          .set({
            actionData: updatedActionData,
            userDecision: "modify",
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(agentActions.id, input.draftId),
              eq(agentActions.status, "pending_approval"),
            ),
          )
          .returning({ id: agentActions.id, status: agentActions.status });

        if (updatedAction === undefined) {
          throw new Error(ERROR_CODES.DRAFT_ALREADY_PROCESSED);
        }

        if ((reviewId ?? "") !== "") {
          await db
            .update(reviews)
            .set({ reply: input.draftReply })
            .where(eq(reviews.id, reviewId as string));
        }

        updatedStatus = "edited";
      } else {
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

        if (updatedDraft === undefined) {
          throw new Error(ERROR_CODES.DRAFT_ALREADY_PROCESSED);
        }

        updatedStatus = updatedDraft.status;
      }

      // 3. Revalidate cache
      if (locationId !== undefined && locationId !== "") {
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath(`/dashboard/locations/${locationId}/reviews`);
      }

      return {
        success: true,
        data: {
          draftId: input.draftId,
          status: updatedStatus,
          draftReply: input.draftReply,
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

      throw error;
    }
  },
);

/**
 * Approve a suggested post
 *
 * This creates a real post in the posts table and publishes it to Google.
 *
 * Flow:
 * 1. Fetch the suggested post
 * 2. Create a new post record in posts table
 * 3. Trigger Inngest to publish to Google
 * 4. Mark suggested post as approved
 */
export const approveSuggestedPost = createSafeAction(
  approveSuggestedPostSchema,
  async (input, ctx) => {
    const { user, db, requestId, helpers } = ctx;

    try {
      // 1. Fetch the suggested post with ownership verification
      const suggestedPost = await db.query.suggestedPosts.findFirst({
        where: eq(suggestedPosts.id, input.postId),
        with: {
          location: {
            with: {
              account: {
                columns: {
                  profileId: true,
                },
              },
            },
          },
        },
      });

      if (!suggestedPost) {
        throw new Error(ERROR_CODES.POST_NOT_FOUND);
      }

      // Verify ownership
      if (suggestedPost.location.account.profileId !== user.id) {
        throw new Error(ERROR_CODES.PERMISSION_DENIED);
      }

      // Check if already processed
      if (suggestedPost.status !== "pending") {
        throw new Error(ERROR_CODES.POST_ALREADY_PROCESSED);
      }

      const locationId = suggestedPost.locationId;

      // 2. Create a real post in posts table
      const [newPost] = await db
        .insert(posts)
        .values({
          locationId: locationId,
          summary: suggestedPost.content,
          topicType: suggestedPost.topicType ?? "STANDARD",
          callToAction: null,
          event: null,
          offer: null,
          mediaItems:
            suggestedPost.imageUrl !== null && suggestedPost.imageUrl !== ""
              ? [
                  {
                    googleUrl: suggestedPost.imageUrl,
                    mediaFormat: "PHOTO",
                  },
                ]
              : [],
          state: "PROCESSING",
          scheduledAt: null,
        })
        .returning();

      // 3. Mark suggested post as approved (keep it for history)
      await db
        .update(suggestedPosts)
        .set({
          status: "approved",
          updatedAt: new Date(),
        })
        .where(eq(suggestedPosts.id, input.postId));

      // 4. Trigger Inngest to publish to Google
      await helpers.triggerEvent("resource/post.publish", {
        postId: newPost.id,
        locationId: locationId,
      });

      // 5. Revalidate cache
      revalidatePath(`/dashboard/locations/${locationId}`);
      revalidatePath(`/dashboard/locations/${locationId}/overview`);
      revalidatePath(`/dashboard/locations/${locationId}/posts`);

      return {
        success: true,
        data: {
          postId: newPost.id,
          suggestedPostId: input.postId,
          status: "approved",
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

      throw error;
    }
  },
);

/**
 * Reject a suggested post
 *
 * Changes status from 'pending' to 'rejected'.
 * This does NOT create a post or publish to Google - just marks as rejected.
 */
export const rejectSuggestedPost = createSafeAction(
  rejectSuggestedPostSchema,
  async (input, ctx) => {
    const { user, db, requestId } = ctx;

    try {
      // 1. Fetch the suggested post with ownership verification
      const suggestedPost = await db.query.suggestedPosts.findFirst({
        where: eq(suggestedPosts.id, input.postId),
        with: {
          location: {
            with: {
              account: {
                columns: {
                  profileId: true,
                },
              },
            },
          },
        },
      });

      if (!suggestedPost) {
        throw new Error(ERROR_CODES.POST_NOT_FOUND);
      }

      // Verify ownership
      if (suggestedPost.location.account.profileId !== user.id) {
        throw new Error(ERROR_CODES.PERMISSION_DENIED);
      }

      // Check if already processed
      if (suggestedPost.status !== "pending") {
        throw new Error(ERROR_CODES.POST_ALREADY_PROCESSED);
      }

      const locationId = suggestedPost.locationId;

      // 2. Mark as rejected
      const [updatedPost] = await db
        .update(suggestedPosts)
        .set({
          status: "rejected",
          updatedAt: new Date(),
        })
        .where(eq(suggestedPosts.id, input.postId))
        .returning();

      // 3. Revalidate cache
      revalidatePath(`/dashboard/locations/${locationId}`);
      revalidatePath(`/dashboard/locations/${locationId}/overview`);
      revalidatePath(`/dashboard/locations/${locationId}/posts`);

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

      throw error;
    }
  },
);

// ==================== PHOTO PICKER ACTIONS ====================

const getLocationPhotosSchema = z.object({
  locationId: z.uuid({ message: "Invalid location ID" }),
});

const updateSuggestedPostImageSchema = z.object({
  postId: z.uuid({ message: "Invalid post ID" }),
  imageUrl: z.string().url().nullable(),
});

/**
 * Get all photos for a location (excluding LOGO)
 * Used by the photo picker in the suggested post card
 */
export const getLocationPhotos = createSafeAction(
  getLocationPhotosSchema,
  async (input, ctx) => {
    const { user, db, requestId } = ctx;

    try {
      // Verify ownership
      const ownershipCheck = await db
        .select({ id: locations.id })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .where(
          and(
            eq(locations.id, input.locationId),
            eq(googleAccounts.profileId, user.id),
          ),
        )
        .limit(1);

      if (ownershipCheck.length === 0) {
        throw new Error(ERROR_CODES.PERMISSION_DENIED);
      }

      // First try to get non-logo photos
      let photos = await db
        .select({
          id: media.id,
          googleUrl: media.googleUrl,
          supabaseUrl: media.supabaseUrl,
          category: media.category,
        })
        .from(media)
        .where(
          and(
            eq(media.locationId, input.locationId),
            eq(media.mediaFormat, "PHOTO"),
            ne(media.category, "LOGO"),
          ),
        )
        .orderBy(media.createdAt);

      // If no non-logo photos found, include ALL photos (even logos)
      if (photos.length === 0) {
        logger.warn({
          action: "getLocationPhotos",
          requestId,
          locationId: input.locationId,
          message: "No non-logo photos found, including all photos",
        });

        photos = await db
          .select({
            id: media.id,
            googleUrl: media.googleUrl,
            supabaseUrl: media.supabaseUrl,
            category: media.category,
          })
          .from(media)
          .where(
            and(
              eq(media.locationId, input.locationId),
              eq(media.mediaFormat, "PHOTO"),
            ),
          )
          .orderBy(media.createdAt);
      }

      if (photos.length === 0) {
        logger.debug({
          action: "getLocationPhotos",
          requestId,
          locationId: input.locationId,
          message: "No photos found for location",
        });
        return { success: true, data: [] };
      }

      logger.info({
        action: "getLocationPhotos",
        requestId,
        locationId: input.locationId,
        photoCount: photos.length,
      });

      return {
        success: true,
        data: photos.map((p) => ({
          id: p.id,
          url: p.supabaseUrl ?? p.googleUrl,
          category: p.category,
        })),
      };
    } catch (error) {
      logger.error({
        action: "getLocationPhotos",
        requestId,
        locationId: input.locationId,
        error: error instanceof Error ? error.message : String(error),
      });

      throw error;
    }
  },
);

/**
 * Update the image of a suggested post
 * Allows users to pick a different photo from their business media
 */
export const updateSuggestedPostImage = createSafeAction(
  updateSuggestedPostImageSchema,
  async (input, ctx) => {
    const { user, db, requestId } = ctx;

    try {
      // Verify ownership
      const { isOwner, locationId } = await verifyOwnership(
        db,
        user.id,
        input.postId,
        "posts",
      );

      if (!isOwner) {
        throw new Error(ERROR_CODES.POST_NOT_FOUND);
      }

      // Update the image
      const [updated] = await db
        .update(suggestedPosts)
        .set({
          imageUrl: input.imageUrl,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(suggestedPosts.id, input.postId),
            eq(suggestedPosts.status, "pending"),
          ),
        )
        .returning();

      if (updated === undefined) {
        throw new Error(ERROR_CODES.POST_ALREADY_PROCESSED);
      }

      if (locationId !== undefined && locationId !== "") {
        revalidatePath(`/dashboard/locations/${locationId}/overview`);
      }

      return {
        success: true,
        data: {
          postId: updated.id,
          imageUrl: updated.imageUrl,
        },
      };
    } catch (error) {
      logger.error({
        action: "updateSuggestedPostImage",
        requestId,
        postId: input.postId,
        error: error instanceof Error ? error.message : String(error),
      });

      throw error;
    }
  },
);

// ==================== REGENERATE SUGGESTED POST ====================

export const regenerateSuggestedPost = createSafeAction(
  regenerateSuggestedPostSchema,
  async (input, ctx) => {
    const { user, db, requestId } = ctx;

    await checkAIAccess(user.id);

    try {
      // 1. Verify ownership
      const { isOwner, locationId } = await verifyOwnership(
        db,
        user.id,
        input.postId,
        "posts",
      );

      if (!isOwner || locationId === undefined) {
        throw new Error(ERROR_CODES.POST_NOT_FOUND);
      }

      // 2. Ensure the post is still pending
      const [existingPost] = await db
        .select({ status: suggestedPosts.status })
        .from(suggestedPosts)
        .where(eq(suggestedPosts.id, input.postId))
        .limit(1);

      if (existingPost === undefined || existingPost.status !== "pending") {
        throw new Error(ERROR_CODES.POST_ALREADY_PROCESSED);
      }

      // 3. Gather context for generation
      const [locationData] = await db
        .select({
          locationName: locations.locationName,
          primaryCategory: locations.primaryCategory,
          description: locations.description,
          address: locations.address,
          dna: businessDna,
        })
        .from(locations)
        .leftJoin(businessDna, eq(businessDna.locationId, locations.id))
        .where(eq(locations.id, locationId))
        .limit(1);

      if (locationData === undefined) {
        throw new Error(ERROR_CODES.LOCATION_NOT_FOUND);
      }

      const dna = locationData.dna ?? {
        voiceTone: "Professional",
        languageStyle: "Modern",
        useEmojis: true,
        keyServices: null,
        businessType: null,
        knowledgeBase: null,
        neverMention: null,
      };

      // 4. Fetch tracked keywords
      const trackedKeywords = await db
        .select({ term: keywords.term })
        .from(keywords)
        .where(
          and(eq(keywords.locationId, locationId), eq(keywords.isActive, true)),
        )
        .limit(10);

      // 5. Recent post topics to avoid repetition
      const recentPosts = await db
        .select({ content: suggestedPosts.content })
        .from(suggestedPosts)
        .where(
          and(
            eq(suggestedPosts.locationId, locationId),
            gte(
              suggestedPosts.createdAt,
              new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
            ),
          ),
        )
        .orderBy(desc(suggestedPosts.createdAt))
        .limit(5);

      // 6. Extract city from address
      const addressObj = locationData.address as Record<string, string> | null;
      const locality = addressObj?.locality ?? "";
      const cityField = addressObj?.city ?? "";
      const adminArea = addressObj?.administrativeArea ?? "";
      const city =
        locality !== ""
          ? locality
          : cityField !== ""
            ? cityField
            : adminArea !== ""
              ? adminArea
              : null;

      // 7. Generate new content
      const newContent = await generatePostSuggestion({
        locationName: locationData.locationName,
        city,
        primaryCategory: locationData.primaryCategory,
        description: locationData.description,
        seoKeywords: trackedKeywords.map((k) => k.term),
        recentPostTopics: recentPosts
          .map((p) =>
            p.content !== null && p.content !== ""
              ? p.content.slice(0, 60) + "..."
              : "",
          )
          .filter((t) => t !== ""),
        language: input.language,
        dna: {
          voiceTone: dna.voiceTone,
          languageStyle: dna.languageStyle,
          useEmojis: dna.useEmojis,
          keyServices: dna.keyServices,
          businessType: dna.businessType,
          knowledgeBase: dna.knowledgeBase,
          neverMention: dna.neverMention,
        },
      });

      if (
        newContent === null ||
        newContent === undefined ||
        newContent === ""
      ) {
        throw new Error("Failed to generate new post content");
      }

      // 8. Update the post with new content
      const [updated] = await db
        .update(suggestedPosts)
        .set({
          content: newContent,
          updatedAt: new Date(),
        })
        .where(eq(suggestedPosts.id, input.postId))
        .returning();

      if (updated === undefined) {
        throw new Error(ERROR_CODES.POST_NOT_FOUND);
      }

      logger.info({
        action: "regenerateSuggestedPost",
        requestId,
        postId: input.postId,
        language: input.language,
        userId: user.id,
        locationId,
      });

      revalidatePath(`/dashboard/locations/${locationId}/overview`);

      return {
        success: true,
        data: {
          postId: updated.id,
          content: updated.content,
        },
      };
    } catch (error) {
      logger.error({
        action: "regenerateSuggestedPost",
        requestId,
        postId: input.postId,
        error: error instanceof Error ? error.message : String(error),
      });

      throw error;
    }
  },
);
