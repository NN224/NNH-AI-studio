// app/actions/reviews.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq, and, inArray } from "drizzle-orm";
import { z } from "zod";
import {
  agentActions,
  googleAccounts,
  locations,
  reviews,
} from "@/lib/db/schema";
import { createSafeAction, type ActionContext } from "@/lib/safe-action";
import {
  createMyBusinessClient,
  isRateLimitError,
  isGoogleApiError,
  getValidAccessToken,
  buildResourceName,
} from "@/lib/google/api-client";
import { getLocationReviews } from "@/app/data/reviews";
import { ERROR_CODES, UserFacingError } from "@/lib/errors";
import { logError, logInfo, logWarn } from "@/lib/logger";
import { getPendingReplyActionIdsForReview } from "@/lib/reviews/review-agent-actions";
import { validateReviewBatchSelection } from "@/lib/reviews/review-batch-validation";
import { assertFeature } from "@/lib/billing-gate";
import { checkSyncCooldown, formatCooldownWait } from "@/lib/sync/cooldown";
import { getEntitlementsForProfile } from "@/app/data/subscription";

// ==================== ZOD SCHEMAS ====================

const replySchema = z.object({
  reviewId: z.string().uuid("Invalid review ID"),
  replyText: z
    .string()
    .min(1, "Reply cannot be empty")
    .max(4096, "Reply is too long (max 4096 characters)"),
});

// Note: Pagination schema removed - data fetching moved to DAL (app/data/reviews.ts)

const syncReviewsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

// ==================== TYPES ====================

// Note: Data fetching types (PaginatedReviewsResult, etc.) removed - moved to DAL (app/data/reviews.ts)
// Only mutation-related types remain here

// ==================== SAFE ACTIONS (MUTATIONS ONLY) ====================
// Note: All read operations moved to DAL (app/data/reviews.ts)
// Only mutation actions (create, update, delete) remain in this file.

/**
 * Reply to a review (alias: replyToReviewAction)
 * Post a reply to a Google Business Profile review
 * Includes full ownership verification chain: User → GoogleAccount → Location → Review
 */
interface ExecutePostReplyParams {
  db: ActionContext["db"];
  review: {
    id: string;
    googleReviewId: string | null;
    googleReviewName: string | null;
    locationId: string;
  };
  replyText: string;
  googleAccountId: string | null;
  googleLocationId: string | null;
  accessToken: string;
  userId: string;
}

function isAuthFailure(error: unknown): boolean {
  if (isGoogleApiError(error)) {
    return (
      error.code === "UNAUTHORIZED" ||
      error.code === "FORBIDDEN" ||
      error.status === 401 ||
      error.status === 403
    );
  }
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes("reconnect") ||
      msg.includes("unauthorized") ||
      msg.includes("permission denied") ||
      msg.includes("token refresh failed") ||
      msg.includes("authorization has expired")
    );
  }
  return false;
}

/**
 * Shared internal helper for posting reply to Google API and updating DB
 */
async function executePostReply({
  db,
  review,
  replyText,
  googleAccountId,
  googleLocationId,
  accessToken,
  userId,
}: ExecutePostReplyParams): Promise<void> {
  // Use the full review name from Google if available, otherwise build it
  let reviewName: string = review.googleReviewName ?? "";

  if (reviewName.trim() === "") {
    const accountId = (googleAccountId ?? "").trim();
    const locId = (googleLocationId ?? "").trim();
    if (accountId === "" || locId === "") {
      throw new Error("Location has no Google account or location ID");
    }
    const parentName = buildResourceName(accountId, locId);
    reviewName = `${parentName}/reviews/${review.googleReviewId}`;
  }

  const mybusiness = createMyBusinessClient(accessToken);
  await mybusiness.accounts.locations.reviews.updateReply({
    name: reviewName,
    requestBody: {
      comment: replyText,
    },
  });

  // Update database
  await db
    .update(reviews)
    .set({
      reply: replyText,
      isReplied: true,
    })
    .where(eq(reviews.id, review.id));

  // Update any pending agent approval actions
  const pendingReplyActions = await db
    .select({
      id: agentActions.id,
      actionData: agentActions.actionData,
    })
    .from(agentActions)
    .where(
      and(
        eq(agentActions.locationId, review.locationId),
        eq(agentActions.actionType, "reply_to_review"),
        eq(agentActions.status, "pending_approval"),
      ),
    );

  const pendingActionIds = getPendingReplyActionIdsForReview(
    pendingReplyActions,
    review.id,
  );

  if (pendingActionIds.length > 0) {
    await db
      .update(agentActions)
      .set({
        status: "executed",
        userDecision: "approve",
        decidedAt: new Date(),
        decidedBy: userId,
        executedAt: new Date(),
        executionResult: {
          source: "manual_post_reply",
          replyText,
        },
        outcomeSuccess: true,
        updatedAt: new Date(),
      })
      .where(inArray(agentActions.id, pendingActionIds));
  }
}

