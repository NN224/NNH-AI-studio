// app/actions/reviews.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, inArray, sql, and } from "drizzle-orm";
import { google } from "googleapis";
import { z } from "zod";
import { db } from "@/lib/db";
import { googleAccounts, locations, reviews, type LocationSettings } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { getOAuth2Client } from "@/lib/google/auth";

// ==================== ZOD SCHEMAS ====================

// Zod schema for reply validation
const replySchema = z.object({
  reviewId: z.string().uuid("Invalid review ID"),
  replyText: z
    .string()
    .min(1, "Reply cannot be empty")
    .max(4096, "Reply is too long (max 4096 characters)"),
});

// Zod schema for pagination
const paginationSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().min(1).max(100).default(20),
  locationId: z.string().uuid().optional(),
  starRating: z.number().int().min(1).max(5).optional(),
  status: z.enum(["all", "pending", "replied", "negative"]).default("all"),
  searchQuery: z.string().optional(),
});

// Zod schema for auto-reply settings (matching LocationSettings interface)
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

interface GoogleReview {
  name?: string | null;
  reviewId?: string | null;
  reviewer?: {
    displayName?: string | null;
    profilePhotoUrl?: string | null;
  } | null;
  starRating?: string | null;
  comment?: string | null;
  createTime?: string | null;
  updateTime?: string | null;
  reviewReply?: {
    comment?: string | null;
    updateTime?: string | null;
  } | null;
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Refresh Google access token using refresh token
 */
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

/**
 * Get valid access token, refreshing if necessary
 */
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

/**
 * Convert Google star rating string to number
 */
function parseStarRating(rating: string | null | undefined): number {
  const ratingMap: Record<string, number> = {
    ONE: 1,
    TWO: 2,
    THREE: 3,
    FOUR: 4,
    FIVE: 5,
  };
  return ratingMap[rating ?? ""] ?? 0;
}

/**
 * Handle rate limit errors with exponential backoff info
 */
function isRateLimitError(error: unknown): boolean {
  if (error && typeof error === "object" && "code" in error) {
    return (error as { code: number }).code === 429;
  }
  return false;
}

// ==================== MAIN ACTIONS ====================

/**
 * Get reviews with pagination, filtering, and sorting
 *
 * @param params - Pagination and filter parameters
 * @returns Paginated reviews with metadata
 */
export async function getReviewsAction(params?: {
  page?: number;
  limit?: number;
  locationId?: string;
  starRating?: number;
  status?: "all" | "pending" | "replied" | "negative";
  searchQuery?: string;
}): Promise<PaginatedReviewsResult> {
  try {
    // 1. Validate and parse parameters
    const validatedParams = paginationSchema.parse(params || {});
    const { page, limit, locationId, starRating, status, searchQuery } = validatedParams;

    // 2. Authenticate user
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        reviews: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0, hasMore: false },
        error: "Not authenticated",
      };
    }

    // 3. Get user's Google account
    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return {
        success: false,
        reviews: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0, hasMore: false },
        hasGoogleAccount: false,
      };
    }

    // 4. Get user's locations
    const userLocations = await db
      .select({ id: locations.id })
      .from(locations)
      .where(eq(locations.accountId, googleAccount[0].id));

    if (userLocations.length === 0) {
      return {
        success: false,
        reviews: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0, hasMore: false },
        hasLocations: false,
        hasGoogleAccount: true,
      };
    }

    const locationIds = userLocations.map((l) => l.id);

    // 5. Build filter conditions
    const conditions = [];

    // Filter by location IDs (user's locations)
    if (locationId) {
      // Specific location requested
      if (locationIds.includes(locationId)) {
        conditions.push(eq(reviews.locationId, locationId));
      } else {
        // User doesn't own this location
        return {
          success: false,
          reviews: [],
          pagination: { page: 1, limit: 20, total: 0, totalPages: 0, hasMore: false },
          error: "You don't have access to this location",
        };
      }
    } else {
      // All user's locations
      conditions.push(inArray(reviews.locationId, locationIds));
    }

    // Filter by star rating
    if (starRating) {
      conditions.push(eq(reviews.starRating, starRating));
    }

    // Filter by status
    if (status === "pending") {
      conditions.push(eq(reviews.isReplied, false));
    } else if (status === "replied") {
      conditions.push(eq(reviews.isReplied, true));
    } else if (status === "negative") {
      conditions.push(sql`${reviews.starRating} < 3`);
    }

    // Search filter (case-insensitive search in reviewer name and comment)
    if (searchQuery && searchQuery.trim()) {
      const searchTerm = `%${searchQuery.trim().toLowerCase()}%`;
      conditions.push(
        sql`(LOWER(${reviews.reviewerName}) LIKE ${searchTerm} OR LOWER(${reviews.comment}) LIKE ${searchTerm})`
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // 6. Get total count for pagination
    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(reviews)
      .where(whereClause);

    const total = Number(countResult[0]?.count ?? 0);
    const totalPages = Math.ceil(total / limit);
    const hasMore = page < totalPages;

    // 7. Fetch paginated reviews with location info (sorted by newest first)
    const offset = (page - 1) * limit;

    const userReviews = await db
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
      .orderBy(desc(reviews.reviewDate)) // Newest first
      .limit(limit)
      .offset(offset);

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
    console.error("Get reviews error:", error);
    return {
      success: false,
      reviews: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 0, hasMore: false },
      error: error instanceof Error ? error.message : "Failed to fetch reviews",
    };
  }
}

