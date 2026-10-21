/**
 * NNH AI Studio - Batch Reply Generator
 *
 * Background job for generating AI replies for multiple reviews at once.
 * Generates replies AND posts them directly to Google Business Profile.
 * Negative reviews (1-3 stars) are saved as drafts for manual approval.
 */

import { inngest } from "../client";
import { db } from "@/lib/db";
import {
  reviews,
  locations,
  businessDna,
  googleAccounts,
  agentActions,
  type BusinessDNA,
} from "@/lib/db/schema";
import { and, eq, inArray } from "drizzle-orm";
import { generateReviewReply } from "@/lib/ai/generate-reply";
import {
  getValidAccessToken,
  createMyBusinessClient,
  buildResourceName,
} from "@/lib/google/api-client";
import { logger, logError } from "@/lib/logger";
import { validateReviewBatchSelection } from "@/lib/reviews/review-batch-validation";
import { saveReviewReplyDraftForApproval } from "@/lib/reviews/review-reply-drafts";
import { getEntitlementsForProfile } from "@/app/data/subscription";

interface BatchReplyResult {
  reviewId: string;
  success: boolean;
  draftReply?: string;
  posted?: boolean;
  error?: string;
  usedFallback?: boolean;
}

/**
 * Batch Generate & Post Replies for Multiple Reviews
 *
 * Generates AI-powered replies for selected reviews and posts them to Google.
 * Positive reviews (4-5 stars) are auto-posted.
 * Negative reviews (1-3 stars) are saved as drafts for manual approval.
 */
