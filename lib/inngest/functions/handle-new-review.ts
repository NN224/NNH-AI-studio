/**
 * NNH AI Studio - Handle New Review (Auto-Reply)
 *
 * Inngest function triggered by `app/review.created` events.
 * Based on `autonomousSettings`, generates an AI reply and either:
 *   - Auto-posts it to Google (positive reviews, 4-5 stars)
 *   - Saves as draft pending approval (negative reviews, 1-3 stars)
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
import { eq } from "drizzle-orm";
import { generateReviewReply } from "@/lib/ai/generate-reply";
import {
  getValidAccessToken,
  createMyBusinessClient,
  buildResourceName,
} from "@/lib/google/api-client";
import { logger } from "@/lib/logger";
import { logError } from "@/lib/logger/newrelic";

// ============================================================================
// Types
// ============================================================================

interface PostResultSuccess {
  success: true;
}

interface PostResultFailure {
  success: false;
  error: string;
  savedAsDraft?: boolean;
}

type PostResult = PostResultSuccess | PostResultFailure;

// ============================================================================
// Handler
// ============================================================================

/**
 * Handle New Review — Auto-Reply Handler
 *
 * Listens for `app/review.created` events dispatched by sync-reviews.ts
 * when `location.autonomousEnabled` is true.
 *
 * Flow:
 *  1. Load location + autonomousSettings
 *  2. Determine if this review type should be auto-replied
 *  3. Generate AI reply using Business DNA
 *  4. Positive (4-5★): post directly to Google
 *  5. Negative (1-3★): save draft → pending_approval in agentActions
 */