/**
 * Save auto-reply settings for a location
 *
 * @param locationId - The location ID
 * @param settings - Auto-reply settings object
 * @returns Action result with success/error
 */
export async function saveAutoReplySettingsAction(
  locationId: string,
  settings: LocationSettings["autoReply"]
): Promise<ActionResult> {
  try {
    // 1. Validate input
    const validation = saveSettingsSchema.safeParse({
      locationId,
      settings,
    });

    if (!validation.success) {
      return {
        success: false,
        error: validation.error.errors[0]?.message ?? "Invalid settings",
        errorCode: "VALIDATION_ERROR",
      };
    }

    // 2. Authenticate user
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Please log in to save settings.",
        errorCode: "NO_AUTH",
      };
    }

    // 3. Get location and verify ownership
    const location = await db
      .select({
        id: locations.id,
        accountId: locations.accountId,
      })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);

    if (location.length === 0) {
      return {
        success: false,
        error: "Location not found.",
        errorCode: "NOT_FOUND",
      };
    }

    // 4. Verify user owns this location's account
    const googleAccount = await db
      .select({
        id: googleAccounts.id,
        profileId: googleAccounts.profileId,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.id, location[0].accountId))
      .limit(1);

    if (googleAccount.length === 0) {
      return {
        success: false,
        error: "Google account not found.",
        errorCode: "NO_GOOGLE_ACCOUNT",
      };
    }

    if (googleAccount[0].profileId !== user.id) {
      return {
        success: false,
        error: "You don't have permission to modify this location.",
        errorCode: "NO_AUTH",
      };
    }

    // 5. Update the location's settings
    const settingsObject: LocationSettings = {
      autoReply: validation.data.settings,
    };

    await db
      .update(locations)
      .set({
        settings: settingsObject,
      })
      .where(eq(locations.id, locationId));

    // 6. Revalidate the reviews page
    revalidatePath("/dashboard/reviews");

    return {
      success: true,
    };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    console.error("Save auto-reply settings error:", errorMessage);

    return {
      success: false,
      error: `Failed to save settings: ${errorMessage}`,
      errorCode: "API_ERROR",
    };
  }
}

/**
 * Post a reply to a review on Google My Business
 *
 * @param reviewId - The review ID from our database
 * @param replyText - The reply text to post
 * @returns Action result with success/error
 */
