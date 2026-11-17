/**
 * NNH AI Studio - Handle New Review (Auto-Reply)
 *
 * Inngest function triggered by `app/review.created` events.
 * Based on `autonomousSettings`, generates an AI reply and either:
 *   - Auto-posts it to Google (positive reviews, 4-5 stars)
 *   - Saves as draft pending approval (negative reviews, 1-3 stars)
 *
 * Enhanced with Smart Template Routing:
 *   - Detects review language (EN, AR, RU)
 *   - Analyzes sentiment (positive, negative, neutral)
 *   - Routes to matching template with Spintax resolution
 *   - Falls back to AI generation if no template matches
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
import { logger, logError } from "@/lib/logger";
import { locationSyncSkipReason } from "@/lib/locations/google-live";
import { analyzeReviewSmart } from "@/lib/ai/review-analysis/enhanced-analyzer";
import { routeToTemplate } from "@/lib/ai/review-analysis/template-router";
import { normalizeAutoReplyFlags } from "@/lib/reviews/auto-reply-settings";
import { saveReviewReplyDraftForApproval } from "@/lib/reviews/review-reply-drafts";
import type { TemplateVariables } from "@/lib/utils/template-resolver";
import { getEntitlementsForProfile } from "@/app/data/subscription";

// Types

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
// Helpers
// ============================================================================

interface ReplyEntitlement {
  /** Plan allows posting replies without approval. */
  autoReply: boolean;
  /** At least one AI reply draft is still allowed this month. */
  canDraft: boolean;
}