/**
 * Reply to a review (alias: replyToReviewAction)
 * Post a reply to a Google Business Profile review
 * Includes full ownership verification chain: User → GoogleAccount → Location → Review
 */
export const postReply = createSafeAction(replySchema, async (input, ctx) => {
  const { user, db, requestId } = ctx;
  const startTime = Date.now();

  logWarn("✏️ [Post Reply] Starting", {
    requestId,
    userId: user.id,
    reviewId: input.reviewId,
  });

  try {
    // Step 1: Verify ownership using centralized helper
    const isOwner = await ctx.helpers.verifyReviewOwnership(input.reviewId);
    if ((isOwner ?? false) !== true) {
      throw new Error(ERROR_CODES.PERMISSION_DENIED);
    }

    // Step 2: Get review data needed for the API call
    const reviewRows = await db
      .select({
        id: reviews.id,
        googleReviewId: reviews.googleReviewId,
        googleReviewName: reviews.googleReviewName,
        locationId: reviews.locationId,
        reply: reviews.reply,
        isReplied: reviews.isReplied,
      })
      .from(reviews)
      .where(eq(reviews.id, input.reviewId))
      .limit(1);

    if (reviewRows.length === 0) {
      logError("❌ [Post Reply] Review not found", {
        reviewId: input.reviewId,
      });
      throw new Error("Review not found");
    }

    const currentReview = reviewRows[0];

    // Guard against double posting: if already replied with the same text, return success without calling Google
    if (currentReview.isReplied && currentReview.reply === input.replyText) {
      logInfo("ℹ️ [Post Reply] Already replied with the same text, skipping", {
        reviewId: input.reviewId,
      });
      return { success: true };
    }

    // Step 3: Get location data
    const locationRows = await db
      .select({
        googleLocationId: locations.googleLocationId,
        accountId: locations.accountId,
      })
      .from(locations)
      .where(eq(locations.id, currentReview.locationId))
      .limit(1);

    if (locationRows.length === 0) {
      logError("❌ [Post Reply] Location not found", {
        locationId: currentReview.locationId,
      });
      throw new Error("Location not found");
    }
    const location = locationRows[0];

    // Step 4: Get Google account data (ownership already verified)
    const accountRows = await db
      .select({
        id: googleAccounts.id,
        googleAccountId: googleAccounts.googleAccountId,
        accessToken: googleAccounts.accessToken,
        refreshToken: googleAccounts.refreshToken,
        tokenExpiresAt: googleAccounts.tokenExpiresAt,
        status: googleAccounts.status,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.id, location.accountId))
      .limit(1);

    if (accountRows.length === 0) {
      logError("❌ [Post Reply] Google account not found", {
        accountId: location.accountId,
      });
      throw new Error("Google account not found");
    }

    const account = accountRows[0];

    // Step 5: Check account status
    if (account.status === "disconnected" || account.status === "expired") {
      logError("❌ [Post Reply] Account disconnected/expired", {
        accountId: account.id,
        status: account.status,
      });
      throw new Error(
        "Connection expired. Please reconnect your Google account in Settings",
      );
    }

    // Step 6: Get valid access token (refresh if needed)
    const accessToken = await getValidAccessToken(account);

    if (
      accessToken === null ||
      accessToken === undefined ||
      accessToken.trim() === ""
    ) {
      logError("❌ [Post Reply] Token refresh failed", {
        accountId: account.id,
      });
      throw new Error(
        "Could not reach Google right now. Please try again in a minute. If it keeps failing, reconnect Google in Settings.",
      );
    }

    // Step 7: Post reply using shared helper
    try {
      await executePostReply({
        db,
        review: currentReview,
        replyText: input.replyText,
        googleAccountId: account.googleAccountId,
        googleLocationId: location.googleLocationId,
        accessToken: accessToken as string,
        userId: user.id,
      });
    } catch (apiError) {
      if (isRateLimitError(apiError)) {
        logError("❌ [Post Reply] Rate limit exceeded", {
          userId: user.id,
        });
        throw new Error(
          "Rate limit exceeded. Please try again in a few minutes",
          { cause: apiError },
        );
      }
      const errorMessage =
        apiError instanceof Error
          ? apiError.message
          : "Unknown Google API error";
      logError("❌ [Post Reply] Google API error", {
        error: errorMessage,
        stack: apiError instanceof Error ? apiError.stack : undefined,
      });
      throw new Error(`Failed to post reply to Google: ${errorMessage}`, {
        cause: apiError,
      });
    }

    // Step 8: Revalidate paths
    revalidatePath(`/dashboard/locations/${currentReview.locationId}/reviews`);
    revalidatePath(`/dashboard/locations/${currentReview.locationId}/overview`);
    revalidatePath(`/dashboard/locations/${currentReview.locationId}/profile`);

    logInfo("✅ [Post Reply] Success", {
      userId: user.id,
      reviewId: input.reviewId,
      duration: `${Date.now() - startTime}ms`,
      requestId,
    });

    return { success: true };
  } catch (error) {
    logError("❌ [Post Reply] Failed", {
      timestamp: new Date().toISOString(),
      userId: user.id,
      reviewId: input.reviewId,
      duration: `${Date.now() - startTime}ms`,
      error: error instanceof Error ? error.message : String(error),
      requestId,
    });
    throw error;
  }
});