export async function postReplyAction(
  reviewId: string,
  replyText: string
): Promise<ActionResult> {
  try {
    // 1. Validate input
    const validation = replySchema.safeParse({ reviewId, replyText });

    if (!validation.success) {
      return {
        success: false,
        error: validation.error.errors[0]?.message ?? "Invalid input",
        errorCode: "VALIDATION_ERROR",
      };
    }

    // 2. Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Please log in to reply to reviews.",
        errorCode: "NO_AUTH",
      };
    }

    // 3. Get review with location info
    const review = await db
      .select({
        id: reviews.id,
        googleReviewId: reviews.googleReviewId,
        locationId: reviews.locationId,
      })
      .from(reviews)
      .where(eq(reviews.id, reviewId))
      .limit(1);

    if (review.length === 0) {
      return {
        success: false,
        error: "Review not found.",
        errorCode: "NOT_FOUND",
      };
    }

    // 4. Get location
    const location = await db
      .select({
        googleLocationId: locations.googleLocationId,
        accountId: locations.accountId,
      })
      .from(locations)
      .where(eq(locations.id, review[0].locationId))
      .limit(1);

    if (location.length === 0) {
      return {
        success: false,
        error: "Location not found.",
        errorCode: "NOT_FOUND",
      };
    }

    // 5. Get Google account and verify ownership
    const googleAccount = await db
      .select({
        id: googleAccounts.id,
        accessToken: googleAccounts.accessToken,
        refreshToken: googleAccounts.refreshToken,
        tokenExpiresAt: googleAccounts.tokenExpiresAt,
        status: googleAccounts.status,
        profileId: googleAccounts.profileId,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.id, location[0].accountId))
      .limit(1);

    if (googleAccount.length === 0) {
      return {
        success: false,
        error: "No Google account connected.",
        errorCode: "NO_GOOGLE_ACCOUNT",
      };
    }

    const account = googleAccount[0];

    if (account.profileId !== user.id) {
      return {
        success: false,
        error: "You don't have permission to reply to this review.",
        errorCode: "NO_AUTH",
      };
    }

    if (account.status === "disconnected" || account.status === "expired") {
      return {
        success: false,
        error: "Your Google account connection has expired. Please reconnect.",
        errorCode: "TOKEN_EXPIRED",
      };
    }

    // 6. Get valid access token
    const accessToken = await getValidAccessToken(account);

    if (!accessToken) {
      await db
        .update(googleAccounts)
        .set({ status: "expired", updatedAt: new Date() })
        .where(eq(googleAccounts.id, account.id));

      return {
        success: false,
        error: "Google token expired. Please reconnect your Google account.",
        errorCode: "TOKEN_EXPIRED",
      };
    }

    // 7. Initialize Google My Business API
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({ access_token: accessToken });

    const mybusiness = google.mybusiness({
      version: "v4",
      auth: oauth2Client,
    });

    // 8. Post reply to Google API first
    try {
      await mybusiness.accounts.locations.reviews.updateReply({
        name: `${location[0].googleLocationId}/reviews/${review[0].googleReviewId}`,
        requestBody: {
          comment: replyText,
        },
      });
    } catch (apiError) {
      // If Google API fails, don't update our database
      if (isRateLimitError(apiError)) {
        return {
          success: false,
          error:
            "Rate limit exceeded. Please wait a few minutes and try again.",
          errorCode: "RATE_LIMIT",
        };
      }

      const errorMessage =
        apiError instanceof Error ? apiError.message : "Unknown Google API error";

      return {
        success: false,
        error: `Failed to post reply to Google: ${errorMessage}`,
        errorCode: "API_ERROR",
      };
    }

    // 9. Only update database if Google API succeeded
    await db
      .update(reviews)
      .set({
        reply: replyText,
        isReplied: true,
      })
      .where(eq(reviews.id, reviewId));

    // 10. Revalidate the reviews page
    revalidatePath("/dashboard/reviews");

    return { success: true };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    console.error("Post reply error:", errorMessage);

    return {
      success: false,
      error: `Failed to post reply: ${errorMessage}`,
      errorCode: "API_ERROR",
    };
  }
}

