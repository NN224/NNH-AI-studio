// app/actions/reviews.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, inArray, sql, and, lt, ilike, or, count } from "drizzle-orm";
import { z } from "zod";
import {
  googleAccounts,
  locations,
  reviews,
  type LocationSettings,
} from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { getOAuth2Client } from "@/lib/google/auth";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import type * as schema from "@/lib/db/schema";
import {
  createMyBusinessClient, // <--- استيراد الدالة المصححة
  isRateLimitError,
  parseStarRating,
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

const paginationSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().min(1).max(100).default(20),
  locationId: z.string().uuid().optional(),
  starRating: z.number().int().min(1).max(5).optional(),
  status: z.enum(["all", "pending", "replied", "negative"]).default("all"),
  searchQuery: z.string().optional(),
});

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

interface ActionResult {
  success: boolean;
  error?: string;
  errorCode?:
    | "NO_AUTH"
    | "NO_GOOGLE_ACCOUNT"
    | "TOKEN_EXPIRED"
    | "NOT_FOUND"
    | "RATE_LIMIT"
    | "VALIDATION_ERROR"
    | "API_ERROR";
  syncedCount?: number;
}

interface PaginatedReviewsResult {
  success: boolean;
  reviews: Array<{
    id: string;
    googleReviewId: string;
    reviewerName: string;
    reviewerPhotoUrl: string | null;
    starRating: number;
    comment: string | null;
    reply: string | null;
    isReplied: boolean | null;
    reviewDate: Date;
    locationId: string;
    locationName: string;
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
  error?: string;
  hasGoogleAccount?: boolean;
  hasLocations?: boolean;
}

// ==================== HELPER FUNCTIONS ====================

async function refreshAccessToken(
  db: PostgresJsDatabase<typeof schema>,
  accountId: string,
  refreshToken: string,
): Promise<string | null> {
  try {
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({ refresh_token: refreshToken });

    const { credentials } = await oauth2Client.refreshAccessToken();

    if (!credentials.access_token) {
      return null;
    }

    await db
      .update(googleAccounts)
      .set({
        accessToken: credentials.access_token,
        tokenExpiresAt: credentials.expiry_date
          ? new Date(credentials.expiry_date)
          : null,
        updatedAt: new Date(),
      })
      .where(eq(googleAccounts.id, accountId));

    return credentials.access_token;
  } catch {
    return null;
  }
}

async function getValidAccessToken(
  db: PostgresJsDatabase<typeof schema>,
  account: {
    id: string;
    accessToken: string;
    refreshToken: string;
    tokenExpiresAt: Date | null;
  },
): Promise<string | null> {
  const now = new Date();
  const bufferMs = 5 * 60 * 1000;

  if (
    account.tokenExpiresAt &&
    account.tokenExpiresAt.getTime() - bufferMs < now.getTime()
  ) {
    return refreshAccessToken(db, account.id, account.refreshToken);
  }

  return account.accessToken;
}

// ==================== SAFE ACTIONS ====================

/**
 * Post a reply to a Google Business Profile review
 * Includes full ownership verification chain: User → GoogleAccount → Location → Review
 */
export const postReply = createSafeAction(replySchema, async (input, ctx) => {
  const { user, db } = ctx;
  const startTime = Date.now();

  try {
    // Step 1: Get review and verify it exists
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

    // Step 2: Get location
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

    // Step 3: Get Google account and verify ownership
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
      console.error("❌ [Post Reply] Unauthorized or no Google account", {
        userId: user.id,
        accountId: location[0].accountId,
      });
      throw new Error("You don't have permission to reply to this review");
    }

    const account = googleAccount[0];

    // Step 4: Check account status
    if (account.status === "disconnected" || account.status === "expired") {
      console.error("❌ [Post Reply] Account disconnected/expired", {
        accountId: account.id,
        status: account.status,
      });
      throw new Error(
        "Connection expired. Please reconnect your Google account in Settings",
      );
    }

    // Step 5: Get valid access token (refresh if needed)
    const accessToken = await getValidAccessToken(db, account);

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

    // Step 6: Post reply to Google API
    const mybusiness = createMyBusinessClient(accessToken);

    try {
      let accountName = account.googleAccountId;
      if (!accountName.startsWith("accounts/")) {
        accountName = `accounts/${accountName}`;
      }

      const correctName = `${accountName}/${location[0].googleLocationId}/reviews/${review[0].googleReviewId}`;

      await mybusiness.accounts.locations.reviews.updateReply({
        name: correctName,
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

    // Step 7: Update database
    await db
      .update(reviews)
      .set({
        reply: input.replyText,
        isReplied: true,
      })
      .where(eq(reviews.id, input.reviewId));

    revalidatePath(`/dashboard/locations/${review[0].locationId}/reviews`);

    const _duration = Date.now() - startTime;

    return { success: true };
  } catch (error) {
    const _duration = Date.now() - startTime;
    console.error("❌ [Post Reply] Failed", {
      timestamp: new Date().toISOString(),
      userId: user.id,
      reviewId: input.reviewId,
      duration: `${_duration}ms`,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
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
    const { user, db } = ctx;
    const startTime = Date.now();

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
      const accessToken = await getValidAccessToken(db, account);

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

      let accountName = account.googleAccountId;
      if (!accountName.startsWith("accounts/")) {
        accountName = `accounts/${accountName}`;
      }
      const validParent = `${accountName}/${location[0].googleLocationId}`;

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

      const _duration = Date.now() - startTime;

      return { syncedCount };
    } catch (error) {
      const _duration = Date.now() - startTime;
      console.error("❌ [Sync Reviews] Failed", {
        timestamp: new Date().toISOString(),
        userId: user.id,
        locationId: input.locationId,
        duration: `${_duration}ms`,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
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
    const { user, db } = ctx;
    const startTime = Date.now();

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

      const _duration = Date.now() - startTime;

      return { success: true };
    } catch (error) {
      const _duration = Date.now() - startTime;
      console.error("❌ [Auto Reply Settings] Failed", {
        timestamp: new Date().toISOString(),
        userId: user.id,
        locationId: input.locationId,
        duration: `${_duration}ms`,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  },
);

// ==================== MAIN ACTIONS (RSC & Legacy) ====================

/**
 * Get reviews with pagination (Safe Action)
 */
const getReviewsSchema = paginationSchema.partial();

export const getReviewsAction = createSafeAction(
  getReviewsSchema,
  async (input, ctx) => {
    const startTime = Date.now();
    const validatedParams = paginationSchema.parse(input || {});
    const { page, limit, locationId, starRating, status, searchQuery } =
      validatedParams;

    try {
      // Fetch all user's Google accounts (prefer connected)
      const userAccounts = await ctx.db
        .select({ id: googleAccounts.id, status: googleAccounts.status })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, ctx.user.id));

      if (userAccounts.length === 0) {
        const _duration = Date.now() - startTime;

        return {
          success: true,
          reviews: [],
          pagination: {
            page: 1,
            limit: 20,
            total: 0,
            totalPages: 0,
            hasMore: false,
          },
          hasGoogleAccount: false,
        };
      }
      const activeAccounts =
        userAccounts.filter((a) => a.status === "connected").length > 0
          ? userAccounts.filter((a) => a.status === "connected")
          : userAccounts;

      // Gather locations across all active accounts
      let userLocations: Array<{ id: string }> = [];
      for (const acc of activeAccounts) {
        const rows = await ctx.db
          .select({ id: locations.id })
          .from(locations)
          .where(eq(locations.accountId, acc.id));
        userLocations = userLocations.concat(rows);
      }

      if (userLocations.length === 0) {
        const _duration = Date.now() - startTime;

        return {
          success: true,
          reviews: [],
          pagination: {
            page: 1,
            limit: 20,
            total: 0,
            totalPages: 0,
            hasMore: false,
          },
          hasLocations: false,
          hasGoogleAccount: true,
        };
      }

      const locationIds = userLocations.map((l) => l.id);
      const conditions = [];

      if (locationId) {
        if (locationIds.includes(locationId)) {
          conditions.push(eq(reviews.locationId, locationId));
        } else {
          throw new Error("You don't have access to this location");
        }
      } else {
        conditions.push(inArray(reviews.locationId, locationIds));
      }

      if (starRating) conditions.push(eq(reviews.starRating, starRating));

      if (status === "pending") {
        conditions.push(eq(reviews.isReplied, false));
      } else if (status === "replied") {
        conditions.push(eq(reviews.isReplied, true));
      } else if (status === "negative") {
        conditions.push(lt(reviews.starRating, 3));
      }

      if (searchQuery && searchQuery.trim()) {
        const searchTerm = `%${searchQuery.trim().toLowerCase()}%`;
        conditions.push(
          or(
            ilike(reviews.reviewerName, searchTerm),
            ilike(reviews.comment, searchTerm),
          )!,
        );
      }

      const whereClause =
        conditions.length > 0 ? and(...conditions) : undefined;

      const countResult = await ctx.db
        .select({ count: count() })
        .from(reviews)
        .where(whereClause);

      const total = Number(countResult[0]?.count ?? 0);
      const totalPages = Math.ceil(total / limit);
      const hasMore = page < totalPages;

      const offset = (page - 1) * limit;

      const userReviews = await ctx.db
        .select({
          id: reviews.id,
          googleReviewId: reviews.googleReviewId,
          // 👇👇👇 هذا السطر هو الأهم - تأكد من وجوده
          locationId: reviews.locationId, // ✅ ضروري لـ Business DNA
          // 👆👆👆 بدونه، الميزة لن تعمل
          reviewerName: reviews.reviewerName,
          reviewerPhotoUrl: reviews.reviewerPhotoUrl,
          starRating: reviews.starRating,
          comment: reviews.comment,
          reply: reviews.reply,
          isReplied: reviews.isReplied,
          reviewDate: reviews.reviewDate,
          locationName: locations.locationName, // مفيد للعرض
        })
        .from(reviews)
        .innerJoin(locations, eq(reviews.locationId, locations.id)) // تأكد من الـ Join
        .where(whereClause)
        .orderBy(desc(reviews.reviewDate))
        .limit(limit)
        .offset(offset);

      const _duration = Date.now() - startTime;

      return {
        success: true,
        reviews: userReviews,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasMore,
        },
        hasGoogleAccount: true,
        hasLocations: true,
      };
    } catch (error) {
      const _duration = Date.now() - startTime;
      console.error("❌ [Get Reviews] Failed", {
        userId: ctx.user.id,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${_duration}ms`,
        requestId: ctx.requestId,
      });
      throw error;
    }
  },
);

/**
 * Get locations for sync dropdown (Safe Action)
 */
const getLocationsForSyncSchema = z.object({});

export const getLocationsForSyncAction = createSafeAction(
  getLocationsForSyncSchema,
  async (input, ctx) => {
    const startTime = Date.now();

    try {
      // Fetch all user's Google accounts (prefer connected)
      const userAccounts = await ctx.db
        .select({ id: googleAccounts.id, status: googleAccounts.status })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, ctx.user.id));

      if (userAccounts.length === 0) {
        const _duration = Date.now() - startTime;

        return { locations: [] };
      }
      const activeAccounts =
        userAccounts.filter((a) => a.status === "connected").length > 0
          ? userAccounts.filter((a) => a.status === "connected")
          : userAccounts;

      // Gather locations across all active accounts
      let userLocations: Array<{ id: string; locationName: string }> = [];
      for (const acc of activeAccounts) {
        const rows = await ctx.db
          .select({
            id: locations.id,
            locationName: locations.locationName,
          })
          .from(locations)
          .where(eq(locations.accountId, acc.id))
          .orderBy(locations.locationName);
        userLocations = userLocations.concat(rows);
      }

      const _duration = Date.now() - startTime;

      return { locations: userLocations };
    } catch (error) {
      const _duration = Date.now() - startTime;
      console.error("❌ [Get Locations For Sync] Failed", {
        userId: ctx.user.id,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${_duration}ms`,
        requestId: ctx.requestId,
      });
      return { locations: [] };
    }
  },
);

/**
 * Get review statistics (Safe Action)
 */
const getReviewStatsSchema = z.object({
  locationId: z.string().uuid().optional(),
});

export const getReviewStatsAction = createSafeAction(
  getReviewStatsSchema,
  async (input, ctx) => {
    const startTime = Date.now();
    const { locationId } = input;

    try {
      // Fetch all user's Google accounts (prefer connected)
      const userAccounts = await ctx.db
        .select({ id: googleAccounts.id, status: googleAccounts.status })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, ctx.user.id));

      if (userAccounts.length === 0) {
        const _duration = Date.now() - startTime;

        return {
          stats: {
            totalReviews: 0,
            averageRating: 0,
            repliedCount: 0,
            repliedPercentage: 0,
            pendingCount: 0,
            negativeCount: 0,
          },
        };
      }
      const activeAccounts =
        userAccounts.filter((a) => a.status === "connected").length > 0
          ? userAccounts.filter((a) => a.status === "connected")
          : userAccounts;

      // Gather locations across all active accounts
      let userLocations: Array<{ id: string }> = [];
      for (const acc of activeAccounts) {
        const rows = await ctx.db
          .select({ id: locations.id })
          .from(locations)
          .where(eq(locations.accountId, acc.id));
        userLocations = userLocations.concat(rows);
      }

      if (userLocations.length === 0) {
        const _duration = Date.now() - startTime;

        return {
          stats: {
            totalReviews: 0,
            averageRating: 0,
            repliedCount: 0,
            repliedPercentage: 0,
            pendingCount: 0,
            negativeCount: 0,
          },
        };
      }

      const locationIds = userLocations.map((l) => l.id);
      const whereClause = locationId
        ? locationIds.includes(locationId)
          ? eq(reviews.locationId, locationId)
          : sql`1 = 0`
        : inArray(reviews.locationId, locationIds);

      const [
        totalResult,
        avgResult,
        repliedResult,
        pendingResult,
        negativeResult,
      ] = await Promise.all([
        ctx.db.select({ count: count() }).from(reviews).where(whereClause),
        ctx.db
          .select({ avg: sql<number>`avg(${reviews.starRating})` })
          .from(reviews)
          .where(whereClause),
        ctx.db
          .select({ count: count() })
          .from(reviews)
          .where(and(whereClause, eq(reviews.isReplied, true))),
        ctx.db
          .select({ count: count() })
          .from(reviews)
          .where(and(whereClause, eq(reviews.isReplied, false))),
        ctx.db
          .select({ count: count() })
          .from(reviews)
          .where(and(whereClause, lt(reviews.starRating, 3))),
      ]);

      const totalReviews = Number(totalResult[0]?.count ?? 0);
      const averageRating = Number(avgResult[0]?.avg ?? 0);
      const repliedCount = Number(repliedResult[0]?.count ?? 0);
      const pendingCount = Number(pendingResult[0]?.count ?? 0);
      const negativeCount = Number(negativeResult[0]?.count ?? 0);
      const repliedPercentage =
        totalReviews > 0 ? Math.round((repliedCount / totalReviews) * 100) : 0;

      const _duration = Date.now() - startTime;

      return {
        stats: {
          totalReviews,
          averageRating: Math.round(averageRating * 10) / 10,
          repliedCount,
          repliedPercentage,
          pendingCount,
          negativeCount,
        },
      };
    } catch (error) {
      const _duration = Date.now() - startTime;
      console.error("❌ [Get Review Stats] Failed", {
        userId: ctx.user.id,
        locationId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${_duration}ms`,
        requestId: ctx.requestId,
      });
      throw new Error("Failed to fetch statistics");
    }
  },
);

export type { ActionResult, PaginatedReviewsResult };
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

// ==================== REVIEWS PAGE ACTION ====================

/**
 * Get reviews for the reviews page with pagination and stats
 * Matches the format expected by the reviews page component
 */
const getReviewsPageSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  filter: z.enum(["all", "pending", "replied", "negative"]).optional(),
  search: z.string().optional(),
});

export const getReviewsPageAction = createSafeAction(
  getReviewsPageSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;
    const { locationId, page, pageSize, filter, search } = input;
    const offset = (page - 1) * pageSize;

    // Verify ownership
    const isOwner = await helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Location not found or access denied");
    }

    // Get location for average rating
    const [location] = await db
      .select({
        averageRating: locations.averageRating,
        totalReviewCount: locations.totalReviewCount,
      })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);

    // Build conditions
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
          ilike(reviews.reviewerName, `%${search}%`),
          ilike(reviews.comment, `%${search}%`),
        )!,
      );
    }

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
      .where(and(...conditions));

    // Fetch paginated reviews
    const locationReviews = await db
      .select({
        id: reviews.id,
        reviewerName: reviews.reviewerName,
        reviewerPhotoUrl: reviews.reviewerPhotoUrl,
        starRating: reviews.starRating,
        comment: reviews.comment,
        reviewDate: reviews.reviewDate,
        createdAt: reviews.createdAt,
        reply: reviews.reply,
        isReplied: reviews.isReplied,
      })
      .from(reviews)
      .where(and(...conditions))
      .orderBy(desc(reviews.reviewDate))
      .limit(pageSize)
      .offset(offset);

    const pendingCount = Number(totalCount) - Number(repliedCount);
    const averageRating = location?.averageRating
      ? parseFloat(location.averageRating)
      : 0;

    // Transform to match frontend interface
    const transformedReviews = locationReviews.map((review) => ({
      id: review.id,
      reviewerName: review.reviewerName || "Anonymous",
      reviewerPhotoUrl: review.reviewerPhotoUrl,
      starRating: review.starRating || 5,
      comment: review.comment,
      createTime: review.reviewDate?.toISOString() || new Date().toISOString(),
      updateTime: review.createdAt?.toISOString() || new Date().toISOString(),
      reply: review.reply
        ? {
            comment: review.reply,
            updateTime:
              review.createdAt?.toISOString() || new Date().toISOString(),
          }
        : null,
    }));

    return {
      reviews: transformedReviews,
      totalCount: Number(totalCount),
      filteredCount: Number(filteredCount),
      averageRating,
      pendingCount,
      repliedCount: Number(repliedCount),
      page,
      pageSize,
      hasMore: offset + locationReviews.length < Number(filteredCount),
    };
  },
);
