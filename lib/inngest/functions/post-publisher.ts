/**
 * Post Management Inngest Functions
 * Handles publishing, scheduling, and deletion of Google Business Profile posts
 */

import { inngest } from "../client";
import { db } from "@/lib/db";
import { posts, locations, googleAccounts } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { NonRetriableError } from "inngest";
import {
  getValidAccessToken,
  GoogleApiError,
  isGoogleApiError,
} from "@/lib/google/api-client";
import {
  createPost as googleCreatePost,
  deletePost as googleDeletePost,
  convertToGooglePostRequest,
  buildParentResourceName,
} from "@/lib/google/posts";
import { logError, logWarn } from "@/lib/logger";

// ============================================================================
// Post Publish Function
// ============================================================================

export const publishPost = inngest.createFunction(
  {
    id: "publish-post",
    name: "Publish Post to Google",
    retries: 3,
    concurrency: {
      limit: 5,
      key: "event.data.locationId",
    },
  },
  { event: "resource/post.publish" },
  async ({ event, step }) => {
    const { postId, locationId } = event.data;

    // Step 1: Fetch post and location data
    const postData = await step.run("fetch-post-data", async () => {
      const post = await db.query.posts.findFirst({
        where: eq(posts.id, postId),
      });

      if (!post) {
        throw new NonRetriableError(`Post not found: ${postId}`);
      }

      const location = await db.query.locations.findFirst({
        where: eq(locations.id, locationId),
        with: {
          account: true,
        },
      });

      if (!location) {
        throw new NonRetriableError(`Location not found: ${locationId}`);
      }

      if (!location.googleLocationId) {
        throw new NonRetriableError("Location is not synced with Google");
      }

      return { post, location };
    });

    // Step 2: Get valid access token
    const accessToken = await step.run("get-access-token", async () => {
      const account = postData.location.account;

      if (!account.refreshToken) {
        throw new NonRetriableError(
          "No refresh token available - user needs to reconnect Google account",
        );
      }

      // Convert tokenExpiresAt to Date if it's a string (from Inngest serialization)
      const tokenExpiresAt =
        account.tokenExpiresAt !== null && account.tokenExpiresAt !== undefined
          ? typeof account.tokenExpiresAt === "string"
            ? new Date(account.tokenExpiresAt)
            : account.tokenExpiresAt
          : null;

      const token = await getValidAccessToken({
        id: account.id,
        accessToken: account.accessToken ?? "",
        refreshToken: account.refreshToken,
        tokenExpiresAt,
      });

      if (token === undefined || token === null) {
        throw new NonRetriableError("Failed to get valid access token");
      }

      return token;
    });

    // Step 3: Create post on Google
    const googlePost = await step.run("create-google-post", async () => {
      const { post, location } = postData;

      // Build the parent resource name
      // googleLocationId should be in format: accounts/{accountId}/locations/{locationId}
      const parentResourceName = buildParentResourceName(
        location.googleLocationId!,
        location.account.googleAccountId || undefined,
      );

      // Convert our post format to Google's format
      const googlePostRequest = convertToGooglePostRequest({
        summary: post.summary,
        topicType: post.topicType,
        callToAction: post.callToAction as {
          actionType: string;
          url?: string;
        } | null,
        event: post.event as {
          title: string;
          schedule: {
            startDate: string;
            startTime?: string;
            endDate?: string;
            endTime?: string;
          };
        } | null,
        offer: post.offer as {
          couponCode?: string;
          redeemOnlineUrl?: string;
          termsConditions?: string;
        } | null,
        mediaItems: post.mediaItems as
          | { googleUrl: string; mediaFormat: string }[]
          | null,
      });

      // Log the request for debugging
      logWarn("[PostPublisher] Creating Google post", {
        parentResourceName,
        request: JSON.stringify(googlePostRequest, null, 2),
      });

      // Check if we have video media (Google API may not support video via API)
      const hasVideoMedia =
        Array.isArray(googlePostRequest.media) &&
        googlePostRequest.media.some((m) => (m.mediaFormat ?? "") === "VIDEO");

      try {
        // Call Google API - throws GoogleApiError on failure
        return await googleCreatePost(
          parentResourceName,
          accessToken,
          googlePostRequest,
        );
      } catch (error) {
        if (isGoogleApiError(error)) {
          const apiError = error as GoogleApiError;

          // Log full error details
          logError("[PostPublisher] Google API error:", {
            code: apiError.code,
            status: apiError.status,
            message: apiError.message,
            responseBody: apiError.responseBody,
            hasVideoMedia,
          });

          // If it's a BAD_REQUEST and we have video, try without video
          if (apiError.code === "BAD_REQUEST" && hasVideoMedia === true) {
            logWarn(
              "[PostPublisher] Video upload failed, retrying without video...",
            );

            // Create request without video media (keep photos only)
            const requestWithoutVideo = {
              ...googlePostRequest,
              media: googlePostRequest.media?.filter(
                (m) => m.mediaFormat !== "VIDEO",
              ),
            };

            // If no media left, remove the media field entirely
            const mediaLen = requestWithoutVideo.media?.length ?? 0;
            if (mediaLen === 0) {
              delete requestWithoutVideo.media;
            }

            try {
              const result = await googleCreatePost(
                parentResourceName,
                accessToken,
                requestWithoutVideo,
              );

              // Update post to note that video was skipped
              await db
                .update(posts)
                .set({
                  errorMessage:
                    "Video could not be uploaded via API - Google Business Profile API may not support video uploads. Post published without video.",
                  updatedAt: new Date(),
                })
                .where(eq(posts.id, postId));

              logWarn("[PostPublisher] Post published without video");
              return result;
            } catch (retryError) {
              // If retry also fails, fall through to normal error handling
              logError(
                "[PostPublisher] Retry without video also failed:",
                retryError,
              );
            }
          }

          // 400 errors - bad request data, don't retry
          if (apiError.code === "BAD_REQUEST") {
            await db
              .update(posts)
              .set({
                state: "REJECTED",
                errorMessage: apiError.message,
                updatedAt: new Date(),
              })
              .where(eq(posts.id, postId));

            throw new NonRetriableError(
              `Google API error: ${apiError.message}`,
            );
          }

          // Auth errors - mark account as expired, don't retry
          if (
            apiError.code === "UNAUTHORIZED" ||
            apiError.code === "FORBIDDEN"
          ) {
            await db
              .update(googleAccounts)
              .set({ status: "expired", updatedAt: new Date() })
              .where(eq(googleAccounts.id, location.account.id));

            throw new NonRetriableError(
              `Google account authorization failed: ${apiError.toUserMessage()}`,
            );
          }

          // Rate limit / server errors - retryable
          if (apiError.isRetryable) {
            throw apiError;
          }

          // Other non-retryable errors
          throw new NonRetriableError(
            `Google API error: ${apiError.toUserMessage()}`,
          );
        }

        // Non-GoogleApiError - rethrow
        throw error;
      }
    });

    // Step 4: Update post in database with Google response
    await step.run("update-post-status", async () => {
      await db
        .update(posts)
        .set({
          googlePostId: googlePost.name,
          state: "LIVE",
          searchUrl: googlePost.searchUrl ?? null,
          publishedAt: new Date(),
          updatedAt: new Date(),
          errorMessage: null,
        })
        .where(eq(posts.id, postId));
    });

    return {
      success: true,
      postId,
      googlePostId: googlePost.name,
      state: "LIVE",
    };
  },
);