// ==================== BULK PUBLISH DRAFTS ACTION ====================

const publishReplyDraftsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  reviewIds: z
    .array(z.string().uuid("Invalid review ID"))
    .min(1, "At least one review ID is required")
    .max(50, "Maximum 50 review IDs allowed"),
});

/**
 * Bulk publish reply drafts to Google Business Profile reviews.
 * Verifies location ownership once, loads reviews by id AND locationId,
 * posts each reply reusing the shared Google API & DB logic,
 * sets reconnect: true on auth failure, and revalidates once at the end.
 */
export const publishReplyDraftsAction = createSafeAction(
  publishReplyDraftsSchema,
  async (
    input,
    ctx,
  ): Promise<{
    published: number;
    failed: Array<{ reviewId: string; reason: string }>;
    reconnect: boolean;
  }> => {
    const { user, db, requestId } = ctx;
    const startTime = Date.now();

    logWarn("🚀 [Publish Reply Drafts] Starting", {
      requestId,
      userId: user.id,
      locationId: input.locationId,
      reviewCount: input.reviewIds.length,
    });

    // Step 1: Verify location ownership once
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if ((isOwner ?? false) !== true) {
      throw new Error(ERROR_CODES.PERMISSION_DENIED);
    }

    // Step 2: Load reviews by id AND locationId (ignore ids not in that location)
    const uniqueReviewIds = Array.from(new Set(input.reviewIds));
    const matchingReviews = await db
      .select({
        id: reviews.id,
        googleReviewId: reviews.googleReviewId,
        googleReviewName: reviews.googleReviewName,
        locationId: reviews.locationId,
        reply: reviews.reply,
        isReplied: reviews.isReplied,
      })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, input.locationId),
          inArray(reviews.id, uniqueReviewIds),
        ),
      );

    // Filter to reviews that have a non-empty reply and isReplied = false
    const eligibleReviews = matchingReviews.filter(
      (r) => (r.reply ?? "").trim() !== "" && r.isReplied === false,
    );

    if (eligibleReviews.length === 0) {
      return {
        published: 0,
        failed: [],
        reconnect: false,
      };
    }

    // Step 3: Get location data
    const locationRows = await db
      .select({
        googleLocationId: locations.googleLocationId,
        accountId: locations.accountId,
      })
      .from(locations)
      .where(eq(locations.id, input.locationId))
      .limit(1);

    if (locationRows.length === 0) {
      throw new Error("Location not found");
    }
    const location = locationRows[0];

    // Step 4: Get Google account data
    const accountRows = await db
      .select({
        id: googleAccounts.id,
        googleAccountId: googleAccounts.googleAccountId,
        accessToken: googleAccounts.accessToken,
        refreshToken: googleAccounts.refreshToken,
        tokenExpiresAt: googleAccounts.tokenExpiresAt,
        status: googleAccounts.status,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.id, location.accountId))
      .limit(1);

    if (accountRows.length === 0) {
      throw new Error("Google account not found");
    }
    const account = accountRows[0];

    // Check account status
    if (account.status === "disconnected" || account.status === "expired") {
      logError("❌ [Publish Reply Drafts] Account disconnected/expired", {
        accountId: account.id,
        status: account.status,
      });
      return {
        published: 0,
        failed: [],
        reconnect: true,
      };
    }

    // Step 5: Get valid access token (fetch once)
    const accessToken = await getValidAccessToken(account);
    if (
      accessToken === null ||
      accessToken === undefined ||
      accessToken.trim() === ""
    ) {
      logError("❌ [Publish Reply Drafts] Token refresh failed", {
        accountId: account.id,
      });
      return {
        published: 0,
        failed: [],
        reconnect: true,
      };
    }

    // Step 6: Post replies to Google
    let published = 0;
    const failed: Array<{ reviewId: string; reason: string }> = [];
    let reconnect = false;

    for (const review of eligibleReviews) {
      try {
        await executePostReply({
          db,
          review,
          replyText: review.reply as string,
          googleAccountId: account.googleAccountId,
          googleLocationId: location.googleLocationId,
          accessToken,
          userId: user.id,
        });
        published++;
      } catch (err) {
        if (isAuthFailure(err)) {
          reconnect = true;
          failed.push({
            reviewId: review.id,
            reason:
              err instanceof Error
                ? err.message
                : "Google authorization expired. Reconnect required.",
          });
          break;
        }

        if (isRateLimitError(err)) {
          failed.push({
            reviewId: review.id,
            reason: "Rate limit exceeded. Please try again in a few minutes",
          });
        } else {
          const reason =
            err instanceof Error ? err.message : "Failed to post reply";
          failed.push({
            reviewId: review.id,
            reason,
          });
        }
      }
    }

    // Step 7: Revalidate once at the end
    revalidatePath(`/dashboard/locations/${input.locationId}/reviews`);
    if (published > 0) {
      revalidatePath(`/dashboard/locations/${input.locationId}/overview`);
      revalidatePath(`/dashboard/locations/${input.locationId}/profile`);
    }

    logInfo("✅ [Publish Reply Drafts] Complete", {
      userId: user.id,
      locationId: input.locationId,
      published,
      failedCount: failed.length,
      reconnect,
      duration: `${Date.now() - startTime}ms`,
      requestId,
    });

    return {
      published,
      failed,
      reconnect,
    };
  },
);

