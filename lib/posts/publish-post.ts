import "server-only";
import { logger } from "@/lib/logger";

import { eq, and } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/lib/db/schema";
import { posts, locations, suggestedPosts } from "@/lib/db/schema";
import {
  getValidAccessToken,
  isGoogleApiError,
  type GoogleApiError,
} from "@/lib/google/api-client";
import {
  createPost as createGooglePost,
  buildParentResourceName,
  type LocalPost,
  type LocalPostRequest,
} from "@/lib/google/posts";
import {
  buildLocalPostBody,
  validatePostInput,
} from "@/lib/google/local-posts";
import type {
  PostEventInput,
  PostOfferInput,
  PostTopicType,
} from "@/lib/google/local-post-types";

interface PublishLocalPostInput {
  db: PostgresJsDatabase<typeof schema>;
  locationId: string;
  summary: string;
  callToAction?: {
    actionType: string;
    url?: string | null;
  } | null;
  imageUrl?: string | null;
  suggestionId?: string | null;
  topicType?: PostTopicType;
  event?: PostEventInput | null;
  offer?: PostOfferInput | null;
}

interface PublishLocalPostResult {
  success: boolean;
  post: {
    id: string;
    summary: string;
    state: "LIVE" | "PROCESSING" | "REJECTED";
    searchUrl: string | null;
    publishedAt: string | null;
    createdAt: string;
  };
}

/**
 * Server-only function that executes publishing a post to Google Business Profile
 * and saves it into the local database.
 * Ownership is verified by callers prior to invoking this function.
 */
