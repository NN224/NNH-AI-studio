// app/actions/reviews.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, inArray, sql, and } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { googleAccounts, locations, reviews, type LocationSettings } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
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

// ==================== MAIN ACTIONS ====================

export async function getReviewsAction(params?: {
  page?: number;
  limit?: number;
  locationId?: string;
  starRating?: number;
  status?: "all" | "pending" | "replied" | "negative";
  searchQuery?: string;
}): Promise<PaginatedReviewsResult> {
  try {
    const validatedParams = paginationSchema.parse(params || {});
    const { page, limit, locationId, starRating, status, searchQuery } = validatedParams;

    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        reviews: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0, hasMore: false },
        error: "Not authenticated",
      };
    }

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
    const conditions = [];

    if (locationId) {
      if (locationIds.includes(locationId)) {
        conditions.push(eq(reviews.locationId, locationId));
      } else {
        return {
          success: false,
          reviews: [],
          pagination: { page: 1, limit: 20, total: 0, totalPages: 0, hasMore: false },
          error: "You don't have access to this location",
        };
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

    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(reviews)
      .where(whereClause);

    const total = Number(countResult[0]?.count ?? 0);
    const totalPages = Math.ceil(total / limit);
    const hasMore = page < totalPages;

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
      .orderBy(desc(reviews.reviewDate))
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

export async function saveAutoReplySettingsAction(
  locationId: string,
  settings: LocationSettings["autoReply"]
): Promise<ActionResult> {
  try {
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

    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Please log in to save settings.",
        errorCode: "NO_AUTH",
      };
    }

    const location = await db
      .select({ id: locations.id, accountId: locations.accountId })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);

    if (location.length === 0) {
      return { success: false, error: "Location not found.", errorCode: "NOT_FOUND" };
    }

    const googleAccount = await db
      .select({ id: googleAccounts.id, profileId: googleAccounts.profileId })
      .from(googleAccounts)
      .where(eq(googleAccounts.id, location[0].accountId))
      .limit(1);

    if (googleAccount.length === 0) {
      return { success: false, error: "Google account not found.", errorCode: "NO_GOOGLE_ACCOUNT" };
    }

    if (googleAccount[0].profileId !== user.id) {
      return { success: false, error: "You don't have permission to modify this location.", errorCode: "NO_AUTH" };
    }

    const settingsObject: LocationSettings = {
      autoReply: validation.data.settings,
    };

    await db
      .update(locations)
      .set({ settings: settingsObject })
      .where(eq(locations.id, locationId));

    revalidatePath("/dashboard/reviews");

    return { success: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    console.error("Save auto-reply settings error:", errorMessage);
    return { success: false, error: `Failed to save settings: ${errorMessage}`, errorCode: "API_ERROR" };
  }
}

export async function postReplyAction(
  reviewId: string,
  replyText: string
): Promise<ActionResult> {
  try {
    const validation = replySchema.safeParse({ reviewId, replyText });

    if (!validation.success) {
      return {
        success: false,
        error: validation.error.errors[0]?.message ?? "Invalid input",
        errorCode: "VALIDATION_ERROR",
      };
    }

    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Please log in to reply to reviews.", errorCode: "NO_AUTH" };
    }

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
      return { success: false, error: "Review not found.", errorCode: "NOT_FOUND" };
    }

    const location = await db
      .select({
        googleLocationId: locations.googleLocationId,
        accountId: locations.accountId,
      })
      .from(locations)
      .where(eq(locations.id, review[0].locationId))
      .limit(1);

    if (location.length === 0) {
      return { success: false, error: "Location not found.", errorCode: "NOT_FOUND" };
    }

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
      .where(eq(googleAccounts.id, location[0].accountId))
      .limit(1);

    if (googleAccount.length === 0) {
      return { success: false, error: "No Google account connected.", errorCode: "NO_GOOGLE_ACCOUNT" };
    }

    const account = googleAccount[0];

    if (account.profileId !== user.id) {
      return { success: false, error: "You don't have permission to reply to this review.", errorCode: "NO_AUTH" };
    }

    if (account.status === "disconnected" || account.status === "expired") {
      return { success: false, error: "Connection expired. Please reconnect.", errorCode: "TOKEN_EXPIRED" };
    }

    const accessToken = await getValidAccessToken(account);

    if (!accessToken) {
      await db
        .update(googleAccounts)
        .set({ status: "expired", updatedAt: new Date() })
        .where(eq(googleAccounts.id, account.id));
      return { success: false, error: "Token expired. Please reconnect.", errorCode: "TOKEN_EXPIRED" };
    }

    // --- FIX: Use Custom Client ---
    const mybusiness = createMyBusinessClient(accessToken);

    try {
      let accountName = account.googleAccountId;
      if (!accountName.startsWith("accounts/")) {
        accountName = `accounts/${accountName}`;
      }
      
      const correctName = `${accountName}/${location[0].googleLocationId}/reviews/${review[0].googleReviewId}`;
      console.log(`Posting reply to: ${correctName}`);

      await mybusiness.accounts.locations.reviews.updateReply({
        name: correctName,
        requestBody: {
          comment: replyText,
        },
      });
    } catch (apiError) {
      if (isRateLimitError(apiError)) {
        return {
          success: false,
          error: "Rate limit exceeded. Please try again later.",
          errorCode: "RATE_LIMIT",
        };
      }
      const errorMessage = apiError instanceof Error ? apiError.message : "Unknown Google API error";
      return {
        success: false,
        error: `Failed to post reply to Google: ${errorMessage}`,
        errorCode: "API_ERROR",
      };
    }

    await db
      .update(reviews)
      .set({
        reply: replyText,
        isReplied: true,
      })
      .where(eq(reviews.id, reviewId));

    revalidatePath("/dashboard/reviews");

    return { success: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    console.error("Post reply error:", errorMessage);
    return { success: false, error: `Failed to post reply: ${errorMessage}`, errorCode: "API_ERROR" };
  }
}