export const batchGenerateReplies = inngest.createFunction(
  {
    id: "batch-generate-replies",
    name: "Review: Batch Generate Replies",
    concurrency: {
      limit: 1,
      key: "event.data.locationId",
    },
    retries: 2,
  },
  { event: "app/review.batch_reply" },
  async ({ event, step }) => {
    const { locationId, reviewIds, userId, mode = "draft" } = event.data;
    const reviewSelection = validateReviewBatchSelection(reviewIds, []);
    const requestedReviewIds = reviewSelection.uniqueReviewIds;

    // Step 1: Fetch location, business DNA, and Google account
    const locationData = await step.run("fetch-location-data", async () => {
      const [loc] = await db
        .select({
          id: locations.id,
          locationName: locations.locationName,
          googleLocationId: locations.googleLocationId,
          accountId: locations.accountId,
        })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);

      if (loc === undefined || loc === null) {
        throw new Error("Location not found");
      }

      // Fetch Business DNA
      const [dna] = await db
        .select()
        .from(businessDna)
        .where(eq(businessDna.locationId, locationId))
        .limit(1);

      // Fetch Google Account for posting
      const [account] = await db
        .select({
          id: googleAccounts.id,
          profileId: googleAccounts.profileId,
          googleAccountId: googleAccounts.googleAccountId,
          accessToken: googleAccounts.accessToken,
          refreshToken: googleAccounts.refreshToken,
          tokenExpiresAt: googleAccounts.tokenExpiresAt,
          status: googleAccounts.status,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.id, loc.accountId))
        .limit(1);

      return { location: loc, dna, account: account ?? null };
    });

    const effectiveUserId =
      (userId ?? "").trim() !== ""
        ? userId
        : locationData.account?.profileId;

    // Step 2: Fetch the reviews to reply to
    const reviewsToProcess = await step.run("fetch-reviews", async () => {
      return db
        .select({
          id: reviews.id,
          reviewerName: reviews.reviewerName,
          starRating: reviews.starRating,
          comment: reviews.comment,
          reply: reviews.reply,
          isReplied: reviews.isReplied,
          googleReviewId: reviews.googleReviewId,
          googleReviewName: reviews.googleReviewName,
        })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, locationId),
            inArray(reviews.id, requestedReviewIds),
          ),
        )
        .limit(requestedReviewIds.length);
    });

    const validatedSelection = validateReviewBatchSelection(
      requestedReviewIds,
      reviewsToProcess.map((review) => review.id),
    );

    if (!validatedSelection.isValid) {
      logger.warn({
        action: "batch-reply",
        message: "Rejected batch reply with cross-location review IDs",
        locationId,
        invalidReviewIds: validatedSelection.invalidReviewIds,
      });

      return {
        status: "error",
        message: "One or more selected reviews do not belong to this location.",
        totalRequested: requestedReviewIds.length,
        results: validatedSelection.invalidReviewIds.map((reviewId) => ({
          reviewId,
          success: false,
          posted: false,
          error: "Review does not belong to the requested location",
        })),
      };
    }

    if (reviewsToProcess.length === 0) {
      return {
        status: "error",
        message: "No reviews found",
        results: [],
      };
    }

    // Free accounts get a monthly allowance of AI reply drafts. A batch may
    // not spend more than what is left; the rest is reported, not generated.
    const replyAllowance = await step.run("check-reply-quota", async () => {
      const entitlements = await getEntitlementsForProfile(
        effectiveUserId ?? "",
      );
      const remaining = entitlements.remaining.aiRepliesPerMonth;
      return {
        allowed: Number.isFinite(remaining)
          ? Math.max(0, Math.floor(remaining))
          : reviewsToProcess.length,
        limit: entitlements.quotas.aiRepliesPerMonth,
        autoReplyAllowed: Boolean(entitlements.features.autoReply),
      };
    });
    const skippedForQuota = Math.max(
      0,
      reviewsToProcess.length - replyAllowance.allowed,
    );
    if (skippedForQuota > 0) {
      logger.warn({
        action: "batch-reply",
        message: `Reply quota reached (${replyAllowance.limit}/month); skipping ${skippedForQuota} review(s)`,
        locationId,
      });
      reviewsToProcess.splice(replyAllowance.allowed);
    }
    if (reviewsToProcess.length === 0) {
      return {
        status: "quota_exceeded",
        message: "Monthly AI reply allowance used up",
        totalRequested: requestedReviewIds.length,
        skippedForQuota,
        results: [],
      };
    }

    // Check if we can post to Google
    const canPost =
      locationData.account !== null &&
      locationData.account.status !== "disconnected" &&
      locationData.account.status !== "expired";

    // Step 3: Generate replies and post to Google
    const results: BatchReplyResult[] = [];

    for (const review of reviewsToProcess) {
      // Skip reviews that already have replies posted to Google
      if (review.isReplied === true) {
        results.push({
          reviewId: review.id,
          success: false,
          posted: false,
          error: "Review already has a posted reply",
        });
        continue;
      }

      const hasExistingDraft = (review.reply ?? "").trim() !== "";
      if (hasExistingDraft) {
        results.push({
          reviewId: review.id,
          success: false,
          posted: false,
          error: "Review already has a draft reply pending approval",
        });
        continue;
      }

      const result = await step.run(
        `generate-and-post-${review.id}`,
        async () => {
          let generatedReply = "";

          try {
            // Generate reply using AI
            const aiResult = await generateReviewReply(
              {
                reviewerName: review.reviewerName,
                comment: review.comment,
                rating: review.starRating,
              },
              locationData.location.locationName,
              locationData.dna as unknown as BusinessDNA | null,
              locationId,
              effectiveUserId,
            );

            const reply = aiResult.reply;
            const hasReply =
              reply !== undefined && reply !== null && reply !== "";
            if (aiResult.success !== true || !hasReply) {
              return {
                reviewId: review.id,
                success: false,
                posted: false,
                error: aiResult.error ?? "Failed to generate reply",
              };
            }

            generatedReply = reply as string;
            const isNegative = review.starRating <= 3;

            // Negative reviews: save as draft only (requires manual approval)
            if (isNegative) {
              await saveReviewReplyDraftForApproval({
                database: db,
                locationId,
                reviewId: review.id,
                reviewerName: review.reviewerName,
                starRating: review.starRating,
                comment: review.comment,
                draftReply: generatedReply,
                reasoning: `Batch-generated reply for ${review.starRating}-star review from ${review.reviewerName}. Requires approval because the rating is ${review.starRating}/5 stars.`,
                confidenceScore: 0.7,
                priority: review.starRating <= 1 ? "high" : "medium",
              });

              logger.info({
                action: "batch-reply",
                message: `Draft saved for ${review.starRating}-star review (needs approval)`,
                reviewId: review.id,
                locationId,
              });

              return {
                reviewId: review.id,
                success: true,
                draftReply: generatedReply,
                posted: false,
                usedFallback: aiResult.usedFallbackTemplate,
              };
            }

            // In draft mode or when auto-reply feature is not entitled, save as draft and never post
            if (mode !== "auto_post" || !replyAllowance.autoReplyAllowed) {
              await saveReviewReplyDraftForApproval({
                database: db,
                locationId,
                reviewId: review.id,
                reviewerName: review.reviewerName,
                starRating: review.starRating,
                comment: review.comment,
                draftReply: generatedReply,
                reasoning:
                  mode !== "auto_post"
                    ? `Batch-generated reply for ${review.starRating}-star review from ${review.reviewerName}. Saved as draft per draft mode.`
                    : `Batch-generated reply for ${review.starRating}-star review from ${review.reviewerName}. Saved as draft because auto-reply is not enabled on your plan.`,
                confidenceScore: 0.7,
                priority: "medium",
                metadata: {
                  autoPostFailureReason:
                    mode !== "auto_post"
                      ? "draft_mode"
                      : "auto_reply_not_entitled",
                },
              });

              logger.info({
                action: "batch-reply",
                message: `Draft saved for ${review.starRating}-star review (${mode !== "auto_post" ? "draft mode" : "autoReply not enabled"})`,
                reviewId: review.id,
                locationId,
              });

              return {
                reviewId: review.id,
                success: true,
                draftReply: generatedReply,
                posted: false,
                usedFallback: aiResult.usedFallbackTemplate,
              };
            }

            // Positive reviews (4-5 stars): post directly to Google
            const hasAccount =
              locationData.account !== undefined &&
              locationData.account !== null;
            if (canPost !== true || !hasAccount) {
              await saveReviewReplyDraftForApproval({
                database: db,
                locationId,
                reviewId: review.id,
                reviewerName: review.reviewerName,
                starRating: review.starRating,
                comment: review.comment,
                draftReply: generatedReply,
                reasoning: `Batch-generated reply for ${review.starRating}-star review from ${review.reviewerName}. Saved as draft because no connected Google account was available for auto-posting.`,
                confidenceScore: 0.7,
                priority: "medium",
                metadata: {
                  autoPostFailureReason: "google_account_unavailable",
                },
              });

              return {
                reviewId: review.id,
                success: true,
                draftReply: generatedReply,
                posted: false,
                error: "Google account not available — saved as draft",
                usedFallback: aiResult.usedFallbackTemplate,
              };
            }

            // Get fresh access token
            const accessToken = await getValidAccessToken({
              ...locationData.account,
              tokenExpiresAt:
                locationData.account.tokenExpiresAt !== null &&
                locationData.account.tokenExpiresAt !== undefined
                  ? new Date(locationData.account.tokenExpiresAt)
                  : null,
            });
            if (accessToken === undefined || accessToken === null) {
              await saveReviewReplyDraftForApproval({
                database: db,
                locationId,
                reviewId: review.id,
                reviewerName: review.reviewerName,
                starRating: review.starRating,
                comment: review.comment,
                draftReply: generatedReply,
                reasoning: `Batch-generated reply for ${review.starRating}-star review from ${review.reviewerName}. Saved as draft because refreshing the Google token failed.`,
                confidenceScore: 0.7,
                priority: "medium",
                metadata: {
                  autoPostFailureReason: "token_refresh_failed",
                },
              });

              return {
                reviewId: review.id,
                success: true,
                draftReply: generatedReply,
                posted: false,
                error: "Token refresh failed — saved as draft",
              };
            }

            // Build review name for Google API
            let reviewName = review.googleReviewName;
            if (
              reviewName === undefined ||
              reviewName === null ||
              reviewName === ""
            ) {
              const parentName = buildResourceName(
                locationData.account.googleAccountId,
                locationData.location.googleLocationId,
              );
              reviewName = `${parentName}/reviews/${review.googleReviewId}`;
            }

            // Post to Google
            const mybusiness = createMyBusinessClient(accessToken);
            await mybusiness.accounts.locations.reviews.updateReply({
              name: reviewName,
              requestBody: { comment: generatedReply },
            });

            // Mark as replied in DB
            await db
              .update(reviews)
              .set({ reply: generatedReply, isReplied: true })
              .where(eq(reviews.id, review.id));

            await db.insert(agentActions).values({
              locationId,
              actionType: "reply_to_review",
              actionData: {
                reviewId: review.id,
                reviewerName: review.reviewerName,
                starRating: review.starRating,
                comment: review.comment,
                postedReply: generatedReply,
              },
              reasoning: `Batch reply to ${review.starRating}-star review from ${review.reviewerName}. Positive review — auto-posted.`,
              confidenceScore: 0.85,
              priority: "low",
              status: "executed",
              requiresApproval: false,
              executedAt: new Date(),
              outcomeSuccess: true,
            });

            logger.info({
              action: "batch-reply",
              message: "Reply posted to Google",
              reviewId: review.id,
              locationId,
              starRating: review.starRating,
            });

            return {
              reviewId: review.id,
              success: true,
              draftReply: generatedReply,
              posted: true,
              usedFallback: aiResult.usedFallbackTemplate,
            };
          } catch (error) {
            logError(`[BatchReply] Failed for review ${review.id}:`, error);

            if ((generatedReply ?? "").trim() !== "") {
              await saveReviewReplyDraftForApproval({
                database: db,
                locationId,
                reviewId: review.id,
                reviewerName: review.reviewerName,
                starRating: review.starRating,
                comment: review.comment,
                draftReply: generatedReply,
                reasoning: `Batch-generated reply for ${review.starRating}-star review from ${review.reviewerName}. Saved as draft because posting to Google failed.`,
                confidenceScore: 0.7,
                priority: "medium",
                metadata: {
                  autoPostFailureReason:
                    error instanceof Error ? error.message : "unknown_error",
                },
              });

              return {
                reviewId: review.id,
                success: true,
                draftReply: generatedReply,
                posted: false,
                error: "Posting to Google failed — saved as draft",
              };
            }

            return {
              reviewId: review.id,
              success: false,
              posted: false,
              error: error instanceof Error ? error.message : "Unknown error",
            };
          }
        },
      );

      results.push(result);

      // Delay between reviews to avoid rate limits
      await step.sleep(`rate-limit-${review.id}`, "800ms");
    }

    // Summary
    const successCount = results.filter((r) => r.success === true).length;
    const postedCount = results.filter((r) => r.posted === true).length;
    const draftCount = results.filter(
      (r) =>
        r.success === true &&
        (r.posted === false || r.posted === null || r.posted === undefined),
    ).length;
    const failureCount = results.filter(
      (r) =>
        r.success === false || r.success === null || r.success === undefined,
    ).length;

    logger.info({
      action: "batch-reply",
      message: `Batch complete: ${postedCount} posted, ${draftCount} drafts, ${failureCount} failed`,
      locationId,
      totalRequested: requestedReviewIds.length,
    });

    return {
      status: "completed",
      message: `Posted ${postedCount} replies, ${draftCount} saved as drafts, ${failureCount} failed`,
      totalRequested: requestedReviewIds.length,
      successCount,
      postedCount,
      draftCount,
      failureCount,
      results,
    };
  },
);