/** What the owner's plan allows for this review. */
async function readReplyEntitlement(
  profileId: string,
): Promise<ReplyEntitlement> {
  const entitlements = await getEntitlementsForProfile(profileId);
  return {
    autoReply: entitlements.features.autoReply,
    canDraft: entitlements.remaining.aiRepliesPerMonth > 0,
  };
}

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
    // Extract and type-cast event data
    const reviewId = event.data.reviewId as string;
    const locationId = event.data.locationId as string;
    const starRating = event.data.starRating as number;
    const reviewerName = event.data.reviewerName as string | undefined;
    const comment = event.data.comment as string | null;

    logger.info({
      action: "auto-reply",
      message: "Processing new review",
      reviewId,
      locationId,
      starRating: String(starRating),
    });

    // ─── Step 1: Load location + settings + DNA + Profile ─────────────────────
    const locationData = await step.run("load-location-data", async () => {
      // Fetch location with google account to get profileId
      const locResults = await db
        .select({
          id: locations.id,
          locationName: locations.locationName,
          googleLocationId: locations.googleLocationId,
          accountId: locations.accountId,
          autonomousEnabled: locations.autonomousEnabled,
          autonomousSettings: locations.autonomousSettings,
          // Get profileId from the related google account
          profileId: googleAccounts.profileId,
          pausedAt: locations.pausedAt,
          isLiveOnGoogle: locations.isLiveOnGoogle,
          isDemoAccount: googleAccounts.isDemo,
        })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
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

    const skip = locationSyncSkipReason(
      locationData.location,
      locationData.location.isDemoAccount,
    );
    if (skip !== null) {
      logger.info({
        action: "auto-reply",
        message: `Location skipped (${skip}); no auto-reply`,
        reviewId,
        locationId,
      });
      return { skipped: skip };
    }

    // Plans without autoReply still get a reply generated, but only as a
    // draft for approval; nothing is posted automatically.
    const replyEntitlement = await step.run(
      "check-auto-reply-entitlement",
      async () => readReplyEntitlement(locationData.location.profileId),
    );
    const autoReplyAllowed = replyEntitlement.autoReply;

    if (!replyEntitlement.canDraft) {
      logger.info({
        action: "auto-reply",
        message: "Monthly AI reply allowance used up; no draft generated",
        reviewId,
        locationId,
      });
      return { status: "skipped", reason: "reply_quota_exceeded", reviewId };
    }

    // ─── Step 2: Check if auto-reply is applicable ──────────────────
    const isPositive = starRating >= 4;
    const isNegative = starRating <= 3;
    const settings = normalizeAutoReplyFlags({
      enabled: locationData.location.autonomousEnabled,
      settings: locationData.location.autonomousSettings,
    });

    if (!locationData.location.autonomousEnabled) {
      logger.info({
        action: "auto-reply",
        message: "Autonomous disabled, skipping",
        locationId,
        reviewId,
      });
      return { status: "skipped", reason: "autonomous_disabled", reviewId };
    }

    if (settings.usedFallbackScope) {
      logger.warn({
        action: "auto-reply",
        message: "Auto-reply settings invalid, defaulting to positive_only",
        locationId,
        reviewId,
      });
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

    // ─── Step 3: Analyze Review (Language, Sentiment, Staff, Summary) ────
    const reviewAnalysis = await step.run("analyze-review", async () => {
      const analysis = await analyzeReviewSmart({
        comment,
        starRating,
        reviewerName,
      });

      logger.info({
        action: "auto-reply",
        message: "Review analyzed",
        reviewId,
        language: analysis.language,
        sentiment: analysis.sentiment,
        staffNames: analysis.staffNames,
        hasQuestion: analysis.hasQuestion,
      });

      return analysis;
    });

    // ─── Step 4: Try Smart Template Routing First ──────────────────────
    const templateResult = await step.run("route-to-template", async () => {
      // Build template variables
      const variables: TemplateVariables = {
        reviewerName,
        firstName: reviewerName?.split(" ")[0],
        businessName: locationData.location.locationName,
        rating: starRating,
        stars: "⭐".repeat(starRating),
        reviewSnippet: reviewAnalysis.reviewSummary,
        staffName: reviewAnalysis.staffNames[0],
        reviewSummary: reviewAnalysis.reviewSummary,
      };

      const result = await routeToTemplate({
        profileId: locationData.location.profileId,
        starRating,
        locationId,
        sentiment: reviewAnalysis.sentiment,
        language: reviewAnalysis.language,
        variables,
      });

      if (
        result.success &&
        result.resolvedContent !== null &&
        result.resolvedContent !== ""
      ) {
        logger.info({
          action: "auto-reply",
          message: "Template matched",
          reviewId,
          templateId: result.template?.id,
          matchType: result.matchType,
          languageUsed: result.languageUsed,
        });
      }

      return result;
    });

    // ─── Step 5: Generate Reply (Template or AI) ──────────────────────
    let generatedReply: string;
    let replySource: "template" | "ai" = "ai";

    if (
      templateResult.success &&
      templateResult.resolvedContent !== null &&
      templateResult.resolvedContent !== ""
    ) {
      // Use template response
      generatedReply = templateResult.resolvedContent;
      replySource = "template";

      logger.info({
        action: "auto-reply",
        message: "Using template response",
        reviewId,
        templateId: templateResult.template?.id,
      });
    } else {
      // Fall back to AI generation
      const aiResult = await step.run("generate-ai-reply", async () => {
        const result = await generateReviewReply(
          { reviewerName: reviewerName ?? "", comment, rating: starRating },
          locationData.location.locationName,
          locationData.dna as unknown as BusinessDNA | null,
          locationId,
          locationData.location.profileId,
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

      generatedReply = aiResult.reply;
    }

    // ─── Step 6a: Negative (or not in plan) → save draft + pending action ─
    if (isNegative || !autoReplyAllowed) {
      const approvalReason = autoReplyAllowed
        ? `the rating is ${starRating}/5 stars`
        : "auto-reply is not included in the current plan";
      await step.run("save-draft-for-approval", async () => {
        await saveReviewReplyDraftForApproval({
          database: db,
          locationId,
          reviewId,
          reviewerName,
          starRating,
          comment,
          draftReply: generatedReply,
          reasoning: `Auto-generated ${replySource === "template" ? "template-based" : "AI"} reply for ${starRating}-star ${reviewAnalysis.sentiment} review from ${reviewerName} (${reviewAnalysis.language.toUpperCase()}). Requires approval because ${approvalReason}.`,
          confidenceScore: replySource === "template" ? 0.8 : 0.7,
          priority: starRating <= 1 ? "high" : "medium",
          metadata: {
            replySource,
            templateId: templateResult.template?.id,
            reviewLanguage: reviewAnalysis.language,
            reviewSentiment: reviewAnalysis.sentiment,
            staffMentioned: reviewAnalysis.staffNames,
          },
        });

        logger.info({
          action: "auto-reply",
          message: autoReplyAllowed
            ? "Draft saved for approval"
            : "Auto-reply not in plan; saved as draft",
          reviewId,
          locationId,
          replySource,
          sentiment: reviewAnalysis.sentiment,
          language: reviewAnalysis.language,
        });
      });

      return {
        status: "draft_saved",
        requiresApproval: true,
        reviewId,
        locationId,
        starRating,
        replySource,
        sentiment: reviewAnalysis.sentiment,
        language: reviewAnalysis.language,
      };
    }

    // ─── Step 6b: Positive → auto-post to Google ────────────────────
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
            await saveReviewReplyDraftForApproval({
              database: db,
              locationId,
              reviewId,
              reviewerName,
              starRating,
              comment,
              draftReply: generatedReply,
              reasoning: `Auto-generated ${replySource === "template" ? "template-based" : "AI"} reply for ${starRating}-star ${reviewAnalysis.sentiment} review from ${reviewerName} (${reviewAnalysis.language.toUpperCase()}). Saved as draft because no connected Google account was available for auto-posting.`,
              confidenceScore: replySource === "template" ? 0.75 : 0.7,
              priority: "medium",
              metadata: {
                replySource,
                templateId: templateResult.template?.id,
                reviewLanguage: reviewAnalysis.language,
                reviewSentiment: reviewAnalysis.sentiment,
                staffMentioned: reviewAnalysis.staffNames,
                autoPostFailureReason: "google_account_not_found",
              },
            });
            return {
              success: false as const,
              error: "Google account not found",
              savedAsDraft: true,
            };
          }

          if (
            account.status === "disconnected" ||
            account.status === "expired"
          ) {
            await saveReviewReplyDraftForApproval({
              database: db,
              locationId,
              reviewId,
              reviewerName,
              starRating,
              comment,
              draftReply: generatedReply,
              reasoning: `Auto-generated ${replySource === "template" ? "template-based" : "AI"} reply for ${starRating}-star ${reviewAnalysis.sentiment} review from ${reviewerName} (${reviewAnalysis.language.toUpperCase()}). Saved as draft because the Google account status is ${account.status}.`,
              confidenceScore: replySource === "template" ? 0.75 : 0.7,
              priority: "medium",
              metadata: {
                replySource,
                templateId: templateResult.template?.id,
                reviewLanguage: reviewAnalysis.language,
                reviewSentiment: reviewAnalysis.sentiment,
                staffMentioned: reviewAnalysis.staffNames,
                autoPostFailureReason: `account_${account.status}`,
              },
            });
            return {
              success: false as const,
              error: `Account status: ${account.status}`,
              savedAsDraft: true,
            };
          }

          const accessToken = await getValidAccessToken(account);
          if (accessToken === null || accessToken === undefined) {
            await saveReviewReplyDraftForApproval({
              database: db,
              locationId,
              reviewId,
              reviewerName,
              starRating,
              comment,
              draftReply: generatedReply,
              reasoning: `Auto-generated ${replySource === "template" ? "template-based" : "AI"} reply for ${starRating}-star ${reviewAnalysis.sentiment} review from ${reviewerName} (${reviewAnalysis.language.toUpperCase()}). Saved as draft because refreshing the Google token failed.`,
              confidenceScore: replySource === "template" ? 0.75 : 0.7,
              priority: "medium",
              metadata: {
                replySource,
                templateId: templateResult.template?.id,
                reviewLanguage: reviewAnalysis.language,
                reviewSentiment: reviewAnalysis.sentiment,
                staffMentioned: reviewAnalysis.staffNames,
                autoPostFailureReason: "token_refresh_failed",
              },
            });
            return {
              success: false as const,
              error: "Failed to refresh token",
              savedAsDraft: true,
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

          return { success: true as const };
        } catch (error) {
          logError("[AutoReply] Failed to post reply to Google:", error);

          await saveReviewReplyDraftForApproval({
            database: db,
            locationId,
            reviewId,
            reviewerName,
            starRating,
            comment,
            draftReply: generatedReply,
            reasoning: `Auto-generated ${replySource === "template" ? "template-based" : "AI"} reply for ${starRating}-star ${reviewAnalysis.sentiment} review from ${reviewerName} (${reviewAnalysis.language.toUpperCase()}). Saved as draft because posting to Google failed.`,
            confidenceScore: replySource === "template" ? 0.75 : 0.7,
            priority: "medium",
            metadata: {
              replySource,
              templateId: templateResult.template?.id,
              reviewLanguage: reviewAnalysis.language,
              reviewSentiment: reviewAnalysis.sentiment,
              staffMentioned: reviewAnalysis.staffNames,
              autoPostFailureReason:
                error instanceof Error ? error.message : "unknown_error",
            },
          });

          return {
            success: false as const,
            error: error instanceof Error ? error.message : "Unknown error",
            savedAsDraft: true,
          };
        }
      },
    );

    // ─── Step 6c: Record the posted reply ───────────────────────────
    // Separate step: once Google accepted the reply, a DB failure here must
    // retry only these writes (the post step is memoized, so no double post)
    // and must never fall back to a "posting failed" draft.
    if (postResult.success) {
      await step.run("record-posted-reply", async () => {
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
            // Enhanced metadata
            replySource,
            templateId: templateResult.template?.id,
            reviewLanguage: reviewAnalysis.language,
            reviewSentiment: reviewAnalysis.sentiment,
            staffMentioned: reviewAnalysis.staffNames,
          },
          reasoning: `Automatically replied to ${starRating}-star ${reviewAnalysis.sentiment} review from ${reviewerName} (${reviewAnalysis.language.toUpperCase()}) using ${replySource === "template" ? "template" : "AI"}. Positive review — auto-posted.`,
          confidenceScore: replySource === "template" ? 0.9 : 0.85,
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
      });
    }

    if (!postResult.success) {
      if (postResult.savedAsDraft !== true) {
        return {
          status: "error",
          reason: "auto_post_failed",
          error: postResult.error,
          reviewId,
          locationId,
          starRating,
          replySource,
          sentiment: reviewAnalysis.sentiment,
          language: reviewAnalysis.language,
        };
      }

      return {
        status: "draft_saved",
        autoPosted: false,
        reviewId,
        locationId,
        starRating,
        replySource,
        sentiment: reviewAnalysis.sentiment,
        language: reviewAnalysis.language,
        error: postResult.error,
      };
    }

    return {
      status: "posted",
      autoPosted: true,
      reviewId,
      locationId,
      starRating,
      replySource,
      sentiment: reviewAnalysis.sentiment,
      language: reviewAnalysis.language,
      templateId: templateResult.template?.id,
    };
  },
);