// ==================== DELETE REVIEW REPLY ACTION ====================

const deleteReviewReplySchema = z.object({
  reviewId: z.string().uuid("Invalid review ID"),
});

/**
 * Delete a review reply from Google Business Profile and clear local reply fields.
 */
export const deleteReviewReplyAction = createSafeAction(
  deleteReviewReplySchema,
  async (input, ctx): Promise<{ deleted: true }> => {
    const { user, db, requestId } = ctx;
    const startTime = Date.now();

    logWarn("🗑️ [Delete Review Reply] Starting", {
      requestId,
      userId: user.id,
      reviewId: input.reviewId,
    });

    // Step 1: Load the review
    const reviewRows = await db
      .select({
        id: reviews.id,
        googleReviewId: reviews.googleReviewId,
        googleReviewName: reviews.googleReviewName,
        locationId: reviews.locationId,
        reply: reviews.reply,
        isReplied: reviews.isReplied,
      })
      .from(reviews)
      .where(eq(reviews.id, input.reviewId))
      .limit(1);

    if (reviewRows.length === 0) {
      logError("❌ [Delete Review Reply] Review not found", {
        reviewId: input.reviewId,
      });
      throw new Error("Review not found");
    }
    const review = reviewRows[0];

    // Step 2: Verify ownership of its location
    const isOwner = await ctx.helpers.verifyLocationOwnership(
      review.locationId,
    );
    if ((isOwner ?? false) !== true) {
      logError("❌ [Delete Review Reply] Unauthorized", {
        userId: user.id,
        locationId: review.locationId,
      });
      throw new Error(ERROR_CODES.PERMISSION_DENIED);
    }

    // Step 3: Get location data
    const locationRows = await db
      .select({
        googleLocationId: locations.googleLocationId,
        accountId: locations.accountId,
      })
      .from(locations)
      .where(eq(locations.id, review.locationId))
      .limit(1);

    if (locationRows.length === 0) {
      logError("❌ [Delete Review Reply] Location not found", {
        locationId: review.locationId,
      });
      throw new Error("Location not found");
    }
    const location = locationRows[0];

    // Step 4: Get Google account data
    const accountRows = await db
      .select({
        id: googleAccounts.id,
        googleAccountId: googleAccounts.googleAccountId,
        accessToken: googleAccounts.accessToken,
        refreshToken: googleAccounts.refreshToken,
        tokenExpiresAt: googleAccounts.tokenExpiresAt,
        status: googleAccounts.status,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.id, location.accountId))
      .limit(1);

    if (accountRows.length === 0) {
      logError("❌ [Delete Review Reply] Google account not found", {
        accountId: location.accountId,
      });
      throw new Error("Google account not found");
    }
    const account = accountRows[0];

    if (account.status === "disconnected" || account.status === "expired") {
      logError("❌ [Delete Review Reply] Account disconnected/expired", {
        accountId: account.id,
        status: account.status,
      });
      throw new Error(
        "Connection expired. Please reconnect your Google account in Settings",
      );
    }

    // Step 5: Get valid access token
    const accessToken = await getValidAccessToken(account);
    if (
      accessToken === null ||
      accessToken === undefined ||
      accessToken.trim() === ""
    ) {
      logError("❌ [Delete Review Reply] Token refresh failed", {
        accountId: account.id,
      });
      throw new Error(
        "Could not reach Google right now. Please try again in a minute. If it keeps failing, reconnect Google in Settings.",
      );
    }

    // Step 6: Build review resource name (following how postReply builds it)
    let reviewName: string = review.googleReviewName ?? "";
    if (reviewName.trim() === "") {
      const accountId = (account.googleAccountId ?? "").trim();
      const locationId = (location.googleLocationId ?? "").trim();
      if (accountId === "" || locationId === "") {
        throw new Error("Location has no Google account or location ID");
      }
      const parentName = buildResourceName(accountId, locationId);
      reviewName = `${parentName}/reviews/${review.googleReviewId}`;
    }

    // Step 7: Call Google delete reply endpoint
    const mybusiness = createMyBusinessClient(accessToken);
    try {
      await mybusiness.accounts.locations.reviews.deleteReply({
        name: reviewName,
      });
    } catch (apiError) {
      // If Google reports NOT_FOUND, the reply may already be deleted on Google
      const isNotFound =
        isGoogleApiError(apiError) &&
        (apiError.code === "NOT_FOUND" || apiError.status === 404);

      if (!isNotFound) {
        if (isRateLimitError(apiError)) {
          logError("❌ [Delete Review Reply] Rate limit exceeded", {
            userId: user.id,
          });
          throw new Error(
            "Rate limit exceeded. Please try again in a few minutes",
            { cause: apiError },
          );
        }
        const errorMessage =
          apiError instanceof Error
            ? apiError.message
            : "Unknown Google API error";
        logError("❌ [Delete Review Reply] Google API error", {
          error: errorMessage,
          stack: apiError instanceof Error ? apiError.stack : undefined,
        });
        throw new Error(`Failed to delete reply from Google: ${errorMessage}`, {
          cause: apiError,
        });
      }
    }

    // Step 8: Update database
    await db
      .update(reviews)
      .set({
        reply: null,
        isReplied: false,
      })
      .where(eq(reviews.id, input.reviewId));

    // Step 9: Revalidate paths
    revalidatePath(`/dashboard/locations/${review.locationId}/reviews`);
    revalidatePath(`/dashboard/locations/${review.locationId}/overview`);
    revalidatePath(`/dashboard/locations/${review.locationId}/profile`);

    logInfo("✅ [Delete Review Reply] Success", {
      userId: user.id,
      reviewId: input.reviewId,
      duration: `${Date.now() - startTime}ms`,
      requestId,
    });

    return { deleted: true as const };
  },
);

