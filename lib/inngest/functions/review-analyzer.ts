/**
 * NNH AI Studio - Review Analyzer Inngest Function
 *
 * Background job for analyzing reviews:
 * 1. Sentiment analysis
 * 2. Issue categorization
 * 3. Pattern detection and storage
 * 4. Priority scoring
 * 5. Auto-ticket creation for critical issues
 */

import { inngest } from "../client";
import { db } from "@/lib/db";
import {
  reviews,
  internalTickets,
  locations,
  googleAccounts,
  profiles,
  type NewInternalTicket,
} from "@/lib/db/schema";
import { and, eq, isNull } from "drizzle-orm";
import { analyzeReview } from "@/lib/ai/review-analysis";
import {
  upsertPattern,
  detectPatternType,
  extractTopic,
} from "@/lib/ai/review-analysis/pattern-detector";
import { logError } from "@/lib/logger";

/**
 * Analyze a single review
 * Triggered when a new review is synced
 */
export const analyzeReviewJob = inngest.createFunction(
  {
    id: "analyze-review",
    name: "Review: Analyze Sentiment & Patterns",
    concurrency: {
      limit: 5,
      key: "event.data.locationId",
    },
    retries: 3,
  },
  { event: "app/review.analyze" },
  async ({ event, step }) => {
    const { reviewId, locationId } = event.data;

    // Step 0: Check if location owner has AI access (paid plan only)
    const canAnalyze = await step.run("check-ai-access", async () => {
      const [row] = await db
        .select({ subscriptionTier: profiles.subscriptionTier })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
        .where(eq(locations.id, locationId))
        .limit(1);
      return row?.subscriptionTier !== "free";
    });

    if (!canAnalyze) {
      return {
        status: "skipped",
        message: "Owner on free plan - AI analysis not available",
      };
    }

    // Step 1: Fetch the review
    const review = await step.run("fetch-review", async () => {
      const [r] = await db
        .select({
          comment: reviews.comment,
          starRating: reviews.starRating,
          isReplied: reviews.isReplied,
          reviewerName: reviews.reviewerName,
          analyzedAt: reviews.analyzedAt,
        })
        .from(reviews)
        .where(eq(reviews.id, reviewId))
        .limit(1);
      return r;
    });

    if (review === undefined || review === null) {
      return { status: "error", message: "Review not found" };
    }

    // Skip if already analyzed
    if (review.analyzedAt !== undefined && review.analyzedAt !== null) {
      return { status: "skipped", message: "Review already analyzed" };
    }

    // Step 2: Run AI analysis
    const analysis = await step.run("analyze-review", async () => {
      return analyzeReview({
        comment: review.comment,
        starRating: review.starRating,
        isReplied: review.isReplied ?? false,
      });
    });

    // Step 3: Save analysis to database
    await step.run("save-analysis", async () => {
      await db
        .update(reviews)
        .set({
          sentimentAnalysis: analysis.sentiment as unknown as Record<
            string,
            unknown
          >,
          issueCategories: analysis.issues.map((i) => i.category),
          priority: analysis.priority,
          analyzedAt: new Date(),
        })
        .where(eq(reviews.id, reviewId));
    });

    // Step 4: Detect and store patterns
    if (analysis.issues.length > 0 || analysis.sentiment.aspects.length > 0) {
      await step.run("store-patterns", async () => {
        const patternType = detectPatternType(
          review.starRating,
          analysis.sentiment,
          analysis.issues,
        );

        const topic = extractTopic(analysis.issues, analysis.sentiment);

        // Get a sample quote
        const quote = review.comment?.slice(0, 200) ?? null;

        // Get severity from first issue
        const severity =
          analysis.issues.length > 0 ? analysis.issues[0].severity : undefined;

        await upsertPattern(
          locationId,
          reviewId,
          topic,
          patternType,
          quote,
          severity,
        );
      });
    }

    // Step 5: Auto-create ticket for critical issues
    if (
      analysis.priority === "urgent" ||
      analysis.issues.some((i) => i.severity === "critical")
    ) {
      await step.run("create-ticket", async () => {
        const criticalIssue =
          analysis.issues.find((i) => i.severity === "critical") ||
          analysis.issues[0];

        const ticket: NewInternalTicket = {
          locationId,
          reviewId,
          title: `Urgent: ${criticalIssue?.category || "Critical Review"} from ${review.reviewerName}`,
          description: `${review.starRating}-star review requires immediate attention.\n\nReview: "${review.comment?.slice(0, 300)}..."`,
          category:
            (criticalIssue?.category as
              | "service"
              | "product"
              | "staff"
              | "facility"
              | "pricing"
              | "other") || "other",
          priority: "urgent",
          status: "open",
          suggestedAction:
            analysis.keyInsights.join(". ") ||
            "Review and respond to customer concerns",
        };

        await db.insert(internalTickets).values(ticket);
      });
    }

    return {
      status: "success",
      reviewId,
      sentiment: analysis.sentiment.label,
      priority: analysis.priority,
      issuesFound: analysis.issues.length,
      ticketCreated:
        analysis.priority === "urgent" ||
        analysis.issues.some((i) => i.severity === "critical"),
    };
  },
);

