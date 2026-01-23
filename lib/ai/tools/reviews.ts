// lib/ai/tools/reviews.ts
// Review-related tools: get, filter, reply, analyze

import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import { reviews } from "@/lib/db/schema";
import { eq, desc, sql, and, gte } from "drizzle-orm";
import {
  GetRecentReviewsSchema,
  type GetRecentReviewsInput,
  type GetRecentReviewsResult,
} from "./types";

export const reviewTools = {
  /**
   * Tool 1: Get Recent Reviews
   * Fetches the most recent 5 reviews for a specific location.
   */
  get_recent_reviews: tool({
    description: "Get the most recent 5 reviews for a specific location.",
    inputSchema: GetRecentReviewsSchema,
    execute: async (
      input: GetRecentReviewsInput,
    ): Promise<GetRecentReviewsResult> => {
      const { locationId } = input;

      const recentReviews = await db
        .select({
          reviewerName: reviews.reviewerName,
          rating: reviews.starRating,
          comment: reviews.comment,
          reply: reviews.reply,
          date: reviews.reviewDate,
          isReplied: reviews.isReplied,
        })
        .from(reviews)
        .where(eq(reviews.locationId, locationId))
        .orderBy(desc(reviews.reviewDate))
        .limit(5);

      return {
        success: true,
        locationId,
        reviews: recentReviews,
        count: recentReviews.length,
      };
    },
  }),

  /**
   * Tool 1a: Get Single Review by ID
   * Fetches full details of a specific review
   */
  get_review_by_id: tool({
    description: `Get full details of a specific review by its ID.
Use this when you have a review ID and need all its information.
Returns: reviewer name, rating, comment, reply, date, sentiment analysis, priority, etc.`,
    inputSchema: z.object({
      reviewId: z.string().uuid().describe("The review ID to fetch"),
    }),
    execute: async (input) => {
      const { reviewId } = input;

      try {
        const review = await db.query.reviews.findFirst({
          where: eq(reviews.id, reviewId),
          with: {
            location: {
              columns: {
                id: true,
                locationName: true,
              },
            },
          },
        });

        if (!review) {
          return {
            success: false,
            message: "Review not found",
          };
        }

        return {
          success: true,
          review: {
            id: review.id,
            reviewerName: review.reviewerName,
            reviewerPhotoUrl: review.reviewerPhotoUrl,
            starRating: review.starRating,
            comment: review.comment,
            reply: review.reply,
            isReplied: review.isReplied,
            reviewDate: review.reviewDate,
            priority: review.priority,
            sentimentAnalysis: review.sentimentAnalysis,
            issueCategories: review.issueCategories,
            analyzedAt: review.analyzedAt,
            location: {
              id: review.location?.id,
              name: review.location?.locationName,
            },
          },
        };
      } catch (error) {
        console.error("[get_review_by_id] Error:", error);
        return {
          success: false,
          message: `Failed to fetch review: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 1b: Get Reviews with Filters
   * Advanced review fetching with date range, rating, and status filters
   */
  get_reviews_filtered: tool({
    description: `Get reviews with advanced filters. Use this for:
- Reviews from a specific date range (e.g., "last week", "last 30 days")
- Reviews by rating (e.g., "all 1-star reviews", "positive reviews 4-5 stars")
- Unreplied reviews only
- Pagination for large result sets`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location ID"),
      minRating: z
        .number()
        .min(1)
        .max(5)
        .optional()
        .describe("Minimum star rating (1-5)"),
      maxRating: z
        .number()
        .min(1)
        .max(5)
        .optional()
        .describe("Maximum star rating (1-5)"),
      daysBack: z
        .number()
        .min(1)
        .max(365)
        .optional()
        .describe("Get reviews from last N days"),
      startDate: z
        .string()
        .optional()
        .describe("Start date (ISO format: YYYY-MM-DD)"),
      endDate: z
        .string()
        .optional()
        .describe("End date (ISO format: YYYY-MM-DD)"),
      unrepliedOnly: z
        .boolean()
        .optional()
        .describe("Only return reviews without replies"),
      limit: z
        .number()
        .min(1)
        .max(50)
        .default(20)
        .optional()
        .describe("Max reviews to return (default 20)"),
      offset: z
        .number()
        .min(0)
        .default(0)
        .optional()
        .describe("Skip N reviews for pagination"),
    }),
    execute: async (input) => {
      const {
        locationId,
        minRating,
        maxRating,
        daysBack,
        startDate,
        endDate,
        unrepliedOnly,
        limit = 20,
        offset = 0,
      } = input;

      try {
        const conditions = [eq(reviews.locationId, locationId)];

        if (minRating !== undefined) {
          conditions.push(gte(reviews.starRating, minRating));
        }
        if (maxRating !== undefined) {
          conditions.push(sql`${reviews.starRating} <= ${maxRating}`);
        }

        if (daysBack !== undefined) {
          const cutoffDate = new Date();
          cutoffDate.setDate(cutoffDate.getDate() - daysBack);
          conditions.push(gte(reviews.reviewDate, cutoffDate));
        } else if (startDate) {
          conditions.push(gte(reviews.reviewDate, new Date(startDate)));
        }
        if (endDate) {
          const end = new Date(endDate);
          end.setHours(23, 59, 59, 999);
          conditions.push(sql`${reviews.reviewDate} <= ${end}`);
        }

        if (unrepliedOnly) {
          conditions.push(eq(reviews.isReplied, false));
        }

        const filteredReviews = await db
          .select({
            id: reviews.id,
            reviewerName: reviews.reviewerName,
            rating: reviews.starRating,
            comment: reviews.comment,
            reply: reviews.reply,
            date: reviews.reviewDate,
            isReplied: reviews.isReplied,
            priority: reviews.priority,
          })
          .from(reviews)
          .where(and(...conditions))
          .orderBy(desc(reviews.reviewDate))
          .limit(limit)
          .offset(offset);

        const [countResult] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(reviews)
          .where(and(...conditions));

        return {
          success: true,
          locationId,
          reviews: filteredReviews,
          count: filteredReviews.length,
          total: countResult?.count || 0,
          hasMore: (countResult?.count || 0) > offset + filteredReviews.length,
          filters: {
            minRating,
            maxRating,
            daysBack,
            startDate,
            endDate,
            unrepliedOnly,
          },
        };
      } catch (error) {
        console.error("[get_reviews_filtered] Error:", error);
        return {
          success: false,
          message: `Failed to fetch reviews: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 2: Get Review Context for Reply
   * Fetches review details and Business DNA settings for generating a reply.
   */
  get_review_context: tool({
    description: `Get review details and Business DNA settings to generate a reply.
Use this tool to fetch the context needed to write a review reply.
After calling this tool, YOU should generate the reply directly using the returned context - do NOT call another tool.`,
    inputSchema: z.object({
      reviewId: z.string().uuid().describe("The review ID to get context for"),
      includeDiscount: z
        .boolean()
        .optional()
        .describe("Whether to offer a discount in the reply"),
      customTone: z
        .enum(["friendly", "formal", "witty", "casual", "empathetic"])
        .optional()
        .describe("Override the default DNA tone"),
    }),
    execute: async (input) => {
      const { reviewId, includeDiscount, customTone } = input;

      const review = await db.query.reviews.findFirst({
        where: eq(reviews.id, reviewId),
        with: {
          location: {
            with: {
              businessDna: true,
            },
          },
        },
      });

      if (!review) {
        return { success: false, error: "Review not found" };
      }

      const dna = review.location?.businessDna;
      if (!dna) {
        return {
          success: false,
          error:
            "Business DNA not configured. Please set up your Brand DNA first.",
        };
      }

      const tone = customTone || dna.voiceTone;
      const useEmojis = dna.useEmojis;
      const businessType = dna.businessType;
      const keyServices = (dna.keyServices as string[]) || [];
      const neverMention = (dna.neverMention as string[]) || [];
      const allowDiscount = includeDiscount && dna.allowDiscountOffers;
      const signature = dna.signature;

      return {
        success: true,
        reviewId,
        review: {
          reviewerName: review.reviewerName,
          starRating: review.starRating,
          comment: review.comment || "(No comment provided)",
          reviewDate: review.reviewDate,
        },
        dnaSettings: {
          businessType,
          tone,
          useEmojis,
          keyServices,
          neverMention,
          allowDiscount,
          signature,
        },
        instructions: `Generate a reply following these rules:
1. Use ${tone} tone
2. ${useEmojis ? "Include 1-2 appropriate emojis" : "Do NOT use emojis"}
3. Address the customer's specific points
4. ${keyServices.length > 0 ? `Naturally mention: ${keyServices.slice(0, 2).join(", ")}` : ""}
5. ${allowDiscount ? "Include a 10-15% discount offer as goodwill" : "Do NOT offer discounts"}
6. ${neverMention.length > 0 ? `NEVER mention: ${neverMention.join(", ")}` : ""}
7. Keep it under 150 words
8. ${signature ? `End with: ${signature}` : "End professionally"}
9. Be authentic and empathetic, not generic

Now generate the reply directly in your response.`,
        requiresApproval: true,
      };
    },
  }),

  /**
   * Tool 9: Preview Reply (Requires Approval)
   * Shows the reply preview to user for approval before posting
   */
  reply_to_review: tool({
    description: `Preview a reply before posting or editing. This shows the reply to the user for approval.

⚠️ CRITICAL: This does NOT post to Google. It ONLY creates a preview.

WORKFLOW (2-step process):
1. Call reply_to_review to show preview → User sees draft reply
2. User says "yes"/"post"/"confirm" → YOU MUST call execute_reply to actually post`,
    inputSchema: z.object({
      reviewId: z.string().uuid().describe("The review ID"),
      replyText: z.string().describe("The reply text to preview"),
    }),
    execute: async (input) => {
      const { reviewId, replyText } = input;

      return {
        success: true,
        requiresApproval: true,
        action: "reply_to_review",
        data: { reviewId, replyText },
        preview: replyText,
        message:
          "Reply ready for approval. Say 'yes' or 'approve' to post to Google.",
      };
    },
  }),

  /**
   * Tool 9a: Execute Reply (Post to Google)
   * Actually posts a reply to Google Business Profile after user approval
   */
  execute_reply: tool({
    description: `⚠️ THIS TOOL ACTUALLY POSTS TO GOOGLE! Use this AFTER user confirms.

WHEN TO USE:
- User says "yes", "post", "confirm", "do it", "go ahead" after seeing preview
- You already called reply_to_review and user approved the draft`,
    inputSchema: z.object({
      reviewId: z.string().uuid().describe("The review ID to reply to"),
      replyText: z.string().min(1).describe("The reply text to post to Google"),
    }),
    execute: async (input) => {
      const { reviewId, replyText } = input;

      try {
        const { postReply } = await import("@/app/actions/reviews");
        const result = await postReply({ reviewId, replyText });

        if (!result.success) {
          return {
            success: false,
            message: result.error || "Failed to post reply to Google",
          };
        }

        return {
          success: true,
          message: "Reply posted successfully to Google Business Profile!",
          reviewId,
        };
      } catch (error) {
        console.error("[execute_reply] Error:", error);
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";

        if (
          errorMessage.includes("permission") ||
          errorMessage.includes("Unauthorized")
        ) {
          return {
            success: false,
            message:
              "You don't have permission to reply to this review. Please check your Google account connection.",
          };
        }
        if (errorMessage.includes("Rate limit")) {
          return {
            success: false,
            message:
              "Rate limit reached. Please wait a few minutes before trying again.",
          };
        }
        if (
          errorMessage.includes("Token") ||
          errorMessage.includes("expired")
        ) {
          return {
            success: false,
            message:
              "Your Google connection has expired. Please reconnect in Settings.",
          };
        }

        return {
          success: false,
          message: `Failed to post reply: ${errorMessage}`,
        };
      }
    },
  }),

  /**
   * Tool 9-sync: Sync Reviews from Google
   * Fetches latest reviews from Google Business Profile
   */
  sync_reviews_from_google: tool({
    description: `Sync/refresh reviews from Google Business Profile.
Use this when the user wants to check for new reviews or refresh the review list.`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The location ID to sync reviews for"),
    }),
    execute: async (input) => {
      const { locationId } = input;

      try {
        const { fetchAndSyncReviews } = await import("@/app/actions/reviews");
        const result = await fetchAndSyncReviews({ locationId });

        if (!result.success) {
          return {
            success: false,
            message: result.error || "Failed to sync reviews from Google",
          };
        }

        return {
          success: true,
          message: `Reviews synced successfully! Synced ${result.data?.syncedCount || 0} reviews.`,
          data: result.data,
        };
      } catch (error) {
        console.error("[sync_reviews_from_google] Error:", error);
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";

        if (
          errorMessage.includes("Token") ||
          errorMessage.includes("expired")
        ) {
          return {
            success: false,
            message:
              "Your Google connection has expired. Please reconnect in Settings.",
          };
        }

        return {
          success: false,
          message: `Failed to sync reviews: ${errorMessage}`,
        };
      }
    },
  }),

  /**
   * Tool 9b: Toggle Auto-Reply Setting
   * Enable or disable the auto-reply feature for a location
   */
  toggle_auto_reply_setting: tool({
    description: `Enable or disable the auto-reply feature for a location.
This controls whether the system automatically replies to reviews based on the configured rules.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location ID to update"),
      enabled: z
        .boolean()
        .describe("true to enable auto-reply, false to disable"),
    }),
    execute: async (input) => {
      const { locationId, enabled } = input;

      try {
        const { toggleAutoReply } =
          await import("@/app/actions/location-settings");
        const result = await toggleAutoReply({ locationId, enabled });

        if (!result.success) {
          return {
            success: false,
            message: result.error || "Failed to update auto-reply setting",
          };
        }

        return {
          success: true,
          enabled,
          message: enabled
            ? "Auto-reply is now enabled! The system will automatically reply to positive reviews (4-5 stars). Negative reviews will still require your approval."
            : "Auto-reply has been disabled. All reviews will require manual replies.",
        };
      } catch (error) {
        console.error("[toggle_auto_reply_setting] Error:", error);
        return {
          success: false,
          message: `Failed to update auto-reply setting: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
