// app/actions/reviews-migrated-example.ts
"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createEnhancedAction } from "@/lib/safe-action-enhanced";
import { eq, and } from "drizzle-orm";
import { reviews, locations } from "@/lib/db/schema";
import {
  createMyBusinessClient,
  isRateLimitError,
  type GoogleReview
} from "@/lib/google/api-client";
import { getOAuth2Client } from "@/lib/google/auth";

/**
 * Example: Migrating the Review Reply Action to Safe Action Factory
 *
 * This shows how to handle:
 * - Google API integration
 * - Rate limiting
 * - Complex validation
 * - Multi-step operations
 */

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Schema Definitions (Reuse existing schemas)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const replyToReviewSchema = z.object({
  reviewId: z.string().uuid("Invalid review ID"),
  replyText: z
    .string()
    .min(1, "Reply cannot be empty")
    .max(4096, "Reply is too long (max 4096 characters)")
    .refine(
      (text) => !text.includes("PLACEHOLDER"),
      "Please replace placeholder text before sending"
    ),
  // Optional: Allow AI suggestions
  useAISuggestion: z.boolean().optional(),
});

const batchReplySchema = z.object({
  replies: z.array(z.object({
    reviewId: z.string().uuid(),
    replyText: z.string().min(1).max(4096),
  })).min(1).max(10, "Maximum 10 replies at once"),
  // Strategy for handling failures
  strategy: z.enum(["fail_fast", "continue_on_error"]).default("continue_on_error"),
});

