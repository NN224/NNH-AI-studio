// app/actions/reviews.ts
"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { google } from "googleapis";
import { z } from "zod";
import { db } from "@/lib/db";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { getOAuth2Client } from "@/lib/google/auth";

// Zod schema for reply validation
const replySchema = z.object({
  reviewId: z.string().uuid("Invalid review ID"),
  replyText: z
    .string()
    .min(1, "Reply cannot be empty")
    .max(4096, "Reply is too long (max 4096 characters)"),
});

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

/**
 * Fetch and sync reviews from Google for a specific location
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
 * Reply to a review on Google
 */
export async function replyToReviewAction(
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

    // 7. Initialize Google My Business API and post reply
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({ access_token: accessToken });

    const mybusiness = google.mybusiness({
      version: "v4",
      auth: oauth2Client,
    });

    try {
      await mybusiness.accounts.locations.reviews.updateReply({
        name: `${location[0].googleLocationId}/reviews/${review[0].googleReviewId}`,
        requestBody: {
          comment: replyText,
        },
      });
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

    // 8. Update database
    await db
      .update(reviews)
      .set({
        reply: replyText,
        isReplied: true,
      })
      .where(eq(reviews.id, reviewId));

    // 9. Revalidate the reviews page
    revalidatePath("/dashboard/reviews");

    return { success: true };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    console.error("Reply to review error:", errorMessage);

    return {
      success: false,
      error: `Failed to post reply: ${errorMessage}`,
      errorCode: "API_ERROR",
    };
  }
}

/**
 * Get all reviews for the current user with location info
 */
export async function getReviewsAction() {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { reviews: [], error: "Not authenticated" };
    }

    // Get user's Google account
    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return { reviews: [], hasGoogleAccount: false };
    }

    // Get all locations for this account
    const userLocations = await db
      .select({ id: locations.id })
      .from(locations)
      .where(eq(locations.accountId, googleAccount[0].id));

    if (userLocations.length === 0) {
      return { reviews: [], hasLocations: false, hasGoogleAccount: true };
    }

    const locationIds = userLocations.map((l) => l.id);

    // Fetch reviews with location names using a join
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
      .where(
        locationIds.length === 1
          ? eq(reviews.locationId, locationIds[0])
          : undefined
      )
      .orderBy(reviews.reviewDate);

    // Filter by location IDs if more than one
    const filteredReviews =
      locationIds.length > 1
        ? userReviews.filter((r) => locationIds.includes(r.locationId))
        : userReviews;

    return {
      reviews: filteredReviews,
      hasGoogleAccount: true,
      hasLocations: true,
    };
  } catch (error) {
    console.error("Get reviews error:", error);
    return { reviews: [], error: "Failed to fetch reviews" };
  }
}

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
