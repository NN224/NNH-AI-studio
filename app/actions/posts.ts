"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { eq, and } from "drizzle-orm";
import { createSafeAction } from "@/lib/safe-action";
import { posts, locations } from "@/lib/db/schema";
import {
  getValidAccessToken,
  isGoogleApiError,
  type GoogleApiError,
} from "@/lib/google/api-client";
import { deletePost as deleteGooglePost } from "@/lib/google/posts";
import { publishLocalPost } from "@/lib/posts/publish-post";

// ============================================================================
// PUBLISH POST
// ============================================================================

const publishPostSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  summary: z
    .string()
    .min(1, "Post summary is required")
    .max(1500, "Summary cannot exceed 1500 characters"),
  callToAction: z
    .object({
      actionType: z.string(),
      url: z.string().optional().nullable(),
    })
    .optional()
    .nullable(),
  imageUrl: z.string().trim().optional().nullable(),
  suggestionId: z.string().uuid("Invalid suggestion ID").optional().nullable(),
});

export const publishPost = createSafeAction(
  publishPostSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;
    const { locationId, summary, callToAction, imageUrl, suggestionId } = input;

    // 1. Verify location ownership
    const isOwner = await helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Location not found or unauthorized");
    }

    const result = await publishLocalPost({
      db,
      locationId,
      summary,
      callToAction,
      imageUrl,
      suggestionId,
    });

    revalidatePath(`/dashboard/locations/${locationId}/posts`);

    return result;
  },
);

// ============================================================================
// DELETE POST
// ============================================================================

const deletePostSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  postId: z.string().uuid("Invalid post ID"),
});

export const deletePost = createSafeAction(
  deletePostSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;
    const { locationId, postId } = input;

    // 1. Verify location ownership
    const isOwner = await helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Location not found or unauthorized");
    }

    // 2. Fetch post
    const post = await db.query.posts.findFirst({
      where: and(eq(posts.id, postId), eq(posts.locationId, locationId)),
    });

    if (!post) {
      throw new Error("Post not found");
    }

    // 3. Delete from Google if published
    if (post.googlePostId) {
      const location = await db.query.locations.findFirst({
        where: eq(locations.id, locationId),
        with: {
          account: true,
        },
      });

      if (location?.account?.refreshToken) {
        const accessToken = await getValidAccessToken({
          id: location.account.id,
          accessToken: location.account.accessToken ?? "",
          refreshToken: location.account.refreshToken,
          tokenExpiresAt: location.account.tokenExpiresAt,
        });

        if (accessToken) {
          try {
            await deleteGooglePost(post.googlePostId, accessToken);
          } catch (error) {
            if (isGoogleApiError(error)) {
              const apiError = error as GoogleApiError;
              if (apiError.code !== "NOT_FOUND") {
                throw new Error(
                  `Google API error deleting post: ${apiError.toUserMessage()}`,
                  { cause: error },
                );
              }
            } else {
              throw error;
            }
          }
        }
      }
    }

    // 4. Delete from database
    await db
      .delete(posts)
      .where(and(eq(posts.id, postId), eq(posts.locationId, locationId)));

    revalidatePath(`/dashboard/locations/${locationId}/posts`);

    return {
      success: true,
      message: "Post deleted successfully",
    };
  },
);