export const replyToReviewAction = postReplyAction;

export async function fetchAndSyncReviewsAction(locationId: string): Promise<ActionResult> {
  try {
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Please log in.", errorCode: "NO_AUTH" };
    }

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
      return { success: false, error: "Location not found.", errorCode: "NOT_FOUND" };
    }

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
      .where(eq(googleAccounts.id, location[0].accountId))
      .limit(1);

    if (googleAccount.length === 0) {
      return { success: false, error: "No Google account connected.", errorCode: "NO_GOOGLE_ACCOUNT" };
    }

    const account = googleAccount[0];

    if (account.profileId !== user.id) {
      return { success: false, error: "No permission.", errorCode: "NO_AUTH" };
    }

    if (account.status === "disconnected" || account.status === "expired") {
      return { success: false, error: "Connection expired.", errorCode: "TOKEN_EXPIRED" };
    }

    const accessToken = await getValidAccessToken(account);

    if (!accessToken) {
      await db.update(googleAccounts).set({ status: "expired" }).where(eq(googleAccounts.id, account.id));
      return { success: false, error: "Token expired.", errorCode: "TOKEN_EXPIRED" };
    }

    // --- FIX: Use Custom Client ---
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
          return { success: false, error: "Rate limit exceeded.", errorCode: "RATE_LIMIT" };
        }
        throw apiError;
      }
    } while (pageToken);

    await db.update(locations).set({ lastSyncAt: new Date() }).where(eq(locations.id, locationId));
    revalidatePath("/dashboard/reviews");

    return { success: true, syncedCount };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Sync reviews error:", errorMessage);
    return { success: false, error: `Failed to sync: ${errorMessage}`, errorCode: "API_ERROR" };
  }
}

export async function getLocationsForSyncAction() {
  try {
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) return { locations: [] };

    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) return { locations: [] };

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
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) return { success: false, error: "Not authenticated" };

    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return {
        success: true,
        stats: { totalReviews: 0, averageRating: 0, repliedCount: 0, repliedPercentage: 0, pendingCount: 0, negativeCount: 0 },
      };
    }

    const userLocations = await db
      .select({ id: locations.id })
      .from(locations)
      .where(eq(locations.accountId, googleAccount[0].id));

    if (userLocations.length === 0) {
      return {
        success: true,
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
        db.select({ count: sql<number>`count(*)` }).from(reviews).where(whereClause),
        db.select({ avg: sql<number>`avg(${reviews.starRating})` }).from(reviews).where(whereClause),
        db.select({ count: sql<number>`count(*)` }).from(reviews).where(and(whereClause, eq(reviews.isReplied, true))),
        db.select({ count: sql<number>`count(*)` }).from(reviews).where(and(whereClause, eq(reviews.isReplied, false))),
        db.select({ count: sql<number>`count(*)` }).from(reviews).where(and(whereClause, sql`${reviews.starRating} < 3`)),
      ]);

    const totalReviews = Number(totalResult[0]?.count ?? 0);
    const averageRating = Number(avgResult[0]?.avg ?? 0);
    const repliedCount = Number(repliedResult[0]?.count ?? 0);
    const pendingCount = Number(pendingResult[0]?.count ?? 0);
    const negativeCount = Number(negativeResult[0]?.count ?? 0);
    const repliedPercentage = totalReviews > 0 ? Math.round((repliedCount / totalReviews) * 100) : 0;

    return {
      success: true,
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
    console.error("Get review stats error:", error);
    return { success: false, error: error instanceof Error ? error.message : "Failed to fetch statistics" };
  }
}

export type { ActionResult, PaginatedReviewsResult };
export type AutoReplySettings = z.infer<typeof autoReplySettingsSchema>;