export async function publishLocalPost({
  db,
  locationId,
  summary,
  callToAction,
  imageUrl,
  suggestionId,
  topicType = "STANDARD",
  event,
  offer,
}: PublishLocalPostInput): Promise<PublishLocalPostResult> {
  const postEvent = topicType === "STANDARD" ? null : (event ?? null);
  const postOffer = topicType === "OFFER" ? (offer ?? null) : null;
  // 1. Validate input rules
  const validation = validatePostInput({
    summary,
    callToAction: callToAction
      ? {
          actionType: callToAction.actionType,
          url: callToAction.url ?? undefined,
        }
      : undefined,
    imageUrl: imageUrl ?? undefined,
    topicType,
    event: postEvent,
  });

  if (!validation.isValid) {
    throw new Error(validation.errors.join("; "));
  }

  // 2. Fetch location and Google account
  const location = await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
    with: {
      account: true,
    },
  });

  if (!location) {
    throw new Error("Location not found");
  }

  if (!location.googleLocationId) {
    throw new Error("Location is not synced with Google Business Profile");
  }

  const account = location.account;
  if (!account?.refreshToken) {
    throw new Error("Google account not connected or missing refresh token");
  }

  // 3. Get fresh access token
  const accessToken = await getValidAccessToken({
    id: account.id,
    accessToken: account.accessToken ?? "",
    refreshToken: account.refreshToken,
    tokenExpiresAt: account.tokenExpiresAt,
  });

  if (!accessToken) {
    throw new Error("Failed to obtain valid Google access token");
  }

  // 4. Build Google parent resource name and post body
  const parentResourceName = buildParentResourceName(
    location.googleLocationId,
    account.googleAccountId ?? undefined,
  );

  const postBody = buildLocalPostBody({
    summary,
    callToAction: callToAction
      ? {
          actionType: callToAction.actionType,
          url: callToAction.url ?? undefined,
        }
      : undefined,
    imageUrl:
      imageUrl && imageUrl.trim().length > 0 ? imageUrl.trim() : undefined,
    languageCode: /[\u0600-\u06FF]/.test(summary) ? "ar" : "en",
    topicType,
    event: postEvent,
    offer: postOffer,
  });

  // 5. Publish immediately to Google
  let googlePost: LocalPost;
  try {
    googlePost = await createGooglePost(
      parentResourceName,
      accessToken,
      postBody as LocalPostRequest,
    );
  } catch (error) {
    if (isGoogleApiError(error)) {
      const apiError = error as GoogleApiError;
      let details = apiError.message;
      if (apiError.responseBody) {
        try {
          const bodyObj = JSON.parse(apiError.responseBody);
          if (bodyObj.error?.message) {
            details = bodyObj.error.message;
          }
        } catch {
          // Keep default message
        }
      }

      const lower = details.toLowerCase();
      if (
        lower.includes("media") ||
        lower.includes("image") ||
        lower.includes("download") ||
        lower.includes("url")
      ) {
        throw new Error(
          `Google could not fetch the image URL. Ensure it is public and HTTPS: ${details}`,
          { cause: error },
        );
      }

      if (
        lower.includes("policy") ||
        lower.includes("rejected") ||
        lower.includes("prohibited")
      ) {
        throw new Error(
          `Google rejected the post due to content policy: ${details}`,
          { cause: error },
        );
      }

      if (apiError.code === "UNAUTHORIZED" || apiError.code === "FORBIDDEN") {
        throw new Error(
          "Google authorization failed. Please reconnect your Google account.",
          { cause: error },
        );
      }

      if (apiError.code === "BAD_REQUEST") {
        // Google's field violations say which argument was wrong; the toast keeps the short message.
        logger.warn({
          action: "publishPost",
          error: "Google rejected local post",
          topicType: postBody.topicType,
          response: apiError.responseBody?.slice(0, 2000),
        });
        throw new Error(`Google rejected the post input: ${details}`, {
          cause: error,
        });
      }

      throw new Error(apiError.toUserMessage() || details, { cause: error });
    }
    throw error;
  }

  // 6. Map fields the way sync-posts does and insert into posts table
  const mappedState =
    googlePost.state === "REJECTED"
      ? "REJECTED"
      : googlePost.state === "PROCESSING"
        ? "PROCESSING"
        : "LIVE";

  const mediaItems =
    Array.isArray(googlePost.media) && googlePost.media.length > 0
      ? googlePost.media
          .map((m) => ({
            googleUrl: m.googleUrl || m.sourceUrl || "",
            mediaFormat: m.mediaFormat || "PHOTO",
          }))
          .filter((m) => Boolean(m.googleUrl))
      : imageUrl && imageUrl.trim().length > 0
        ? [{ googleUrl: imageUrl.trim(), mediaFormat: "PHOTO" }]
        : [];

  const [newPost] = await db
    .insert(posts)
    .values({
      locationId,
      googlePostId: googlePost.name,
      summary: googlePost.summary || summary,
      topicType,
      event: postEvent
        ? {
            title: postEvent.title.trim(),
            schedule: {
              startDate: postEvent.startDate,
              startTime: postEvent.startTime,
              endDate: postEvent.endDate,
              endTime: postEvent.endTime,
            },
          }
        : null,
      offer: postOffer,
      state: mappedState,
      searchUrl: googlePost.searchUrl ?? null,
      callToAction: googlePost.callToAction ?? postBody.callToAction ?? null,
      mediaItems,
      publishedAt: googlePost.createTime
        ? new Date(googlePost.createTime)
        : new Date(),
      updatedAt: new Date(),
    })
    // A concurrent sync may have inserted the same Google post already.
    .onConflictDoUpdate({
      target: posts.googlePostId,
      set: { state: mappedState, updatedAt: new Date() },
    })
    .returning();

  // 7. If suggestionId is given, mark that suggested_post approved
  if (suggestionId) {
    await db
      .update(suggestedPosts)
      .set({
        status: "approved",
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(suggestedPosts.id, suggestionId),
          eq(suggestedPosts.locationId, locationId),
        ),
      );
  }

  return {
    success: true,
    post: {
      id: newPost.id,
      summary: newPost.summary,
      state: mappedState,
      searchUrl: newPost.searchUrl,
      publishedAt: newPost.publishedAt?.toISOString() ?? null,
      createdAt: newPost.createdAt.toISOString(),
    },
  };
}