const autoReplySettingsSchema = z.object({
  locationId: z.string().uuid(),
  settings: z.object({
    enabled: z.boolean(),
    rules: z.object({
      fiveStar: z.object({
        action: z.enum(["auto", "manual"]),
        tone: z.enum(["friendly", "grateful"]),
        delay: z.enum(["immediate", "1h"]),
        template: z.string().optional(),
      }),
      fourStar: z.object({
        action: z.enum(["auto", "manual"]),
        tone: z.enum(["professional"]),
        delay: z.enum(["1h", "6h"]),
        template: z.string().optional(),
      }),
      threeStar: z.object({
        action: z.literal("manual"),
        notify: z.boolean(),
      }),
      negative: z.object({
        action: z.literal("manual"),
        notifyEmail: z.boolean(),
        escalate: z.boolean().optional(),
      }),
    }),
  }),
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Single Review Reply (With Google API Integration)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const replyToReview = createEnhancedAction(
  replyToReviewSchema,
  async (input, ctx) => {
    // 1. Get review details with ownership check
    const review = await ctx.db
      .select({
        id: reviews.id,
        googleReviewId: reviews.googleReviewId,
        locationId: reviews.locationId,
        reviewer: reviews.reviewer,
        starRating: reviews.starRating,
        comment: reviews.comment,
        reply: reviews.reply,
        location: {
          id: locations.id,
          accountId: locations.accountId,
          googleLocationId: locations.googleLocationId,
          locationName: locations.locationName,
        },
      })
      .from(reviews)
      .innerJoin(locations, eq(reviews.locationId, locations.id))
      .where(eq(reviews.id, input.reviewId))
      .limit(1);

    if (review.length === 0) {
      throw new Error("Review not found");
    }

    // 2. Verify ownership through location → account → user
    if (!await ctx.helpers.verifyLocationOwnership(review[0].locationId)) {
      throw new Error("You don't have permission to reply to this review");
    }

    // 3. Check if already replied
    if (review[0].reply) {
      throw new Error("This review already has a reply. Edit the existing reply instead.");
    }

    // 4. Get Google Account for API access
    const googleAccount = await ctx.db
      .select({
        id: googleAccounts.id,
        accessToken: googleAccounts.accessToken,
        refreshToken: googleAccounts.refreshToken,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.id, review[0].location.accountId))
      .limit(1);

    if (googleAccount.length === 0) {
      throw new Error("Google account not found");
    }

    // 5. Initialize Google API client
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({
      access_token: googleAccount[0].accessToken,
      refresh_token: googleAccount[0].refreshToken,
    });

    const mybusiness = createMyBusinessClient(oauth2Client);

    // 6. Send reply to Google with rate limit handling
    try {
      const response = await mybusiness.accounts.locations.reviews.reply({
        name: `${review[0].location.googleLocationId}/reviews/${review[0].googleReviewId}`,
        requestBody: {
          comment: input.replyText,
        },
      });

      // 7. Update local database
      await ctx.db
        .update(reviews)
        .set({
          reply: input.replyText,
          repliedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(reviews.id, input.reviewId));

      // 8. Log success event
      console.log(
        `[Review Reply] User ${ctx.user.id} replied to review ${input.reviewId} ` +
        `for location ${review[0].location.locationName}`
      );

      // 9. Revalidate pages
      revalidatePath("/dashboard/reviews");
      revalidatePath(`/dashboard/locations/${review[0].locationId}`);

      return {
        reviewId: input.reviewId,
        reply: input.replyText,
        repliedAt: new Date(),
        reviewer: review[0].reviewer,
        locationName: review[0].location.locationName,
      };
    } catch (error) {
      // Handle Google API errors
      if (isRateLimitError(error)) {
        throw new Error(
          "Google API rate limit reached. Please try again in a few minutes."
        );
      }

      if (error?.response?.status === 403) {
        throw new Error(
          "Permission denied. Please reconnect your Google Business Profile account."
        );
      }

      throw error;
    }
  }
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Batch Reply (Multiple reviews at once)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const batchReplyToReviews = createEnhancedAction(
  batchReplySchema,
  async (input, ctx) => {
    const results = {
      successful: [] as { reviewId: string; reply: string }[],
      failed: [] as { reviewId: string; error: string }[],
      total: input.replies.length,
    };

    for (const replyData of input.replies) {
      try {
        // Use the single reply action for each review
        const result = await replyToReview({
          reviewId: replyData.reviewId,
          replyText: replyData.replyText,
          useAISuggestion: false,
        });

        if (result.success && result.data) {
          results.successful.push({
            reviewId: replyData.reviewId,
            reply: replyData.replyText,
          });
        } else {
          results.failed.push({
            reviewId: replyData.reviewId,
            error: result.error || "Unknown error",
          });
        }
      } catch (error) {
        const errorMessage = error instanceof Error
          ? error.message
          : "Failed to send reply";

        results.failed.push({
          reviewId: replyData.reviewId,
          error: errorMessage,
        });

        // Fail fast if requested
        if (input.strategy === "fail_fast") {
          throw new Error(
            `Batch reply failed at review ${replyData.reviewId}: ${errorMessage}`
          );
        }
      }

      // Add delay between API calls to avoid rate limiting
      if (results.successful.length < input.replies.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000)); // 1 second delay
      }
    }

    return {
      summary: `Successfully replied to ${results.successful.length} out of ${results.total} reviews`,
      results,
      completedAt: new Date(),
    };
  }
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Auto-Reply Settings Management
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const updateAutoReplySettings = createEnhancedAction(
  autoReplySettingsSchema,
  async (input, ctx) => {
    // Verify ownership
    if (!await ctx.helpers.verifyLocationOwnership(input.locationId)) {
      throw new Error("You don't have permission to update settings for this location");
    }

    // Update settings
    const result = await ctx.db
      .update(locations)
      .set({
        settings: {
          autoReply: input.settings,
        },
        updatedAt: new Date(),
      })
      .where(eq(locations.id, input.locationId))
      .returning();

    if (result.length === 0) {
      throw new Error("Failed to update settings");
    }

    // If auto-reply is enabled, trigger a check for pending reviews
    if (input.settings.enabled) {
      await ctx.helpers.triggerEvent("app/check.pending_reviews", {
        locationId: input.locationId,
        userId: ctx.user.id,
      });
    }

    // Revalidate settings page
    revalidatePath(`/dashboard/locations/${input.locationId}/settings`);

    return {
      locationId: input.locationId,
      settings: input.settings,
      updatedAt: new Date(),
    };
  }
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Export Types for Client Components
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type ReplyResult = Awaited<ReturnType<typeof replyToReview>>;
export type BatchReplyResult = Awaited<ReturnType<typeof batchReplyToReviews>>;
export type AutoReplySettingsResult = Awaited<ReturnType<typeof updateAutoReplySettings>>;

// Import required
import { googleAccounts } from "@/lib/db/schema";