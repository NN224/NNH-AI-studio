// app/actions/reviews.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq, and, desc, count, lt, or, ilike } from "drizzle-orm";
import { z } from "zod";
import {
  googleAccounts,
  locations,
  reviews,
  type LocationSettings,
} from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import {
  createMyBusinessClient, // <--- استيراد الدالة المصححة
  isRateLimitError,
  parseStarRating,
  getValidAccessToken,
  buildResourceName,
  type GoogleReview,
} from "@/lib/google/api-client";

// ==================== ZOD SCHEMAS ====================

const replySchema = z.object({
  reviewId: z.string().uuid("Invalid review ID"),
  replyText: z
    .string()
    .min(1, "Reply cannot be empty")
    .max(4096, "Reply is too long (max 4096 characters)"),
});

// Note: Pagination schema removed - data fetching moved to DAL (app/data/reviews.ts)

const autoReplySettingsSchema = z.object({
  enabled: z.boolean(),
  rules: z.object({
    fiveStar: z.object({
      action: z.enum(["auto", "manual"]),
      tone: z.enum(["friendly", "grateful"]),
      delay: z.enum(["immediate", "1h"]),
    }),
    fourStar: z.object({
      action: z.enum(["auto", "manual"]),
      tone: z.enum(["professional"]),
      delay: z.enum(["1h", "6h"]),
    }),
    threeStar: z.object({
      action: z.literal("manual"),
      notify: z.boolean(),
    }),
    negative: z.object({
      action: z.literal("manual"),
      notifyEmail: z.boolean(),
    }),
  }),
});

const saveSettingsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  settings: autoReplySettingsSchema,
});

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

  console.warn("✏️ [Post Reply] Starting", {
    requestId,
    userId: user.id,
    reviewId: input.reviewId,
  });

  try {
    // Step 1: Verify ownership using centralized helper
    const isOwner = await ctx.helpers.verifyReviewOwnership(input.reviewId);
    if (!isOwner) {
      throw new Error("Review not found or permission denied");
    }

    // Step 2: Get review data needed for the API call
    const review = await db
      .select({
        id: reviews.id,
        googleReviewId: reviews.googleReviewId,
        locationId: reviews.locationId,
      })
      .from(reviews)
      .where(eq(reviews.id, input.reviewId))
      .limit(1);

    if (review.length === 0) {
      console.error("❌ [Post Reply] Review not found", {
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
      console.error("❌ [Post Reply] Location not found", {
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
      console.error("❌ [Post Reply] Google account not found", {
        accountId: location[0].accountId,
      });
      throw new Error("Google account not found");
    }

    const account = googleAccount[0];

    // Step 5: Check account status
    if (account.status === "disconnected" || account.status === "expired") {
      console.error("❌ [Post Reply] Account disconnected/expired", {
        accountId: account.id,
        status: account.status,
      });
      throw new Error(
        "Connection expired. Please reconnect your Google account in Settings",
      );
    }

    // Step 6: Get valid access token (refresh if needed)
    const accessToken = await getValidAccessToken(account);

    if (!accessToken) {
      await db
        .update(googleAccounts)
        .set({ status: "expired", updatedAt: new Date() })
        .where(eq(googleAccounts.id, account.id));
      console.error("❌ [Post Reply] Token refresh failed", {
        accountId: account.id,
      });
      throw new Error("Token expired. Please reconnect your Google account");
    }

    // Step 7: Post reply to Google API
    const mybusiness = createMyBusinessClient(accessToken);

    try {
      const parentName = buildResourceName(
        account.googleAccountId,
        location[0].googleLocationId,
      );
      const reviewName = `${parentName}/reviews/${review[0].googleReviewId}`;

      await mybusiness.accounts.locations.reviews.updateReply({
        name: reviewName,
        requestBody: {
          comment: input.replyText,
        },
      });
    } catch (apiError) {
      if (isRateLimitError(apiError)) {
        console.error("❌ [Post Reply] Rate limit exceeded", {
          userId: user.id,
        });
        throw new Error(
          "Rate limit exceeded. Please try again in a few minutes",
        );
      }
      const errorMessage =
        apiError instanceof Error
          ? apiError.message
          : "Unknown Google API error";
      console.error("❌ [Post Reply] Google API error", {
        error: errorMessage,
        stack: apiError instanceof Error ? apiError.stack : undefined,
      });
      throw new Error(`Failed to post reply to Google: ${errorMessage}`);
    }

    // Step 8: Update database
    await db
      .update(reviews)
      .set({
        reply: input.replyText,
        isReplied: true,
      })
      .where(eq(reviews.id, input.reviewId));

    revalidatePath(`/dashboard/locations/${review[0].locationId}/reviews`);

    console.warn("✅ [Post Reply] Success", {
      userId: user.id,
      reviewId: input.reviewId,
      duration: `${Date.now() - startTime}ms`,
      requestId,
    });

    return { success: true };
  } catch (error) {
    console.error("❌ [Post Reply] Failed", {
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

    console.warn("✏️ [Sync Reviews] Starting", {
      requestId,
      userId: user.id,
      locationId: input.locationId,
    });

    try {
      // Step 1: Get location and verify it exists
      const location = await db
        .select({
          id: locations.id,
          googleLocationId: locations.googleLocationId,
          accountId: locations.accountId,
        })
        .from(locations)
        .where(eq(locations.id, input.locationId))
        .limit(1);

      if (location.length === 0) {
        console.error("❌ [Sync Reviews] Location not found", {
          locationId: input.locationId,
        });
        throw new Error("Location not found");
      }

      // Step 2: Get Google account and verify ownership
      const googleAccount = await db
        .select({
          id: googleAccounts.id,
          googleAccountId: googleAccounts.googleAccountId,
          accessToken: googleAccounts.accessToken,
          refreshToken: googleAccounts.refreshToken,
          tokenExpiresAt: googleAccounts.tokenExpiresAt,
          status: googleAccounts.status,
          profileId: googleAccounts.profileId,
        })
        .from(googleAccounts)
        .where(
          and(
            eq(googleAccounts.id, location[0].accountId),
            eq(googleAccounts.profileId, user.id), // ✅ Ownership verification
          ),
        )
        .limit(1);

      if (googleAccount.length === 0) {
        console.error("❌ [Sync Reviews] Unauthorized or no Google account", {
          userId: user.id,
          accountId: location[0].accountId,
        });
        throw new Error("You don't have permission to sync this location");
      }

      const account = googleAccount[0];

      // Step 3: Check account status
      if (account.status === "disconnected" || account.status === "expired") {
        console.error("❌ [Sync Reviews] Account disconnected/expired", {
          accountId: account.id,
          status: account.status,
        });
        throw new Error(
          "Connection expired. Please reconnect your Google account in Settings",
        );
      }

      // Step 4: Get valid access token (refresh if needed)
      const accessToken = await getValidAccessToken(account);

      if (!accessToken) {
        await db
          .update(googleAccounts)
          .set({ status: "expired", updatedAt: new Date() })
          .where(eq(googleAccounts.id, account.id));
        console.error("❌ [Sync Reviews] Token refresh failed", {
          accountId: account.id,
        });
        throw new Error("Token expired. Please reconnect your Google account");
      }

      // Step 5: Fetch reviews from Google API
      const mybusiness = createMyBusinessClient(accessToken);

      let syncedCount = 0;
      let pageToken: string | undefined;

      const validParent = buildResourceName(
        account.googleAccountId,
        location[0].googleLocationId,
      );

      do {
        try {
          const response = await mybusiness.accounts.locations.reviews.list({
            parent: validParent,
            pageSize: 50,
            pageToken,
          });

          const fetchedReviews = (response.data.reviews ||
            []) as GoogleReview[];
          pageToken = response.data.nextPageToken ?? undefined;

          for (const review of fetchedReviews) {
            if (!review.reviewId || !review.reviewer?.displayName) continue;

            const googleReviewId = review.reviewId;
            const starRating = parseStarRating(review.starRating);
            const reviewDate = review.createTime
              ? new Date(review.createTime)
              : new Date();

            const existing = await db
              .select({
                id: reviews.id,
                reply: reviews.reply,
                isReplied: reviews.isReplied,
              })
              .from(reviews)
              .where(eq(reviews.googleReviewId, googleReviewId))
              .limit(1);

            if (existing.length > 0) {
              // Get reply from Google, but preserve local reply if Google hasn't propagated it yet
              const googleReply = review.reviewReply?.comment ?? null;
              const localReply = existing[0].reply;
              const localIsReplied = existing[0].isReplied;

              // Use Google's reply if it exists, otherwise keep local reply (handles propagation delay)
              const finalReply = googleReply || localReply;
              // Preserve isReplied if: Google has reply, OR we have local reply, OR user manually marked as replied
              const finalIsReplied =
                !!googleReply || !!localReply || !!localIsReplied;

              await db
                .update(reviews)
                .set({
                  reviewerName: review.reviewer.displayName,
                  reviewerPhotoUrl: review.reviewer.profilePhotoUrl ?? null,
                  starRating,
                  comment: review.comment ?? null,
                  reply: finalReply,
                  isReplied: finalIsReplied,
                  reviewDate,
                })
                .where(eq(reviews.googleReviewId, googleReviewId));
            } else {
              await db.insert(reviews).values({
                locationId: location[0].id,
                googleReviewId,
                reviewerName: review.reviewer.displayName,
                reviewerPhotoUrl: review.reviewer.profilePhotoUrl ?? null,
                starRating,
                comment: review.comment ?? null,
                reply: review.reviewReply?.comment ?? null,
                isReplied: !!review.reviewReply?.comment,
                reviewDate,
              });
            }
            syncedCount++;
          }
        } catch (apiError) {
          if (isRateLimitError(apiError)) {
            console.error("❌ [Sync Reviews] Rate limit exceeded", {
              userId: user.id,
            });
            throw new Error(
              "Rate limit exceeded. Please try again in a few minutes",
            );
          }
          throw apiError;
        }
      } while (pageToken);

      // Step 6: Update last sync timestamp
      await db
        .update(locations)
        .set({ lastSyncAt: new Date() })
        .where(eq(locations.id, input.locationId));

      revalidatePath(`/dashboard/locations/${input.locationId}/reviews`);

      console.warn("✅ [Sync Reviews] Success", {
        userId: user.id,
        locationId: input.locationId,
        syncedCount,
        duration: `${Date.now() - startTime}ms`,
        requestId,
      });

      return { syncedCount };
    } catch (error) {
      console.error("❌ [Sync Reviews] Failed", {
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

/**
 * Save auto-reply settings for a location
 * Includes ownership verification: User → GoogleAccount → Location
 */
export const saveAutoReplySettings = createSafeAction(
  saveSettingsSchema,
  async (input, ctx) => {
    const { user, db, requestId } = ctx;
    const startTime = Date.now();

    console.warn("✏️ [Auto Reply Settings] Starting", {
      requestId,
      userId: user.id,
      locationId: input.locationId,
    });

    try {
      // Step 1: Get location
      const location = await db
        .select({ id: locations.id, accountId: locations.accountId })
        .from(locations)
        .where(eq(locations.id, input.locationId))
        .limit(1);

      if (location.length === 0) {
        console.error("❌ [Auto Reply Settings] Location not found", {
          locationId: input.locationId,
        });
        throw new Error("Location not found");
      }

      // Step 2: Get Google account and verify ownership
      const googleAccount = await db
        .select({ id: googleAccounts.id, profileId: googleAccounts.profileId })
        .from(googleAccounts)
        .where(
          and(
            eq(googleAccounts.id, location[0].accountId),
            eq(googleAccounts.profileId, user.id), // ✅ Ownership verification
          ),
        )
        .limit(1);

      if (googleAccount.length === 0) {
        console.error("❌ [Auto Reply Settings] Unauthorized", {
          userId: user.id,
          accountId: location[0].accountId,
        });
        throw new Error("You don't have permission to modify this location");
      }

      // Step 3: Save settings
      const settingsObject: LocationSettings = {
        autoReply: input.settings,
      };

      await db
        .update(locations)
        .set({ settings: settingsObject })
        .where(eq(locations.id, input.locationId));

      revalidatePath(`/dashboard/locations/${input.locationId}/reviews`);

      console.warn("✅ [Auto Reply Settings] Success", {
        userId: user.id,
        locationId: input.locationId,
        duration: `${Date.now() - startTime}ms`,
        requestId,
      });

      return { success: true };
    } catch (error) {
      console.error("❌ [Auto Reply Settings] Failed", {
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

// ==================== MUTATION ACTIONS ONLY ====================
// Note: All read operations (getReviewsAction, getReviewStatsAction, getReviewsPageAction)
// have been moved to the Data Access Layer (DAL): app/data/reviews.ts
// Only mutation actions (create, update, delete) remain in this file.

export type AutoReplySettings = z.infer<typeof autoReplySettingsSchema>;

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
    if (!isOwner) {
      throw new Error(
        "You don't have permission to generate replies for this location",
      );
    }

    // Trigger Inngest event for background processing
    await ctx.helpers.triggerEvent("app/review.batch_reply", {
      locationId: input.locationId,
      reviewIds: input.reviewIds,
      userId: user.id,
    });

    return {
      success: true,
      message: `Generating replies for ${input.reviewIds.length} reviews. This may take a moment.`,
      reviewCount: input.reviewIds.length,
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
});

export const getReviewsPageAction = createSafeAction(
  getReviewsPageSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;
    const { locationId, page = 1, pageSize = 20, filter, search } = input;

    // Verify ownership
    if (!(await helpers.verifyLocationOwnership(locationId))) {
      throw new Error("Location not found or unauthorized");
    }

    // Build filtering conditions
    const conditions = [eq(reviews.locationId, locationId)];

    if (filter === "pending") {
      conditions.push(eq(reviews.isReplied, false));
    } else if (filter === "replied") {
      conditions.push(eq(reviews.isReplied, true));
    } else if (filter === "negative") {
      conditions.push(lt(reviews.starRating, 3));
    }

    if (search?.trim()) {
      conditions.push(
        or(
          ilike(reviews.reviewerName, `%${search.trim()}%`),
          ilike(reviews.comment, `%${search.trim()}%`),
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
      .orderBy(desc(reviews.reviewDate))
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

    const averageRating = locationData?.averageRating
      ? parseFloat(locationData.averageRating)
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
