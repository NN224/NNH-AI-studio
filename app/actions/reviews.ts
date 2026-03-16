// app/actions/reviews.ts
"use server";

import { revalidatePath } from "next/cache";
import {
  eq,
  and,
  desc,
  asc,
  count,
  lte,
  or,
  ilike,
  inArray,
} from "drizzle-orm";
import { z } from "zod";
import {
  agentActions,
  googleAccounts,
  locations,
  reviews,
} from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import {
  createMyBusinessClient, // <--- استيراد الدالة المصححة
  isRateLimitError,
  getValidAccessToken,
  buildResourceName,
} from "@/lib/google/api-client";
import { ERROR_CODES } from "@/lib/errors";
import { logError, logInfo, logWarn } from "@/lib/logger";
import { getPendingReplyActionIdsForReview } from "@/lib/reviews/review-agent-actions";
import { validateReviewBatchSelection } from "@/lib/reviews/review-batch-validation";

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
    const review = await db
      .select({
        id: reviews.id,
        googleReviewId: reviews.googleReviewId,
        googleReviewName: reviews.googleReviewName,
        locationId: reviews.locationId,
      })
      .from(reviews)
      .where(eq(reviews.id, input.reviewId))
      .limit(1);

    if (review.length === 0) {
      logError("❌ [Post Reply] Review not found", {
        reviewId: input.reviewId,
      });
      throw new Error("Review not found");
    }

    // Step 3: Get location data
    const location = await db
      .select({
        googleLocationId: locations.googleLocationId,
        accountId: locations.accountId,
      })
      .from(locations)
      .where(eq(locations.id, review[0].locationId))
      .limit(1);

    if (location.length === 0) {
      logError("❌ [Post Reply] Location not found", {
        locationId: review[0].locationId,
      });
      throw new Error("Location not found");
    }

    // Step 4: Get Google account data (ownership already verified)
    const googleAccount = await db
      .select({
        id: googleAccounts.id,
        googleAccountId: googleAccounts.googleAccountId,
        accessToken: googleAccounts.accessToken,
        refreshToken: googleAccounts.refreshToken,
        tokenExpiresAt: googleAccounts.tokenExpiresAt,
        status: googleAccounts.status,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.id, location[0].accountId))
      .limit(1);

    if (googleAccount.length === 0) {
      logError("❌ [Post Reply] Google account not found", {
        accountId: location[0].accountId,
      });
      throw new Error("Google account not found");
    }

    const account = googleAccount[0];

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

    if ((accessToken ?? "").trim() === "") {
      await db
        .update(googleAccounts)
        .set({ status: "expired", updatedAt: new Date() })
        .where(eq(googleAccounts.id, account.id));
      logError("❌ [Post Reply] Token refresh failed", {
        accountId: account.id,
      });
      throw new Error("Token expired. Please reconnect your Google account");
    }

    // Step 7: Post reply to Google API (accessToken validated above)
    const mybusiness = createMyBusinessClient(accessToken as string);

    try {
      // Use the full review name from Google if available, otherwise build it
      let reviewName: string = review[0].googleReviewName ?? "";

      if (reviewName.trim() === "") {
        // Fallback: Build review name manually
        const accountId = (account.googleAccountId ?? "").trim();
        const locationId = (location[0].googleLocationId ?? "").trim();
        if (accountId === "" || locationId === "") {
          throw new Error("Location has no Google account or location ID");
        }
        const parentName = buildResourceName(accountId, locationId);
        reviewName = `${parentName}/reviews/${review[0].googleReviewId}`;
      }

      await mybusiness.accounts.locations.reviews.updateReply({
        name: reviewName,
        requestBody: {
          comment: input.replyText,
        },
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

    // Step 8: Update database
    await db
      .update(reviews)
      .set({
        reply: input.replyText,
        isReplied: true,
      })
      .where(eq(reviews.id, input.reviewId));

    const pendingReplyActions = await db
      .select({
        id: agentActions.id,
        actionData: agentActions.actionData,
      })
      .from(agentActions)
      .where(
        and(
          eq(agentActions.locationId, review[0].locationId),
          eq(agentActions.actionType, "reply_to_review"),
          eq(agentActions.status, "pending_approval"),
        ),
      );

    const pendingActionIds = getPendingReplyActionIdsForReview(
      pendingReplyActions,
      input.reviewId,
    );

    if (pendingActionIds.length > 0) {
      await db
        .update(agentActions)
        .set({
          status: "executed",
          userDecision: "approve",
          decidedAt: new Date(),
          decidedBy: user.id,
          executedAt: new Date(),
          executionResult: {
            source: "manual_post_reply",
            replyText: input.replyText,
          },
          outcomeSuccess: true,
          updatedAt: new Date(),
        })
        .where(inArray(agentActions.id, pendingActionIds));
    }

    revalidatePath(`/dashboard/locations/${review[0].locationId}/reviews`);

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

      // Step 2: Get location account ID for the event payload
      const location = await db
        .select({
          id: locations.id,
          accountId: locations.accountId,
        })
        .from(locations)
        .where(eq(locations.id, input.locationId))
        .limit(1);

      if (location.length === 0) {
        logError("❌ [Sync Reviews] Location not found", {
          locationId: input.locationId,
        });
        throw new Error("Location not found");
      }

      // Step 3: Trigger background sync
      await ctx.helpers.triggerEvent("app/sync.location_reviews", {
        locationId: input.locationId,
        accountId: location[0].accountId,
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
});

/**
 * Trigger batch reply generation for multiple reviews
 * Sends event to Inngest for background processing
 */
export const triggerBatchReplyAction = createSafeAction(
  triggerBatchReplySchema,
  async (input, ctx) => {
    const { user } = ctx;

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
    const { db, helpers } = ctx;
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

    // Build filtering conditions
    const conditions = [eq(reviews.locationId, locationId)];

    if (filter === "pending") {
      conditions.push(eq(reviews.isReplied, false));
    } else if (filter === "replied") {
      conditions.push(eq(reviews.isReplied, true));
    } else if (filter === "negative") {
      conditions.push(lte(reviews.starRating, 3));
    }

    const searchTrimmed = (search ?? "").trim();
    if (searchTrimmed !== "") {
      const searchPattern = `%${searchTrimmed}%`;
      conditions.push(
        or(
          ilike(reviews.reviewerName, searchPattern),
          ilike(reviews.comment, searchPattern),
        )!,
      );
    }

    const whereClause =
      conditions.length === 1 ? conditions[0] : and(...conditions);

    // Get counts
    const [{ totalCount }] = await db
      .select({ totalCount: count() })
      .from(reviews)
      .where(eq(reviews.locationId, locationId));

    const [{ repliedCount }] = await db
      .select({ repliedCount: count() })
      .from(reviews)
      .where(
        and(eq(reviews.locationId, locationId), eq(reviews.isReplied, true)),
      );

    const [{ filteredCount }] = await db
      .select({ filteredCount: count() })
      .from(reviews)
      .where(whereClause);

    const pendingCount = Number(totalCount) - Number(repliedCount);

    // Calculate pagination
    const offset = (page - 1) * pageSize;

    // Build sort order based on sortBy parameter
    const getOrderBy = (): ReturnType<typeof desc>[] => {
      switch (sortBy) {
        case "date_asc":
          return [asc(reviews.reviewDate)];
        case "rating_desc":
          return [desc(reviews.starRating), desc(reviews.reviewDate)];
        case "rating_asc":
          return [asc(reviews.starRating), desc(reviews.reviewDate)];
        case "pending_first":
          return [asc(reviews.isReplied), desc(reviews.reviewDate)];
        case "date_desc":
        default:
          return [desc(reviews.reviewDate)];
      }
    };

    // Fetch paginated reviews
    const reviewsData = await db
      .select({
        id: reviews.id,
        locationId: reviews.locationId,
        googleReviewId: reviews.googleReviewId,
        reviewerName: reviews.reviewerName,
        reviewerPhotoUrl: reviews.reviewerPhotoUrl,
        starRating: reviews.starRating,
        comment: reviews.comment,
        reply: reviews.reply,
        isReplied: reviews.isReplied,
        reviewDate: reviews.reviewDate,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .where(whereClause)
      .orderBy(...getOrderBy())
      .limit(pageSize)
      .offset(offset);

    // Get location for average rating
    const [locationData] = await db
      .select({
        averageRating: locations.averageRating,
      })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);

    const averageRating =
      (locationData?.averageRating ?? "").trim() !== ""
        ? parseFloat(locationData.averageRating as string)
        : 0;

    // Determine if there are more pages
    const hasMore = offset + reviewsData.length < Number(filteredCount);

    return {
      reviews: reviewsData,
      totalCount: Number(totalCount),
      filteredCount: Number(filteredCount),
      pendingCount: Number(pendingCount),
      repliedCount: Number(repliedCount),
      averageRating,
      hasMore,
      page,
      pageSize,
    };
  },
);

// ==================== RELATED ACTIONS IN OTHER FILES ====================
// generateAIResponse (generateAiReplyAction) - Located in app/actions/ai-reply.ts
// Used for generating AI-powered replies to reviews
// Import: import { generateAIResponse } from "@/app/actions/ai-reply";