// ==================== LEGACY ACTIONS (Keep for backwards compatibility) ====================

/**
 * Fetch and sync reviews from Google for a specific location
 * @deprecated Use Inngest sync-reviews function instead
 */
export async function fetchAndSyncReviewsAction(
  locationId: string
): Promise<ActionResult> {
  try {
    // 1. Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Please log in to sync reviews.",
        errorCode: "NO_AUTH",
      };
    }

    // 2. Get location and verify ownership
    const location = await db
      .select({
        id: locations.id,
        googleLocationId: locations.googleLocationId,
        accountId: locations.accountId,
      })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);

    if (location.length === 0) {
      return {
        success: false,
        error: "Location not found.",
        errorCode: "NOT_FOUND",
      };
    }

    // 3. Get Google account
    const googleAccount = await db
      .select({
        id: googleAccounts.id,
        accessToken: googleAccounts.accessToken,
        refreshToken: googleAccounts.refreshToken,
        tokenExpiresAt: googleAccounts.tokenExpiresAt,
        status: googleAccounts.status,
        profileId: googleAccounts.profileId,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.id, location[0].accountId))
      .limit(1);

    if (googleAccount.length === 0) {
      return {
        success: false,
        error: "No Google account connected.",
        errorCode: "NO_GOOGLE_ACCOUNT",
      };
    }

    const account = googleAccount[0];

    // Verify user owns this account
    if (account.profileId !== user.id) {
      return {
        success: false,
        error: "You don't have permission to access this location.",
        errorCode: "NO_AUTH",
      };
    }

    if (account.status === "disconnected" || account.status === "expired") {
      return {
        success: false,
        error: "Your Google account connection has expired. Please reconnect.",
        errorCode: "TOKEN_EXPIRED",
      };
    }

    // 4. Get valid access token
    const accessToken = await getValidAccessToken(account);

    if (!accessToken) {
      await db
        .update(googleAccounts)
        .set({ status: "expired", updatedAt: new Date() })
        .where(eq(googleAccounts.id, account.id));

      return {
        success: false,
        error: "Google token expired. Please reconnect your Google account.",
        errorCode: "TOKEN_EXPIRED",
      };
    }

    // 5. Initialize Google My Business API
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({ access_token: accessToken });

    const mybusiness = google.mybusiness({
      version: "v4",
      auth: oauth2Client,
    });

    // 6. Fetch reviews from Google
    let syncedCount = 0;
    let pageToken: string | undefined;

    do {
      try {
        const response = await mybusiness.accounts.locations.reviews.list({
          parent: location[0].googleLocationId,
          pageSize: 50,
          pageToken,
        });

        const fetchedReviews = (response.data.reviews || []) as GoogleReview[];
        pageToken = response.data.nextPageToken ?? undefined;

        // 7. Upsert reviews
        for (const review of fetchedReviews) {
          if (!review.reviewId || !review.reviewer?.displayName) continue;

          const googleReviewId = review.reviewId;
          const starRating = parseStarRating(review.starRating);
          const reviewDate = review.createTime
            ? new Date(review.createTime)
            : new Date();

          // Check if review exists
          const existing = await db
            .select({ id: reviews.id })
            .from(reviews)
            .where(eq(reviews.googleReviewId, googleReviewId))
            .limit(1);

          if (existing.length > 0) {
            // Update existing review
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
            // Insert new review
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
          return {
            success: false,
            error:
              "Rate limit exceeded. Please wait a few minutes and try again.",
            errorCode: "RATE_LIMIT",
          };
        }
        throw apiError;
      }
    } while (pageToken);

    // 8. Update location's last sync time
    await db
      .update(locations)
      .set({ lastSyncAt: new Date() })
      .where(eq(locations.id, locationId));

    // 9. Revalidate the reviews page
    revalidatePath("/dashboard/reviews");

    return {
      success: true,
      syncedCount,
    };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    console.error("Sync reviews error:", errorMessage);

    return {
      success: false,
      error: `Failed to sync reviews: ${errorMessage}`,
      errorCode: "API_ERROR",
    };
  }
}

