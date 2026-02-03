/**
 * NNH AI Studio - Batch Reply Generator
 *
 * Background job for generating AI replies for multiple reviews at once.
 * Saves drafts (doesn't post to Google) - user must approve each reply.
 */

import { inngest } from "../client";
import { db } from "@/lib/db";
import { reviews, locations, businessDna, type BusinessDNA } from "@/lib/db/schema";
import { eq, inArray } from "drizzle-orm";
import { generateReviewReply } from "@/lib/ai/generate-reply";
import { logError } from '@/lib/logger/newrelic';

interface BatchReplyResult {
  reviewId: string;
  success: boolean;
  draftReply?: string;
  error?: string;
  usedFallback?: boolean;
}

/**
 * Batch Generate Replies for Multiple Reviews
 * 
 * Generates AI-powered draft replies for selected reviews.
 * Drafts are saved to the reply field but isReplied stays false until posted to Google.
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
    const { locationId, reviewIds, userId: _userId } = event.data;

    // Step 1: Fetch location and business DNA
    const locationData = await step.run("fetch-location-data", async () => {
      const [loc] = await db
        .select({
          id: locations.id,
          locationName: locations.locationName,
        })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);

      if (!loc) {
        throw new Error("Location not found");
      }

      // Fetch Business DNA for the location
      const [dna] = await db
        .select()
        .from(businessDna)
        .where(eq(businessDna.locationId, locationId))
        .limit(1);

      return { location: loc, dna };
    });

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
        })
        .from(reviews)
        .where(inArray(reviews.id, reviewIds));
    });

    if (reviewsToProcess.length === 0) {
      return {
        status: "error",
        message: "No reviews found",
        results: [],
      };
    }

    // Step 3: Generate replies for each review (sequentially to avoid rate limits)
    const results: BatchReplyResult[] = [];

    for (const review of reviewsToProcess) {
      // Skip reviews that already have replies posted to Google
      if (review.isReplied) {
        results.push({
          reviewId: review.id,
          success: false,
          error: "Review already has a posted reply",
        });
        continue;
      }

      const result = await step.run(`generate-reply-${review.id}`, async () => {
        try {
          // Note: dna from step.run is serialized (dates as strings), but generateReviewReply
          // only uses non-date fields so the cast is safe
          const aiResult = await generateReviewReply(
            {
              reviewerName: review.reviewerName,
              comment: review.comment,
              rating: review.starRating,
            },
            locationData.location.locationName,
            locationData.dna as unknown as BusinessDNA | null,
            locationId
          );

          if (!aiResult.success || !aiResult.reply) {
            return {
              reviewId: review.id,
              success: false,
              error: aiResult.error || "Failed to generate reply",
            };
          }

          // Save draft reply to database (isReplied stays false)
          await db
            .update(reviews)
            .set({
              reply: aiResult.reply,
              // isReplied stays false - user must approve and post to Google
            })
            .where(eq(reviews.id, review.id));

          return {
            reviewId: review.id,
            success: true,
            draftReply: aiResult.reply,
            usedFallback: aiResult.usedFallbackTemplate,
          };
        } catch (error) {
          logError(`[BatchReply] Failed to generate reply for review ${review.id}:`, error);
          return {
            reviewId: review.id,
            success: false,
            error: error instanceof Error ? error.message : "Unknown error",
          };
        }
      });

      results.push(result);

      // Small delay between generations to avoid rate limits
      await step.sleep("rate-limit-delay", "500ms");
    }

    // Summary
    const successCount = results.filter(r => r.success).length;
    const failureCount = results.filter(r => !r.success).length;

    return {
      status: "completed",
      message: `Generated ${successCount} draft replies, ${failureCount} failed`,
      totalRequested: reviewIds.length,
      successCount,
      failureCount,
      results,
    };
  }
);