/**
 * Fetch and sync reviews from Google Business Profile
 * Includes ownership verification: User → GoogleAccount → Location
 */
export const fetchAndSyncReviews = createSafeAction(
  syncReviewsSchema,
  async (input, ctx) => {
    const { user, db, requestId } = ctx;
    const startTime = Date.now();

    logWarn("✏️ [Sync Reviews] Starting", {
      requestId,
      userId: user.id,
      locationId: input.locationId,
    });

    try {
      // Step 1: Verify ownership
      const isOwner = await ctx.helpers.verifyLocationOwnership(
        input.locationId,
      );
      if ((isOwner ?? false) !== true) {
        logError("❌ [Sync Reviews] Unauthorized", {
          userId: user.id,
          locationId: input.locationId,
        });
        throw new Error(ERROR_CODES.PERMISSION_DENIED);
      }

      // Step 2: Get location account ID and lastSyncAt for the event payload
      const [location] = await db
        .select({
          id: locations.id,
          accountId: locations.accountId,
          lastSyncAt: locations.lastSyncAt,
        })
        .from(locations)
        .where(eq(locations.id, input.locationId))
        .limit(1);

      if (location === undefined) {
        logError("❌ [Sync Reviews] Location not found", {
          locationId: input.locationId,
        });
        throw new Error("Location not found");
      }

      // Apply cooldown based on plan
      const entitlements = await getEntitlementsForProfile(user.id);
      const cooldown = checkSyncCooldown(
        location.lastSyncAt,
        entitlements.plan,
      );

      if (!cooldown.allowed) {
        throw new UserFacingError(
          formatCooldownWait(cooldown.remainingMinutes),
        );
      }

      // Step 3: Trigger background sync
      await ctx.helpers.triggerEvent("app/sync.location_reviews", {
        locationId: input.locationId,
        accountId: location.accountId,
      });

      revalidatePath(`/dashboard/locations/${input.locationId}/reviews`);

      logInfo("✅ [Sync Reviews] Triggered", {
        userId: user.id,
        locationId: input.locationId,
        duration: `${Date.now() - startTime}ms`,
        requestId,
      });

      return {
        triggered: true,
        message: "Review sync started. Updates may take a few minutes.",
      };
    } catch (error) {
      logError("❌ [Sync Reviews] Failed", {
        timestamp: new Date().toISOString(),
        userId: user.id,
        locationId: input.locationId,
        duration: `${Date.now() - startTime}ms`,
        error: error instanceof Error ? error.message : String(error),
        requestId,
      });
      throw error;
    }
  },
);