/**
 * Legacy function - Renamed to postReplyAction
 * @deprecated Use postReplyAction instead
 */
export const replyToReviewAction = postReplyAction;

/**
 * Get locations for dropdown selection
 */
export async function getLocationsForSyncAction() {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { locations: [] };
    }

    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return { locations: [] };
    }

    const userLocations = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
      })
      .from(locations)
      .where(eq(locations.accountId, googleAccount[0].id))
      .orderBy(locations.locationName);

    return { locations: userLocations };
  } catch {
    return { locations: [] };
  }
}

/**
 * Get review statistics for a user or specific location
 *
 * @param locationId - Optional location ID to filter stats
 * @returns Review statistics including totals, averages, and counts
 */
export async function getReviewStatsAction(locationId?: string): Promise<{
  success: boolean;
  stats?: {
    totalReviews: number;
    averageRating: number;
    repliedCount: number;
    repliedPercentage: number;
    pendingCount: number;
    negativeCount: number;
  };
  error?: string;
}> {
  try {
    // 1. Authenticate user
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Not authenticated",
      };
    }

    // 2. Get user's Google account
    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return {
        success: true,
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

    // 3. Get user's locations
    const userLocations = await db
      .select({ id: locations.id })
      .from(locations)
      .where(eq(locations.accountId, googleAccount[0].id));

    if (userLocations.length === 0) {
      return {
        success: true,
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

    // 4. Build WHERE clause
    const whereClause = locationId
      ? locationIds.includes(locationId)
        ? eq(reviews.locationId, locationId)
        : sql`1 = 0` // Invalid location - return zeros
      : inArray(reviews.locationId, locationIds);

    // 5. Fetch statistics in parallel
    const [totalResult, avgResult, repliedResult, pendingResult, negativeResult] =
      await Promise.all([
        // Total reviews
        db
          .select({ count: sql<number>`count(*)` })
          .from(reviews)
          .where(whereClause),

        // Average rating
        db
          .select({ avg: sql<number>`avg(${reviews.starRating})` })
          .from(reviews)
          .where(whereClause),

        // Replied count
        db
          .select({ count: sql<number>`count(*)` })
          .from(reviews)
          .where(and(whereClause, eq(reviews.isReplied, true))),

        // Pending count
        db
          .select({ count: sql<number>`count(*)` })
          .from(reviews)
          .where(and(whereClause, eq(reviews.isReplied, false))),

        // Negative count (1-2 stars)
        db
          .select({ count: sql<number>`count(*)` })
          .from(reviews)
          .where(and(whereClause, sql`${reviews.starRating} < 3`)),
      ]);

    const totalReviews = Number(totalResult[0]?.count ?? 0);
    const averageRating = Number(avgResult[0]?.avg ?? 0);
    const repliedCount = Number(repliedResult[0]?.count ?? 0);
    const pendingCount = Number(pendingResult[0]?.count ?? 0);
    const negativeCount = Number(negativeResult[0]?.count ?? 0);
    const repliedPercentage =
      totalReviews > 0 ? Math.round((repliedCount / totalReviews) * 100) : 0;

    return {
      success: true,
      stats: {
        totalReviews,
        averageRating: Math.round(averageRating * 10) / 10, // Round to 1 decimal
        repliedCount,
        repliedPercentage,
        pendingCount,
        negativeCount,
      },
    };
  } catch (error) {
    console.error("Get review stats error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch statistics",
    };
  }
}

// ==================== TYPE EXPORTS ====================

export type { ActionResult, PaginatedReviewsResult };
export type AutoReplySettings = z.infer<typeof autoReplySettingsSchema>;
