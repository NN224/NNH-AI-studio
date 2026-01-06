// lib/inngest/functions/sync-reviews.ts
import { eq, sql } from "drizzle-orm";
import { NonRetriableError } from "inngest";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { googleAccounts, locations, reviews, profiles } from "@/lib/db/schema";
import {
  createMyBusinessClient,
  GoogleApiError,
  isGoogleApiError,
  type ListReviewsResponse,
  type GoogleReview,
} from "@/lib/google/api-client";
import { getValidAccessToken } from "../utils/auth";
import {
  generateAutoReply,
  postAutoReplyToGoogle,
  markReviewAsReplied,
  getAutoReplyRule,
  getDelayDuration,
} from "../utils/auto-reply";
import {
  sendNegativeReviewNotification,
  sendThreeStarNotification,
} from "../utils/notifications";

// ============================================================================
// Dead Letter Handler for Review Sync
// ============================================================================

/**
 * Handles permanent review sync failures for a specific location.
 */
async function handleReviewSyncFailure(
  locationId: string,
  error: Error,
  logger: { error: (msg: string, data?: unknown) => void; info: (msg: string) => void }
) {
  logger.error(`🚨 [Dead Letter] Review sync failed permanently for location: ${locationId}`, {
    error: error.message,
  });

  try {
    await db
      .update(locations)
      .set({
        isSyncing: false,
        lastSyncStatus: "failed",
        lastSyncError: `Review sync: ${error.message}`.substring(0, 500),
        updatedAt: new Date(),
      })
      .where(eq(locations.id, locationId));

    logger.info(`[Dead Letter] Reset sync state for location ${locationId}`);
  } catch (dbError) {
    logger.error(`[Dead Letter] Failed to reset review sync state: ${dbError}`);
  }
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
    onFailure: async ({ event, error, logger }) => {
      // Dead Letter Handler - called after all retries are exhausted
      const locationId = event.data.event.data.locationId;
      await handleReviewSyncFailure(locationId, error, logger);
    },
  },
  { event: "app/sync.location_reviews" },
  async ({ event, step, logger }) => {
    const { locationId, accountId } = event.data;

    logger.info(`Starting review sync for location: ${locationId}`);

    // Step 1: Fetch location details (including settings)
    const location = await step.run("fetch-location-details", async () => {
      const result = await db
        .select({
          id: locations.id,
          googleLocationId: locations.googleLocationId,
          locationName: locations.locationName,
          accountId: locations.accountId,
          settings: locations.settings,
        })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);

      if (result.length === 0) {
        throw new Error(`Location not found: ${locationId}`);
      }

      return result[0];
    });

    // Step 1b: Fetch user email for notifications through account relationship
    const userEmail = await step.run("fetch-user-email", async () => {
      const result = await db
        .select({ 
          email: profiles.email,
        })
        .from(googleAccounts)
        .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
        .where(eq(googleAccounts.id, location.accountId))
        .limit(1);

      return result.length > 0 ? result[0].email : null;
    });

    // Step 2: Fetch account details
    const account = await step.run("fetch-account-details", async () => {
      const result = await db
        .select({
          id: googleAccounts.id,
          googleAccountId: googleAccounts.googleAccountId,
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
      // Convert tokenExpiresAt to Date if it's a string
      const accountWithDate = {
        ...account,
        tokenExpiresAt: account.tokenExpiresAt ? new Date(account.tokenExpiresAt) : null
      };
      
      const token = await getValidAccessToken(accountWithDate);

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
        .set({ isSyncing: true, lastSyncStatus: "in_progress" })
        .where(eq(locations.id, locationId));
    });

    // Step 5: Fetch and upsert reviews
    let syncResult = { syncedCount: 0, avgRating: null as number | null, totalCount: null as number | null, reviewIds: [] as string[], newReviewIds: [] as string[] };
    try {
      syncResult = (await step.run("fetch-and-upsert-reviews", async () => {
        // استخدام الدالة المخصصة التي تضمن العمل مع V4
        const mybusiness = createMyBusinessClient(accessToken);

        let pageToken: string | undefined;
        let syncedCount = 0;
        let avgRating: number | null = null;
        let totalCount: number | null = null;
        const processedReviewIds: string[] = []; // Collect IDs for AI processing
        const newReviewIds: string[] = []; // Track newly created reviews for auto-reply

        // Build valid parent resource name with accounts prefix
        let accountName = account.googleAccountId as string;
        if (accountName && !accountName.startsWith("accounts/")) {
          accountName = `accounts/${accountName}`;
        }
        const validParent = `${accountName}/${location.googleLocationId}`;

        do {
          try {
            const response = await mybusiness.accounts.locations.reviews.list({
              parent: validParent,
              pageSize: 50,
              pageToken,
            });

            const data = response.data;
            const fetchedReviews = data.reviews ?? [];
            pageToken = data.nextPageToken ?? undefined;

            // Capture rating stats from first page
            if (avgRating === null) {
              avgRating = data.averageRating ?? null;
              totalCount = data.totalReviewCount ?? null;
            }

            // ========================================
            // PERFORMANCE FIX: Batch Processing
            // ========================================
            // Step 1: Fetch all existing reviews in ONE query (instead of N queries)
            
            const existingReviews = await db
              .select({
                id: reviews.id,
                googleReviewId: reviews.googleReviewId,
                reply: reviews.reply,
                isReplied: reviews.isReplied,
              })
              .from(reviews)
              .where(eq(reviews.locationId, location.id));

            // Create a map for O(1) lookup
            const existingReviewsMap = new Map(
              existingReviews.map(r => [r.googleReviewId, r])
            );

            // Step 2: Prepare batch data for upsert
            const reviewsToUpsert = fetchedReviews
              .filter(review => !!review.reviewId)
              .map(review => {
                const googleReviewId = review.reviewId!;
                const starRating = parseStarRating(review.starRating);
                const reviewDate = review.createTime
                  ? new Date(review.createTime)
                  : new Date();

                const existingReview = existingReviewsMap.get(googleReviewId);
                const googleReply = review.reviewReply?.comment ?? null;

                // For existing reviews: preserve local reply/isReplied if Google hasn't propagated
                let finalReply = googleReply;
                let finalIsReplied = !!googleReply;

                if (existingReview) {
                  const localReply = existingReview.reply;
                  const localIsReplied = existingReview.isReplied;
                  // Use Google's reply if exists, otherwise keep local (handles propagation delay)
                  finalReply = googleReply || localReply;
                  // Preserve isReplied if: Google has reply, OR local has reply, OR user manually marked as replied
                  finalIsReplied = !!googleReply || !!localReply || !!localIsReplied;
                }

                return {
                  locationId: location.id,
                  googleReviewId,
                  reviewerName: review.reviewer?.displayName ?? "Anonymous",
                  reviewerPhotoUrl: review.reviewer?.profilePhotoUrl ?? null,
                  starRating,
                  comment: review.comment ?? null,
                  reply: finalReply,
                  isReplied: finalIsReplied,
                  reviewDate,
                };
              });

            // Step 3: Bulk upsert in ONE database roundtrip
            if (reviewsToUpsert.length > 0) {
              const upsertedReviews = await db
                .insert(reviews)
                .values(reviewsToUpsert)
                .onConflictDoUpdate({
                  target: reviews.googleReviewId,
                  set: {
                    reviewerName: sql`EXCLUDED.reviewer_name`,
                    reviewerPhotoUrl: sql`EXCLUDED.reviewer_photo_url`,
                    starRating: sql`EXCLUDED.star_rating`,
                    comment: sql`EXCLUDED.comment`,
                    reply: sql`EXCLUDED.reply`,
                    isReplied: sql`EXCLUDED.is_replied`,
                    reviewDate: sql`EXCLUDED.review_date`,
                  },
                })
                .returning({
                  id: reviews.id,
                  googleReviewId: reviews.googleReviewId,
                  createdAt: reviews.createdAt,
                });

              // Step 4: Identify newly created reviews (for auto-reply)
              // A review is "new" if createdAt equals updatedAt (just inserted)
              for (const upserted of upsertedReviews) {
                processedReviewIds.push(upserted.id);

                // Check if this is a newly inserted review
                // In PostgreSQL, if the row was just inserted, createdAt will be very close to updatedAt
                const isNewReview = !existingReviewsMap.has(upserted.googleReviewId);

                if (isNewReview) {
                  newReviewIds.push(upserted.id);
                }
              }

              syncedCount += upsertedReviews.length;
            }

            // ========================================
            // AUTO-REPLY LOGIC FOR NEW REVIEWS
            // ========================================
            // Process auto-reply for newly created reviews
            if (newReviewIds.length > 0) {
              // Fetch full review details for new reviews
              const newReviewsData = await db
                .select({
                  id: reviews.id,
                  googleReviewId: reviews.googleReviewId,
                  reviewerName: reviews.reviewerName,
                  starRating: reviews.starRating,
                  comment: reviews.comment,
                  isReplied: reviews.isReplied,
                  reviewDate: reviews.reviewDate,
                })
                .from(reviews)
                .where(eq(reviews.locationId, location.id));

              // Create a map for quick lookup
              const newReviewsMap = new Map(
                newReviewsData
                  .filter(r => newReviewIds.includes(r.id))
                  .map(r => [r.id, r])
              );

              // Process each new review for auto-reply
              for (const reviewId of newReviewIds) {
                const reviewData = newReviewsMap.get(reviewId);
                if (!reviewData || reviewData.isReplied) continue;

                const { googleReviewId, reviewerName, starRating, comment, reviewDate } = reviewData;

                // Check if auto-reply is enabled and get the rule
                const autoReplySettings = location.settings?.autoReply;

                if (autoReplySettings?.enabled) {
                  const rule = getAutoReplyRule(starRating, autoReplySettings);

                  if (rule) {
                    logger.info(
                      `Auto-reply rule matched for ${starRating}-star review: ${googleReviewId}`
                    );

                    // Handle auto-reply action
                    if (rule.action === "auto" && rule.tone && rule.delay) {
                      // Generate AI reply with specific tone
                      const aiReplyResult = await step.run(
                        `generate-ai-reply-${googleReviewId}`,
                        async () => {
                          return await generateAutoReply(
                            reviewerName,
                            comment,
                            starRating,
                            location.locationName,
                            rule.tone!
                          );
                        }
                      );

                      if (aiReplyResult.success && aiReplyResult.reply) {
                        // Apply delay if configured
                        const delayDuration = getDelayDuration(rule.delay);
                        if (delayDuration !== "0s") {
                          logger.info(
                            `Applying delay of ${delayDuration} before posting reply`
                          );
                          await step.sleep(
                            `delay-reply-${googleReviewId}`,
                            delayDuration
                          );
                        }

                        // Post reply to Google API
                        const postResult = await step.run(
                          `post-reply-to-google-${googleReviewId}`,
                          async () => {
                            return await postAutoReplyToGoogle(
                              location.googleLocationId,
                              googleReviewId,
                              aiReplyResult.reply!,
                              accessToken
                            );
                          }
                        );

                        if (postResult.success) {
                          // Update database to mark as replied
                          await step.run(
                            `mark-review-replied-${googleReviewId}`,
                            async () => {
                              await markReviewAsReplied(
                                reviewId,
                                aiReplyResult.reply!
                              );
                            }
                          );

                          logger.info(
                            `Successfully auto-replied to ${starRating}-star review: ${googleReviewId}`
                          );
                        } else {
                          logger.error(
                            `Failed to post auto-reply to Google: ${postResult.error}`
                          );
                        }
                      } else {
                        logger.error(
                          `Failed to generate AI reply: ${aiReplyResult.error}`
                        );
                      }
                    }

                    // Handle notifications for 3-star reviews
                    if (starRating === 3 && rule.notify) {
                      await step.run(
                        `notify-3star-${googleReviewId}`,
                        async () => {
                          await sendThreeStarNotification({
                            reviewerName,
                            starRating,
                            comment,
                            locationName: location.locationName,
                            reviewDate,
                          });
                        }
                      );
                    }

                    // Handle email notifications for negative reviews (1-2 stars)
                    if (starRating <= 2 && rule.notifyEmail && userEmail) {
                      await step.run(
                        `notify-negative-${googleReviewId}`,
                        async () => {
                          await sendNegativeReviewNotification({
                            reviewerName,
                            starRating,
                            comment,
                            locationName: location.locationName,
                            reviewDate,
                            userEmail,
                          });
                        }
                      );
                    }
                  }
                }
              }
            }

            // Rate limit protection between pages
            if (pageToken) {
              await new Promise((resolve) => setTimeout(resolve, 500));
            }
          } catch (error) {
            // Handle GoogleApiError with intelligent retry logic
            if (isGoogleApiError(error)) {
              const apiError = error as GoogleApiError;

              // Log structured error info
              logger.error(`Google API error for location ${locationId}:`, {
                status: apiError.status,
                code: apiError.code,
                message: apiError.message,
                isRetryable: apiError.isRetryable,
                retryAfterMs: apiError.retryAfterMs,
              });

              // Rate limit / quota errors - retryable
              if (apiError.code === "RATE_LIMITED" || apiError.code === "QUOTA_EXCEEDED") {
                logger.warn(
                  `Rate limit hit for location ${locationId}, will retry after backoff`
                );
                // Throw to let Inngest retry with exponential backoff
                throw apiError;
              }

              // Auth errors - non-retryable, mark account as expired
              if (apiError.code === "UNAUTHORIZED" || apiError.code === "FORBIDDEN") {
                logger.error(
                  `Auth error for location ${locationId} - marking account as expired`
                );
                await db
                  .update(googleAccounts)
                  .set({ status: "expired", updatedAt: new Date() })
                  .where(eq(googleAccounts.id, accountId));

                throw new NonRetriableError(
                  `Google account authorization failed: ${apiError.toUserMessage()}`
                );
              }

              // Server errors (5xx) - retryable
              if (apiError.code === "SERVER_ERROR" || apiError.code === "NETWORK_ERROR") {
                logger.warn(
                  `Server/network error for location ${locationId}, will retry`
                );
                throw apiError;
              }

              // Other errors (400, 404, etc.) - non-retryable
              if (!apiError.isRetryable) {
                throw new NonRetriableError(
                  `Google API error: ${apiError.toUserMessage()}`
                );
              }

              // Default: let it retry
              throw apiError;
            }

            // Non-GoogleApiError - log and rethrow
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
          reviewIds: processedReviewIds,
          newReviewIds,
        };
      })) as unknown as { syncedCount: number; avgRating: number | null; totalCount: number | null; reviewIds: string[]; newReviewIds: string[] };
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

    // Step 6: Dispatch AI processing event (background processing)
    if (syncResult.reviewIds.length > 0) {
      await step.sendEvent("dispatch-ai-processing", [
        {
          name: "app/ai.process_reviews",
          data: {
            locationId,
            reviewIds: syncResult.reviewIds,
          },
        },
      ]);
      
      logger.info(`Dispatched AI processing event for ${syncResult.reviewIds.length} reviews`);
    }

    // Step 7: Update location stats and reset syncing flag
    await step.run("update-location-stats", async () => {
      await db
        .update(locations)
        .set({
          averageRating: syncResult.avgRating?.toString() ?? null,
          totalReviewCount: syncResult.totalCount ?? syncResult.syncedCount,
          lastSyncAt: new Date(),
          isSyncing: false,
          lastSyncStatus: "success",
          lastSyncError: null,
        })
        .where(eq(locations.id, locationId));
    });

    // Step 8: Add small delay to avoid hammering the API
    await step.sleep("rate-limit-cooldown", "1s");

    logger.info(
      `Successfully synced ${syncResult.syncedCount} reviews for location ${locationId}, dispatched AI processing for ${syncResult.reviewIds.length} reviews`
    );

    return {
      success: true,
      message: `Synced ${syncResult.syncedCount} review(s), AI processing dispatched for ${syncResult.reviewIds.length} review(s)`,
      reviewsSynced: syncResult.syncedCount,
      aiProcessingDispatched: syncResult.reviewIds.length,
      location: {
        id: location.id,
        name: location.locationName,
        averageRating: syncResult.avgRating,
        totalReviewCount: syncResult.totalCount,
      },
    };
  }
);