export const handleNewReview = inngest.createFunction(
  {
    id: "handle-new-review-auto-reply",
    name: "Review: Auto-Reply Handler",
    concurrency: {
      limit: 2,
      key: "event.data.locationId",
    },
    retries: 2,
    throttle: {
      limit: 10,
      period: "1m",
      key: "event.data.locationId",
    },
  },
  { event: "app/review.created" },
  async ({ event, step }) => {
    const { reviewId, locationId, starRating, reviewerName, comment } =
      event.data;

    logger.info({
      action: "auto-reply",
      message: "Processing new review",
      reviewId,
      locationId,
      starRating: String(starRating),
    });

    // ─── Step 1: Load location + settings + DNA ─────────────────────
    const locationData = await step.run("load-location-data", async () => {
      const locResults = await db
        .select({
          id: locations.id,
          locationName: locations.locationName,
          googleLocationId: locations.googleLocationId,
          accountId: locations.accountId,
          autonomousEnabled: locations.autonomousEnabled,
          autonomousSettings: locations.autonomousSettings,
        })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);

      const loc = locResults[0];
      if (loc === undefined) {
        throw new Error(`Location ${locationId} not found`);
      }

      // Fetch Business DNA
      const dnaResults = await db
        .select()
        .from(businessDna)
        .where(eq(businessDna.locationId, locationId))
        .limit(1);

      return {
        location: loc,
        dna: dnaResults[0] ?? null,
      };
    });

    // ─── Step 2: Check if auto-reply is applicable ──────────────────
    const isPositive = starRating >= 4;
    const isNegative = starRating <= 3;
    const settings = locationData.location.autonomousSettings;

    if (!locationData.location.autonomousEnabled || settings === null) {
      logger.info({
        action: "auto-reply",
        message: "Autonomous disabled, skipping",
        locationId,
        reviewId,
      });
      return { status: "skipped", reason: "autonomous_disabled", reviewId };
    }

    if (isPositive && !settings.autoReplyPositive) {
      logger.info({
        action: "auto-reply",
        message: "Positive auto-reply disabled",
        locationId,
        reviewId,
      });
      return { status: "skipped", reason: "positive_disabled", reviewId };
    }

    if (isNegative && !settings.autoReplyNegative) {
      logger.info({
        action: "auto-reply",
        message: "Negative auto-reply disabled",
        locationId,
        reviewId,
      });
      return { status: "skipped", reason: "negative_disabled", reviewId };
    }

    // Check if already replied
    const existingReviewResult = await step.run(
      "check-existing-reply",
      async () => {
        const reviewRows = await db
          .select({ isReplied: reviews.isReplied, reply: reviews.reply })
          .from(reviews)
          .where(eq(reviews.id, reviewId))
          .limit(1);
        return reviewRows[0] ?? null;
      },
    );

    if (
      existingReviewResult !== null &&
      (existingReviewResult.isReplied === true ||
        (existingReviewResult.reply !== null &&
          existingReviewResult.reply !== ""))
    ) {
      return { status: "skipped", reason: "already_replied", reviewId };
    }

    // ─── Step 3: Generate AI Reply ──────────────────────────────────
    const aiResult = await step.run("generate-ai-reply", async () => {
      const result = await generateReviewReply(
        { reviewerName, comment, rating: starRating },
        locationData.location.locationName,
        locationData.dna as unknown as BusinessDNA | null,
        locationId,
      );

      if (
        !result.success ||
        result.reply === null ||
        result.reply === undefined ||
        result.reply === ""
      ) {
        const errorMsg =
          result.error !== null && result.error !== undefined
            ? String(result.error)
            : "Generation failed";
        logger.warn({ action: "auto-reply", error: errorMsg, reviewId });
        return { success: false as const, error: errorMsg, reply: undefined };
      }

      return {
        success: true as const,
        reply: result.reply,
        usedFallback: result.usedFallbackTemplate ?? false,
        error: undefined,
      };
    });

    if (!aiResult.success || aiResult.reply === undefined) {
      const errMsg =
        "error" in aiResult && typeof aiResult.error === "string"
          ? aiResult.error
          : "Unknown error";
      return {
        status: "error",
        reason: "ai_generation_failed",
        error: errMsg,
        reviewId,
      };
    }

    const generatedReply = aiResult.reply;

    // ─── Step 4a: Negative → save draft + create pending action ─────
    if (isNegative) {
      await step.run("save-draft-for-approval", async () => {
        // Save draft to review
        await db
          .update(reviews)
          .set({ reply: generatedReply })
          .where(eq(reviews.id, reviewId));

        // Create agent action for approval
        await db.insert(agentActions).values({
          locationId,
          actionType: "reply_to_review",
          actionData: {
            reviewId,
            reviewerName,
            starRating,
            comment,
            draftReply: generatedReply,
          },
          reasoning: `Auto-generated reply for ${starRating}-star review from ${reviewerName}. Requires approval because the rating is ${starRating}/5 stars.`,
          confidenceScore: 0.7,
          priority: starRating <= 1 ? "high" : "medium",
          status: "pending_approval",
          requiresApproval: true,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        });

        logger.info({
          action: "auto-reply",
          message: "Draft saved for approval",
          reviewId,
          locationId,
        });
      });

      return {
        status: "draft_saved",
        requiresApproval: true,
        reviewId,
        locationId,
        starRating,
      };
    }

    // ─── Step 4b: Positive → auto-post to Google ────────────────────
    const postResult: PostResult = await step.run(
      "post-reply-to-google",
      async () => {
        try {
          // Get Google account + fresh token
          const accountRows = await db
            .select({
              id: googleAccounts.id,
              googleAccountId: googleAccounts.googleAccountId,
              accessToken: googleAccounts.accessToken,
              refreshToken: googleAccounts.refreshToken,
              tokenExpiresAt: googleAccounts.tokenExpiresAt,
              status: googleAccounts.status,
            })
            .from(googleAccounts)
            .where(eq(googleAccounts.id, locationData.location.accountId))
            .limit(1);

          const account = accountRows[0];
          if (account === undefined) {
            return {
              success: false as const,
              error: "Google account not found",
            };
          }

          if (
            account.status === "disconnected" ||
            account.status === "expired"
          ) {
            return {
              success: false as const,
              error: `Account status: ${account.status}`,
            };
          }

          const accessToken = await getValidAccessToken(account);
          if (accessToken === null || accessToken === undefined) {
            return {
              success: false as const,
              error: "Failed to refresh token",
            };
          }

          // Get review's Google name for the API call
          const reviewRows = await db
            .select({
              googleReviewId: reviews.googleReviewId,
              googleReviewName: reviews.googleReviewName,
            })
            .from(reviews)
            .where(eq(reviews.id, reviewId))
            .limit(1);

          const reviewRow = reviewRows[0];
          if (reviewRow === undefined) {
            return { success: false as const, error: "Review not found" };
          }

          let reviewName = reviewRow.googleReviewName;
          if (reviewName === null || reviewName === "") {
            const parentName = buildResourceName(
              account.googleAccountId,
              locationData.location.googleLocationId,
            );
            reviewName = `${parentName}/reviews/${reviewRow.googleReviewId}`;
          }

          // Post to Google
          const mybusiness = createMyBusinessClient(accessToken);
          await mybusiness.accounts.locations.reviews.updateReply({
            name: reviewName,
            requestBody: { comment: generatedReply },
          });

          // Update DB
          await db
            .update(reviews)
            .set({ reply: generatedReply, isReplied: true })
            .where(eq(reviews.id, reviewId));

          // Log as executed agent action
          await db.insert(agentActions).values({
            locationId,
            actionType: "reply_to_review",
            actionData: {
              reviewId,
              reviewerName,
              starRating,
              comment,
              postedReply: generatedReply,
            },
            reasoning: `Automatically replied to ${starRating}-star review from ${reviewerName}. Positive review — auto-posted.`,
            confidenceScore: 0.85,
            priority: "low",
            status: "executed",
            requiresApproval: false,
            executedAt: new Date(),
            outcomeSuccess: true,
          });

          logger.info({
            action: "auto-reply",
            message: "Reply posted to Google",
            reviewId,
            locationId,
          });

          return { success: true as const };
        } catch (error) {
          logError("[AutoReply] Failed to post reply to Google:", error);

          // Fallback: save as draft so the reply isn't lost
          await db
            .update(reviews)
            .set({ reply: generatedReply })
            .where(eq(reviews.id, reviewId));

          return {
            success: false as const,
            error: error instanceof Error ? error.message : "Unknown error",
            savedAsDraft: true,
          };
        }
      },
    );

    if (!postResult.success) {
      return {
        status: "draft_saved",
        autoPosted: false,
        reviewId,
        locationId,
        starRating,
        error: postResult.error,
      };
    }

    return {
      status: "posted",
      autoPosted: true,
      reviewId,
      locationId,
      starRating,
    };
  },
);
