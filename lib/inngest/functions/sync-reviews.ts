// lib/inngest/functions/sync-reviews.ts
import { eq } from "drizzle-orm";
import { google } from "googleapis";
import { inngest } from "../client";
import { db } from "@/lib/db";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { getOAuth2Client } from "@/lib/google/auth";
import { getValidAccessToken } from "../utils/auth";

// Types for Google My Business API responses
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

interface ListReviewsResponse {
  reviews?: GoogleReview[];
  nextPageToken?: string | null;
  averageRating?: number | null;
  totalReviewCount?: number | null;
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
    STAR_RATING_UNSPECIFIED: 0,
  };
  return ratingMap[rating ?? ""] ?? 0;
}

/**
 * Location-Level Review Sync Function
 *
 * Triggered by: `app/sync.location_reviews`
 * Processes: Single Location
 * Fan-out: None (leaf node in the architecture)
 *
 * Concurrency: Limited to 1 run per locationId
 * Rate Limiting: Strict key-based rate limiting per location
 *
 * Architecture Flow:
 * 1. Fetch location and account details
 * 2. Get valid access token
 * 3. Fetch reviews from Google My Business API
 * 4. Upsert reviews to database
 * 5. Update location statistics
 *
 * Error Handling:
 * - Individual location failures don't affect other locations
 * - Automatic retries with exponential backoff
 * - Rate limit protection with step.sleep
 */
export const syncReviews = inngest.createFunction(
  {
    id: "sync-reviews",
    name: "Sync Reviews for Single Location",
    retries: 3,
    concurrency: [
      {
        // Strict: Only 1 concurrent run per location
        limit: 1,
        key: "event.data.locationId",
      },
    ],
    rateLimit: {
      // Global rate limit: Max 10 review syncs per minute
      limit: 10,
      period: "1m",
      key: "event.data.accountId", // Rate limit per account
    },
  },
  { event: "app/sync.location_reviews" },
  async ({ event, step, logger }) => {
    const { locationId, accountId } = event.data;

    logger.info(`Starting review sync for location: ${locationId}`);

    // Step 1: Fetch location details
    const location = await step.run("fetch-location-details", async () => {
      const result = await db
        .select({
          id: locations.id,
          googleLocationId: locations.googleLocationId,
          locationName: locations.locationName,
          accountId: locations.accountId,
        })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);

      if (result.length === 0) {
        throw new Error(`Location not found: ${locationId}`);
      }

      return result[0];
    });

    // Step 2: Fetch account details
    const account = await step.run("fetch-account-details", async () => {
      const result = await db
        .select({
          id: googleAccounts.id,
          accessToken: googleAccounts.accessToken,
          refreshToken: googleAccounts.refreshToken,
          tokenExpiresAt: googleAccounts.tokenExpiresAt,
          status: googleAccounts.status,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.id, accountId))
        .limit(1);

      if (result.length === 0) {
        throw new Error(`Account not found: ${accountId}`);
      }

      if (result[0].status !== "connected") {
        throw new Error(`Account is not connected: ${accountId}`);
      }

      return result[0];
    });

    // Step 3: Get valid access token
    const accessToken = await step.run("get-valid-token", async () => {
      const token = await getValidAccessToken(account);

      if (!token) {
        // Mark account as expired
        await db
          .update(googleAccounts)
          .set({ status: "expired", updatedAt: new Date() })
          .where(eq(googleAccounts.id, accountId));

        throw new Error(`Failed to get valid token for account: ${accountId}`);
      }

      return token;
    });

    // Step 4: Mark location as syncing
    await step.run("mark-location-syncing", async () => {
      await db
        .update(locations)
        .set({ isSyncing: true })
        .where(eq(locations.id, locationId));
    });

    // Step 5: Fetch and upsert reviews
    let syncResult;
    try {
      syncResult = await step.run("fetch-and-upsert-reviews", async () => {
        // Initialize Google My Business API
        const oauth2Client = getOAuth2Client();
        oauth2Client.setCredentials({ access_token: accessToken });

        const mybusiness = google.mybusiness({
          version: "v4",
          auth: oauth2Client,
        });

        let pageToken: string | undefined;
        let syncedCount = 0;
        let avgRating: number | null = null;
        let totalCount: number | null = null;

        do {
          try {
            const response = await mybusiness.accounts.locations.reviews.list({
              parent: location.googleLocationId,
              pageSize: 50,
              pageToken,
            });

            const data = response.data as ListReviewsResponse;
            const fetchedReviews = data.reviews ?? [];
            pageToken = data.nextPageToken ?? undefined;

            // Capture rating stats from first page
            if (avgRating === null) {
              avgRating = data.averageRating ?? null;
              totalCount = data.totalReviewCount ?? null;
            }

            // Upsert each review
            for (const review of fetchedReviews) {
              if (!review.reviewId) continue;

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

              const reviewData = {
                locationId: location.id,
                googleReviewId,
                reviewerName: review.reviewer?.displayName ?? "Anonymous",
                reviewerPhotoUrl: review.reviewer?.profilePhotoUrl ?? null,
                starRating,
                comment: review.comment ?? null,
                reply: review.reviewReply?.comment ?? null,
                isReplied: !!review.reviewReply?.comment,
                reviewDate,
              };

              if (existing.length > 0) {
                // Update existing review
                await db
                  .update(reviews)
                  .set(reviewData)
                  .where(eq(reviews.googleReviewId, googleReviewId));
              } else {
                // Insert new review
                await db.insert(reviews).values(reviewData);
              }

              syncedCount++;
            }

            // Rate limit protection between pages
            if (pageToken) {
              await new Promise((resolve) => setTimeout(resolve, 500));
            }
          } catch (error) {
            // Handle rate limit errors
            if (
              error &&
              typeof error === "object" &&
              "code" in error &&
              (error as { code: number }).code === 429
            ) {
              logger.warn(
                `Rate limit hit for location ${locationId}, will retry`
              );
              throw error; // Let Inngest retry
            }

            logger.error(`Error fetching reviews: ${error}`);
            throw error;
          }
        } while (pageToken);

        logger.info(
          `Synced ${syncedCount} reviews for location ${locationId}`
        );

        return {
          syncedCount,
          avgRating,
          totalCount,
        };
      });
    } catch (error) {
      // Reset syncing flag on error
      await step.run("reset-syncing-flag-error", async () => {
        await db
          .update(locations)
          .set({ isSyncing: false })
          .where(eq(locations.id, locationId));
      });

      throw error;
    }

    // Step 6: Update location stats and reset syncing flag
    await step.run("update-location-stats", async () => {
      await db
        .update(locations)
        .set({
          averageRating: syncResult.avgRating?.toString() ?? null,
          totalReviewCount: syncResult.totalCount ?? syncResult.syncedCount,
          lastSyncAt: new Date(),
          isSyncing: false,
        })
        .where(eq(locations.id, locationId));
    });

    // Step 7: Add small delay to avoid hammering the API
    await step.sleep("rate-limit-cooldown", "1s");

    logger.info(
      `Successfully synced ${syncResult.syncedCount} reviews for location ${locationId}`
    );

    return {
      success: true,
      message: `Synced ${syncResult.syncedCount} review(s)`,
      reviewsSynced: syncResult.syncedCount,
      location: {
        id: location.id,
        name: location.locationName,
        averageRating: syncResult.avgRating,
        totalReviewCount: syncResult.totalCount,
      },
    };
  }
);