// ============================================================================
// Scheduled Post Function
// ============================================================================

export const handleScheduledPost = inngest.createFunction(
  {
    id: "handle-scheduled-post",
    name: "Handle Scheduled Post",
  },
  { event: "resource/post.scheduled" },
  async ({ event, step }) => {
    const { postId, locationId, scheduledAt } = event.data;

    // Wait until scheduled time
    await step.sleepUntil("wait-for-schedule", new Date(scheduledAt));

    // Verify post still exists and is still scheduled
    const post = await step.run("verify-post", async () => {
      const postRecord = await db.query.posts.findFirst({
        where: eq(posts.id, postId),
      });

      if (!postRecord) {
        return null;
      }

      // Only proceed if still in SCHEDULED state
      if (postRecord.state !== "SCHEDULED") {
        return null;
      }

      return postRecord;
    });

    if (!post) {
      return {
        success: false,
        reason: "Post not found or no longer scheduled",
      };
    }

    // Trigger the publish event
    await step.sendEvent("trigger-publish", {
      name: "resource/post.publish",
      data: {
        postId,
        locationId,
      },
    });

    return {
      success: true,
      postId,
      message: "Post publishing triggered",
    };
  },
);

// ============================================================================
// Delete Post Function
// ============================================================================

export const deletePost = inngest.createFunction(
  {
    id: "delete-post",
    name: "Delete Post from Google",
    retries: 2,
  },
  { event: "resource/post.delete" },
  async ({ event, step }) => {
    const { postId, locationId, googlePostId } = event.data;

    // Skip if no Google post ID (was never published)
    if (!googlePostId) {
      return { success: true, message: "No Google post to delete" };
    }

    // Step 1: Get access token
    const accessToken = await step.run("get-access-token", async () => {
      const location = await db.query.locations.findFirst({
        where: eq(locations.id, locationId),
        with: {
          account: true,
        },
      });

      if (!location) {
        throw new NonRetriableError(`Location not found: ${locationId}`);
      }

      const account = location.account;
      if (!account.refreshToken) {
        throw new NonRetriableError("No refresh token available");
      }

      const token = await getValidAccessToken({
        id: account.id,
        accessToken: account.accessToken ?? "",
        refreshToken: account.refreshToken,
        tokenExpiresAt: account.tokenExpiresAt,
      });

      if (token === undefined || token === null) {
        throw new NonRetriableError("Failed to get valid access token");
      }

      return token;
    });

    // Step 2: Delete from Google
    await step.run("delete-from-google", async () => {
      try {
        // googleDeletePost handles 404 internally (returns successfully)
        await googleDeletePost(googlePostId, accessToken);
      } catch (error) {
        if (isGoogleApiError(error)) {
          const apiError = error as GoogleApiError;

          // Auth errors - non-retryable
          if (
            apiError.code === "UNAUTHORIZED" ||
            apiError.code === "FORBIDDEN"
          ) {
            throw new NonRetriableError(
              `Google account authorization failed: ${apiError.toUserMessage()}`,
            );
          }

          // Rate limit / server errors - retryable
          if (apiError.isRetryable) {
            throw apiError;
          }

          // Other non-retryable errors
          throw new NonRetriableError(
            `Google API error: ${apiError.toUserMessage()}`,
          );
        }

        // Non-GoogleApiError - rethrow
        throw error;
      }
    });

    return {
      success: true,
      postId,
      googlePostId,
      message: "Post deleted from Google",
    };
  },
);