// ==================== BATCH REPLY ACTION ====================

const triggerBatchReplySchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  reviewIds: z
    .array(z.string().uuid("Invalid review ID"))
    .min(1, "At least one review is required"),
  mode: z.enum(["draft", "auto_post"]).optional(),
});

/**
 * Trigger batch reply generation for multiple reviews
 * Sends event to Inngest for background processing
 */
export const triggerBatchReplyAction = createSafeAction(
  triggerBatchReplySchema,
  async (input, ctx) => {
    const { user } = ctx;

    const mode = input.mode ?? "draft";
    if (mode === "auto_post") {
      await assertFeature(user.id, "autoReply");
    }

    // Verify location ownership
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if ((isOwner ?? false) !== true) {
      throw new Error(ERROR_CODES.PERMISSION_DENIED);
    }

    const reviewSelection = validateReviewBatchSelection(input.reviewIds, []);
    const matchingReviews = await ctx.db
      .select({ id: reviews.id })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, input.locationId),
          inArray(reviews.id, reviewSelection.uniqueReviewIds),
        ),
      )
      .limit(reviewSelection.uniqueReviewIds.length);

    const validatedSelection = validateReviewBatchSelection(
      reviewSelection.uniqueReviewIds,
      matchingReviews.map((review) => review.id),
    );

    if (!validatedSelection.isValid) {
      throw new Error(
        "One or more selected reviews do not belong to this location.",
      );
    }

    // Trigger Inngest event for background processing
    await ctx.helpers.triggerEvent("app/review.batch_reply", {
      locationId: input.locationId,
      reviewIds: validatedSelection.uniqueReviewIds,
      userId: user.id,
      mode,
    });

    return {
      success: true,
      message: `Generating replies for ${validatedSelection.uniqueReviewIds.length} reviews. This may take a moment.`,
      reviewCount: validatedSelection.uniqueReviewIds.length,
    };
  },
);