/**
 * Batch analyze multiple reviews
 * Used for initial analysis of existing reviews
 */
export const batchAnalyzeReviews = inngest.createFunction(
  {
    id: "batch-analyze-reviews",
    name: "Review: Batch Analysis",
    concurrency: {
      limit: 2,
      key: "event.data.locationId",
    },
    retries: 2,
  },
  { event: "app/review.batch_analyze" },
  async ({ event, step }) => {
    const { locationId, reviewIds } = event.data;

    // Check if location owner has AI access (paid plan only)
    const canAnalyze = await step.run("check-ai-access", async () => {
      const [row] = await db
        .select({ subscriptionTier: profiles.subscriptionTier })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
        .where(eq(locations.id, locationId))
        .limit(1);
      return row?.subscriptionTier !== "free";
    });

    if (!canAnalyze) {
      return {
        status: "skipped",
        message: "Owner on free plan - AI analysis not available",
        locationId,
        totalReviews: reviewIds.length,
        successful: 0,
        skipped: reviewIds.length,
        failed: 0,
      };
    }

    // Process reviews in smaller batches to avoid timeouts
    const BATCH_SIZE = 10;
    const results: { reviewId: string; status: string }[] = [];

    for (let i = 0; i < reviewIds.length; i += BATCH_SIZE) {
      const batch = reviewIds.slice(i, i + BATCH_SIZE);

      await step.run(`analyze-batch-${i}`, async () => {
        for (const reviewId of batch) {
          try {
            // Only the columns the analysis needs, and only rows not yet analyzed,
            // so a review that is already done costs a zero-row result, not a full row.
            const [review] = await db
              .select({
                comment: reviews.comment,
                starRating: reviews.starRating,
                isReplied: reviews.isReplied,
              })
              .from(reviews)
              .where(and(eq(reviews.id, reviewId), isNull(reviews.analyzedAt)))
              .limit(1);

            if (review === undefined) {
              results.push({ reviewId, status: "skipped" });
              continue;
            }

            // Analyze
            const analysis = await analyzeReview({
              comment: review.comment,
              starRating: review.starRating,
              isReplied: review.isReplied ?? false,
            });

            // Save
            await db
              .update(reviews)
              .set({
                sentimentAnalysis: analysis.sentiment as unknown as Record<
                  string,
                  unknown
                >,
                issueCategories: analysis.issues.map((i) => i.category),
                priority: analysis.priority,
                analyzedAt: new Date(),
              })
              .where(eq(reviews.id, reviewId));

            // Store pattern (for both issues AND positive sentiment aspects)
            if (
              analysis.issues.length > 0 ||
              analysis.sentiment.aspects.length > 0
            ) {
              const patternType = detectPatternType(
                review.starRating,
                analysis.sentiment,
                analysis.issues,
              );
              const topic = extractTopic(analysis.issues, analysis.sentiment);
              const severity =
                analysis.issues.length > 0
                  ? analysis.issues[0].severity
                  : undefined;
              await upsertPattern(
                locationId,
                reviewId,
                topic,
                patternType,
                review.comment?.slice(0, 200) ?? null,
                severity,
              );
            }

            results.push({ reviewId, status: "success" });
          } catch (error) {
            logError(
              `[BatchAnalyze] Error processing review ${reviewId}:`,
              error,
            );
            results.push({ reviewId, status: "error" });
          }
        }
      });

      // Small delay between batches to avoid rate limiting
      if (i + BATCH_SIZE < reviewIds.length) {
        await step.sleep("batch-delay", "2s");
      }
    }

    return {
      status: "complete",
      locationId,
      totalReviews: reviewIds.length,
      successful: results.filter((r) => r.status === "success").length,
      skipped: results.filter((r) => r.status === "skipped").length,
      failed: results.filter((r) => r.status === "error").length,
    };
  },
);
