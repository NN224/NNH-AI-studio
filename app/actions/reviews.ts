// app/actions/reviews.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, inArray, sql, and } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { googleAccounts, locations, reviews, type LocationSettings } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { getOAuth2Client } from "@/lib/google/auth";
import {
  createMyBusinessClient, // <--- استيراد الدالة المصححة
  isRateLimitError,
  parseStarRating,
  type GoogleReview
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
  accountId: string,
  refreshToken: string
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

async function getValidAccessToken(account: {
  id: string;
  accessToken: string;
  refreshToken: string;
  tokenExpiresAt: Date | null;
}): Promise<string | null> {
  const now = new Date();
  const bufferMs = 5 * 60 * 1000;

  if (
    account.tokenExpiresAt &&
    account.tokenExpiresAt.getTime() - bufferMs < now.getTime()
  ) {
    return refreshAccessToken(account.id, account.refreshToken);
  }

  return account.accessToken;
}

// ==================== SAFE ACTIONS ====================

/**
 * Post a reply to a Google Business Profile review
 * Includes full ownership verification chain: User → GoogleAccount → Location → Review
 */
export const postReply = createSafeAction(
  "postReply",
  replySchema,
  async (input, user) => {
    const startTime = Date.now();

    console.log("\n💬 [Post Reply] Starting", {
      timestamp: new Date().toISOString(),
      userId: user.id,
      userEmail: user.email,
      reviewId: input.reviewId,
      replyLength: input.replyText.length,
    });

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
            eq(googleAccounts.profileId, user.id) // ✅ Ownership verification
          )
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
        throw new Error("Connection expired. Please reconnect your Google account in Settings");
      }

      // Step 5: Get valid access token (refresh if needed)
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

      // Step 6: Post reply to Google API
      const mybusiness = createMyBusinessClient(accessToken);

      try {
        let accountName = account.googleAccountId;
        if (!accountName.startsWith("accounts/")) {
          accountName = `accounts/${accountName}`;
        }

        const correctName = `${accountName}/${location[0].googleLocationId}/reviews/${review[0].googleReviewId}`;
        console.log(`📤 [Post Reply] Posting to Google: ${correctName}`);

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
          throw new Error("Rate limit exceeded. Please try again in a few minutes");
        }
        const errorMessage =
          apiError instanceof Error ? apiError.message : "Unknown Google API error";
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

      revalidatePath("/dashboard/reviews");

      const duration = Date.now() - startTime;
      console.log("✅ [Post Reply] Success", {
        userId: user.id,
        reviewId: input.reviewId,
        duration: `${duration}ms`,
      });

      return { success: true };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error("❌ [Post Reply] Failed", {
        timestamp: new Date().toISOString(),
        userId: user.id,
        reviewId: input.reviewId,
        duration: `${duration}ms`,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }
);

/**
 * Fetch and sync reviews from Google Business Profile
 * Includes ownership verification: User → GoogleAccount → Location
 */
export const fetchAndSyncReviews = createSafeAction(
  "fetchAndSyncReviews",
  syncReviewsSchema,
  async (input, user) => {
    const startTime = Date.now();

    console.log("\n🔄 [Sync Reviews] Starting", {
      timestamp: new Date().toISOString(),
      userId: user.id,
      userEmail: user.email,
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
            eq(googleAccounts.profileId, user.id) // ✅ Ownership verification
          )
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
        throw new Error("Connection expired. Please reconnect your Google account in Settings");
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

      let accountName = account.googleAccountId;
      if (!accountName.startsWith("accounts/")) {
        accountName = `accounts/${accountName}`;
      }
      const validParent = `${accountName}/${location[0].googleLocationId}`;

      console.log(`📥 [Sync Reviews] Fetching from Google: ${validParent}`);

      do {
        try {
          const response = await mybusiness.accounts.locations.reviews.list({
            parent: validParent,
            pageSize: 50,
            pageToken,
          });

          const fetchedReviews = (response.data.reviews || []) as GoogleReview[];
          pageToken = response.data.nextPageToken ?? undefined;

          for (const review of fetchedReviews) {
            if (!review.reviewId || !review.reviewer?.displayName) continue;

            const googleReviewId = review.reviewId;
            const starRating = parseStarRating(review.starRating);
            const reviewDate = review.createTime ? new Date(review.createTime) : new Date();

            const existing = await db
              .select({ id: reviews.id })
              .from(reviews)
              .where(eq(reviews.googleReviewId, googleReviewId))
              .limit(1);

            if (existing.length > 0) {
              await db
                .update(reviews)
                .set({
                  reviewerName: review.reviewer.displayName,
                  reviewerPhotoUrl: review.reviewer.profilePhotoUrl ?? null,
                  starRating,
                  comment: review.comment ?? null,
                  reply: review.reviewReply?.comment ?? null,
                  isReplied: !!review.reviewReply?.comment,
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
            throw new Error("Rate limit exceeded. Please try again in a few minutes");
          }
          throw apiError;
        }
      } while (pageToken);

      // Step 6: Update last sync timestamp
      await db
        .update(locations)
        .set({ lastSyncAt: new Date() })
        .where(eq(locations.id, input.locationId));

      revalidatePath("/dashboard/reviews");

      const duration = Date.now() - startTime;
      console.log("✅ [Sync Reviews] Success", {
        userId: user.id,
        locationId: input.locationId,
        syncedCount,
        duration: `${duration}ms`,
      });

      return { syncedCount };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error("❌ [Sync Reviews] Failed", {
        timestamp: new Date().toISOString(),
        userId: user.id,
        locationId: input.locationId,
        duration: `${duration}ms`,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }
);

/**
 * Save auto-reply settings for a location
 * Includes ownership verification: User → GoogleAccount → Location
 */
export const saveAutoReplySettings = createSafeAction(
  "saveAutoReplySettings",
  saveSettingsSchema,
  async (input, user) => {
    const startTime = Date.now();

    console.log("\n⚙️ [Auto Reply Settings] Starting save", {
      timestamp: new Date().toISOString(),
      userId: user.id,
      userEmail: user.email,
      locationId: input.locationId,
      enabled: input.settings.enabled,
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
            eq(googleAccounts.profileId, user.id) // ✅ Ownership verification
          )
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

      revalidatePath("/dashboard/reviews");

      const duration = Date.now() - startTime;
      console.log("✅ [Auto Reply Settings] Success", {
        userId: user.id,
        locationId: input.locationId,
        duration: `${duration}ms`,
      });

      return { success: true };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error("❌ [Auto Reply Settings] Failed", {
        timestamp: new Date().toISOString(),
        userId: user.id,
        locationId: input.locationId,
        duration: `${duration}ms`,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }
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
    const { page, limit, locationId, starRating, status, searchQuery } = validatedParams;

    console.log("\n📋 [Get Reviews] Starting", {
      timestamp: new Date().toISOString(),
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      page,
      limit,
      locationId,
      starRating,
      status,
      hasSearchQuery: !!searchQuery,
      requestId: ctx.requestId,
    });

    try {
      const googleAccount = await ctx.db
        .select({ id: googleAccounts.id })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, ctx.user.id))
        .limit(1);

      if (googleAccount.length === 0) {
        const duration = Date.now() - startTime;
        console.log("✅ [Get Reviews] Success (No Google account)", {
          userId: ctx.user.id,
          reviewCount: 0,
          duration: `${duration}ms`,
          requestId: ctx.requestId,
        });

        return {
          success: true,
          reviews: [],
          pagination: { page: 1, limit: 20, total: 0, totalPages: 0, hasMore: false },
          hasGoogleAccount: false,
        };
      }

      const userLocations = await ctx.db
      .select({ id: locations.id })
      .from(locations)
      .where(eq(locations.accountId, googleAccount[0].id));

      if (userLocations.length === 0) {
        const duration = Date.now() - startTime;
        console.log("✅ [Get Reviews] Success (No locations)", {
          userId: ctx.user.id,
          reviewCount: 0,
          duration: `${duration}ms`,
          requestId: ctx.requestId,
        });

        return {
          success: true,
          reviews: [],
          pagination: { page: 1, limit: 20, total: 0, totalPages: 0, hasMore: false },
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
        conditions.push(sql`${reviews.starRating} < 3`);
      }

      if (searchQuery && searchQuery.trim()) {
        const searchTerm = `%${searchQuery.trim().toLowerCase()}%`;
        conditions.push(
          sql`(LOWER(${reviews.reviewerName}) LIKE ${searchTerm} OR LOWER(${reviews.comment}) LIKE ${searchTerm})`
        );
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const countResult = await ctx.db
        .select({ count: sql<number>`count(*)` })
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
          reviewerName: reviews.reviewerName,
          reviewerPhotoUrl: reviews.reviewerPhotoUrl,
          starRating: reviews.starRating,
          comment: reviews.comment,
          reply: reviews.reply,
          isReplied: reviews.isReplied,
          reviewDate: reviews.reviewDate,
          locationId: reviews.locationId,
          locationName: locations.locationName,
        })
        .from(reviews)
        .innerJoin(locations, eq(reviews.locationId, locations.id))
        .where(whereClause)
        .orderBy(desc(reviews.reviewDate))
        .limit(limit)
        .offset(offset);

      const duration = Date.now() - startTime;
      console.log("✅ [Get Reviews] Success", {
        userId: ctx.user.id,
        reviewCount: userReviews.length,
        total,
        page,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });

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
      const duration = Date.now() - startTime;
      console.error("❌ [Get Reviews] Failed", {
        userId: ctx.user.id,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });
      throw error;
    }
  }
);


/**
 * Get locations for sync dropdown (Safe Action)
 */
const getLocationsForSyncSchema = z.object({});

export const getLocationsForSyncAction = createSafeAction(
  getLocationsForSyncSchema,
  async (input, ctx) => {
    const startTime = Date.now();

    console.log("\n📍 [Get Locations For Sync] Starting", {
      timestamp: new Date().toISOString(),
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      requestId: ctx.requestId,
    });

    try {
      const googleAccount = await ctx.db
        .select({ id: googleAccounts.id })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, ctx.user.id))
        .limit(1);

      if (googleAccount.length === 0) {
        const duration = Date.now() - startTime;
        console.log("✅ [Get Locations For Sync] Success (No Google account)", {
          userId: ctx.user.id,
          locationCount: 0,
          duration: `${duration}ms`,
          requestId: ctx.requestId,
        });

        return { locations: [] };
      }

      const userLocations = await ctx.db
        .select({
          id: locations.id,
          locationName: locations.locationName,
        })
        .from(locations)
        .where(eq(locations.accountId, googleAccount[0].id))
        .orderBy(locations.locationName);

      const duration = Date.now() - startTime;
      console.log("✅ [Get Locations For Sync] Success", {
        userId: ctx.user.id,
        locationCount: userLocations.length,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });

      return { locations: userLocations };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error("❌ [Get Locations For Sync] Failed", {
        userId: ctx.user.id,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });
      return { locations: [] };
    }
  }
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

    console.log("\n📊 [Get Review Stats] Starting", {
      timestamp: new Date().toISOString(),
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      locationId,
      requestId: ctx.requestId,
    });

    try {
      const googleAccount = await ctx.db
        .select({ id: googleAccounts.id })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, ctx.user.id))
        .limit(1);

      if (googleAccount.length === 0) {
        const duration = Date.now() - startTime;
        console.log("✅ [Get Review Stats] Success (No Google account)", {
          userId: ctx.user.id,
          duration: `${duration}ms`,
          requestId: ctx.requestId,
        });

        return {
          stats: { totalReviews: 0, averageRating: 0, repliedCount: 0, repliedPercentage: 0, pendingCount: 0, negativeCount: 0 },
        };
      }

      const userLocations = await ctx.db
        .select({ id: locations.id })
        .from(locations)
        .where(eq(locations.accountId, googleAccount[0].id));

      if (userLocations.length === 0) {
        const duration = Date.now() - startTime;
        console.log("✅ [Get Review Stats] Success (No locations)", {
          userId: ctx.user.id,
          duration: `${duration}ms`,
          requestId: ctx.requestId,
        });

        return {
          stats: { totalReviews: 0, averageRating: 0, repliedCount: 0, repliedPercentage: 0, pendingCount: 0, negativeCount: 0 },
        };
      }

      const locationIds = userLocations.map((l) => l.id);
      const whereClause = locationId
        ? locationIds.includes(locationId)
          ? eq(reviews.locationId, locationId)
          : sql`1 = 0`
        : inArray(reviews.locationId, locationIds);

      const [totalResult, avgResult, repliedResult, pendingResult, negativeResult] =
        await Promise.all([
          ctx.db.select({ count: sql<number>`count(*)` }).from(reviews).where(whereClause),
          ctx.db.select({ avg: sql<number>`avg(${reviews.starRating})` }).from(reviews).where(whereClause),
          ctx.db.select({ count: sql<number>`count(*)` }).from(reviews).where(and(whereClause, eq(reviews.isReplied, true))),
          ctx.db.select({ count: sql<number>`count(*)` }).from(reviews).where(and(whereClause, eq(reviews.isReplied, false))),
          ctx.db.select({ count: sql<number>`count(*)` }).from(reviews).where(and(whereClause, sql`${reviews.starRating} < 3`)),
        ]);

      const totalReviews = Number(totalResult[0]?.count ?? 0);
      const averageRating = Number(avgResult[0]?.avg ?? 0);
      const repliedCount = Number(repliedResult[0]?.count ?? 0);
      const pendingCount = Number(pendingResult[0]?.count ?? 0);
      const negativeCount = Number(negativeResult[0]?.count ?? 0);
      const repliedPercentage = totalReviews > 0 ? Math.round((repliedCount / totalReviews) * 100) : 0;

      const duration = Date.now() - startTime;
      console.log("✅ [Get Review Stats] Success", {
        userId: ctx.user.id,
        locationId,
        totalReviews,
        averageRating: Math.round(averageRating * 10) / 10,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });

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
      const duration = Date.now() - startTime;
      console.error("❌ [Get Review Stats] Failed", {
        userId: ctx.user.id,
        locationId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });
      throw new Error("Failed to fetch statistics");
    }
  }
);

export type { ActionResult, PaginatedReviewsResult };
export type AutoReplySettings = z.infer<typeof autoReplySettingsSchema>;