// ==================== READ OPERATIONS MOVED TO DAL ====================
// NOTE: Initial page load should use DAL (app/data/reviews.ts) in Server Components.
// getReviewsPageAction is kept for "Load More" pagination and client-side filtering in Client Components.
//
// TODO: Consider migrating to searchParams in URL for better SEO:
// - Use router.push() with searchParams for filters
// - Server Component will read searchParams and fetch via DAL
// - Remove this action once migration is complete
// ====================

/**
 * Get reviews page with pagination (for client-side pagination/loading more)
 *
 * NOTE: Initial page load should use DAL (app/data/reviews.ts) in Server Component.
 * This action is kept for "Load More" button and client-side filtering.
 */
const getReviewsPageSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().positive().max(100).default(20),
  filter: z.enum(["all", "pending", "replied", "negative"]).optional(),
  search: z.string().optional(),
  sortBy: z
    .enum([
      "date_desc",
      "date_asc",
      "rating_desc",
      "rating_asc",
      "pending_first",
    ])
    .optional()
    .default("date_desc"),
});

export const getReviewsPageAction = createSafeAction(
  getReviewsPageSchema,
  async (input, ctx) => {
    const { helpers } = ctx;
    const {
      locationId,
      page = 1,
      pageSize = 20,
      filter,
      search,
      sortBy = "date_desc",
    } = input;

    // Verify ownership
    if (!(await helpers.verifyLocationOwnership(locationId))) {
      throw new Error(ERROR_CODES.PERMISSION_DENIED);
    }

    const data = await getLocationReviews({
      locationId,
      page,
      pageSize,
      filter,
      search,
      sortBy,
    });

    if (!data) {
      throw new Error("Failed to load reviews");
    }

    return data;
  },
);

// ==================== RELATED ACTIONS IN OTHER FILES ====================
// generateAIResponse (generateAiReplyAction) - Located in app/actions/ai-reply.ts
// Used for generating AI-powered replies to reviews
// Import: import { generateAIResponse } from "@/app/actions/ai-reply";
