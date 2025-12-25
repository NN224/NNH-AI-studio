// lib/inngest/functions/sync-reviews.ts
import { eq } from "drizzle-orm";
import { google } from "googleapis";
import { inngest } from "../client";
import { db } from "@/lib/db";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { getOAuth2Client } from "@/lib/google/auth";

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
 * Refresh access token if expired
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

    // Update token in database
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
  } catch (error) {
    console.error("Failed to refresh token:", error);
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
  const bufferMs = 5 * 60 * 1000; // 5 minute buffer

  if (
    account.tokenExpiresAt &&
    account.tokenExpiresAt.getTime() - bufferMs < now.getTime()
  ) {
    return refreshAccessToken(account.id, account.refreshToken);
  }

  return account.accessToken;
}

/**
 * Sync Reviews Function
 * Fetches reviews from Google My Business API and upserts into database
 * Runs on event trigger OR every 6 hours via CRON
 */
export const syncReviews = inngest.createFunction(
  {
    id: "sync-reviews",
    name: "Sync Google Business Reviews",
    retries: 3,
    throttle: {
      limit: 5,
      period: "1m", // Max 5 runs per minute
    },
  },
  [
    { event: "app/sync.reviews" },
    { cron: "0 */6 * * *" }, // Every 6 hours
  ],
  async ({ event, step, logger }) => {
    const locationId = event?.data?.locationId;

    // Step 1: Get locations to sync
    const locationsToSync = await step.run("fetch-locations", async () => {
      if (locationId) {
        // Sync specific location
        return db
          .select({
            id: locations.id,
            googleLocationId: locations.googleLocationId,
            locationName: locations.locationName,
            accountId: locations.accountId,
          })
          .from(locations)
          .where(eq(locations.id, locationId));
      }

      // Sync all locations
      return db
        .select({
          id: locations.id,
          googleLocationId: locations.googleLocationId,
          locationName: locations.locationName,
          accountId: locations.accountId,
        })
        .from(locations);
    });

    if (locationsToSync.length === 0) {
      logger.info("No locations to sync");
      return { success: true, message: "No locations found", synced: 0 };
    }

    let totalSynced = 0;
    let locationsProcessed = 0;

    // Group locations by account for efficient token management
    const locationsByAccount = locationsToSync.reduce(
      (acc, loc) => {
        if (!acc[loc.accountId]) {
          acc[loc.accountId] = [];
        }
        acc[loc.accountId].push(loc);
        return acc;
      },
      {} as Record<string, typeof locationsToSync>
    );

    // Step 2: Process each account's locations
    for (const [accountId, accountLocations] of Object.entries(
      locationsByAccount
    )) {
      // Get account details
      const account = await step.run(
        `get-account-${accountId}`,
        async () => {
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

          return result[0] ?? null;
        }
      );

      if (!account || account.status !== "connected") {
        logger.warn(`Skipping disconnected account ${accountId}`);
        continue;
      }

      // Get valid access token
      const accessToken = await step.run(
        `get-token-${accountId}`,
        async () => getValidAccessToken(account)
      );

      if (!accessToken) {
        await step.run(`mark-expired-${accountId}`, async () => {
          await db
            .update(googleAccounts)
            .set({ status: "expired", updatedAt: new Date() })
            .where(eq(googleAccounts.id, accountId));
        });
        logger.warn(`Token expired for account ${accountId}`);
        continue;
      }

      // Process each location for this account
      for (const location of accountLocations) {
        const syncResult = await step.run(
          `sync-reviews-${location.id}`,
          async () => {
            // Mark location as syncing
            await db
              .update(locations)
              .set({ isSyncing: true })
              .where(eq(locations.id, location.id));

            try {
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

                  // Rate limit protection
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
                      `Rate limit hit for location ${location.id}, will retry`
                    );
                    throw error; // Let Inngest retry
                  }
                  throw error;
                }
              } while (pageToken);

              // Update location stats
              await db
                .update(locations)
                .set({
                  averageRating: avgRating?.toString() ?? null,
                  totalReviewCount: totalCount ?? syncedCount,
                  lastSyncAt: new Date(),
                  isSyncing: false,
                })
                .where(eq(locations.id, location.id));

              return { synced: syncedCount };
            } catch (error) {
              // Reset syncing flag on error
              await db
                .update(locations)
                .set({ isSyncing: false })
                .where(eq(locations.id, location.id));
              throw error;
            }
          }
        );

        totalSynced += syncResult.synced;
        locationsProcessed++;

        // Add delay between locations to avoid rate limits
        if (locationsProcessed < locationsToSync.length) {
          await step.sleep("rate-limit-delay", "1s");
        }
      }
    }

    logger.info(
      `Sync complete. Total reviews synced: ${totalSynced} from ${locationsProcessed} locations`
    );

    return {
      success: true,
      message: `Synced ${totalSynced} reviews from ${locationsProcessed} location(s)`,
      synced: totalSynced,
      locationsProcessed,
    };
  }
);
