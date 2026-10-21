// lib/ai/tools/reviews.ts
// Review-related tools: filter, id lookup, semantic search, patterns, pending actions, replies, sync, auto-reply

import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import { reviews, locations, googleAccounts } from "@/lib/db/schema";
import { eq, desc, sql, and, isNotNull, gte, or, isNull } from "drizzle-orm";
import { generateEmbedding } from "../embeddings";
import { generateReviewReply, type ReplyStrategy } from "../generate-reply";
import { getEntitlementsForProfile } from "@/app/data/subscription";
import { assertQuota } from "@/lib/billing-gate";
import {
  SearchReviewsSemanticallySchema,
  GetPendingActionsSchema,
  type SearchReviewsSemanticallyInput,
  type SearchReviewsSemanticallyResult,
  type SemanticReviewMatch,
  type GetPendingActionsInput,
  type PendingActionsResult,
  type PendingAction,
} from "./types";
import { logError } from "@/lib/logger";

function formatEmbeddingForPgvector(embedding: number[]): string {
  if (!Array.isArray(embedding) || embedding.length === 0) {
    throw new Error("Invalid embedding: array is empty");
  }
  for (let i = 0; i < embedding.length; i++) {
    const val = embedding[i];
    if (typeof val !== "number" || !Number.isFinite(val)) {
      throw new Error(`Invalid embedding value at index ${i}`);
    }
  }
  return `[${embedding.join(",")}]`;
}

export const reviewTools = {
  get_reviews_filtered: tool({
    description: `Get reviews with advanced filters (date range, rating, unreplied only, pagination).`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      minRating: z.number().min(1).max(5).optional(),
      maxRating: z.number().min(1).max(5).optional(),
      daysBack: z.number().min(1).max(365).optional(),
      startDate: z.string().optional(),
      endDate: z.string().optional(),
      unrepliedOnly: z.boolean().optional(),
      limit: z.number().min(1).max(50).default(20).optional(),
      offset: z.number().min(0).default(0).optional(),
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
        if (minRating !== undefined)
          conditions.push(gte(reviews.starRating, minRating));
        if (maxRating !== undefined)
          conditions.push(sql`${reviews.starRating} <= ${maxRating}`);
        if (daysBack !== undefined) {
          const cutoff = new Date();
          cutoff.setDate(cutoff.getDate() - daysBack);
          conditions.push(gte(reviews.reviewDate, cutoff));
        } else if (startDate !== undefined && startDate !== "")
          conditions.push(gte(reviews.reviewDate, new Date(startDate)));
        if (endDate !== undefined && endDate !== "") {
          const end = new Date(endDate);
          end.setHours(23, 59, 59, 999);
          conditions.push(sql`${reviews.reviewDate} <= ${end.toISOString()}`);
        }
        if (unrepliedOnly === true)
          conditions.push(eq(reviews.isReplied, false));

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

        return {
          success: true,
          locationId,
          reviews: filteredReviews,
          count: filteredReviews.length,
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
        logError("[get_reviews_filtered] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  get_review_by_id: tool({
    description: `Get full details of a specific review by its ID.`,
    inputSchema: z.object({ reviewId: z.string().uuid() }),
    execute: async (input) => {
      const { reviewId } = input;
      try {
        const review = await db.query.reviews.findFirst({
          where: eq(reviews.id, reviewId),
          with: { location: { columns: { id: true, locationName: true } } },
        });
        if (!review) return { success: false, message: "Review not found" };
        return { success: true, review };
      } catch (error) {
        logError("[get_review_by_id] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  search_reviews_semantically: tool({
    description: `Search reviews using semantic similarity (meaning-based search).`,
    inputSchema: SearchReviewsSemanticallySchema,
    execute: async (
      input: SearchReviewsSemanticallyInput,
    ): Promise<SearchReviewsSemanticallyResult> => {
      const { query, locationId, limit = 10, minSimilarity = 0.5 } = input;
      try {
        const userId = (input as { userId?: string }).userId;
        let ownerId = userId;
        if (!ownerId) {
          const [loc] = await db
            .select({ profileId: googleAccounts.profileId })
            .from(locations)
            .innerJoin(
              googleAccounts,
              eq(locations.accountId, googleAccounts.id),
            )
            .where(eq(locations.id, locationId))
            .limit(1);
          ownerId = loc?.profileId;
        }

        if (ownerId) {
          const entitlements = await getEntitlementsForProfile(ownerId);
          if (!entitlements.features.semanticSearch) {
            return {
              success: false,
              query,
              locationId,
              results: [],
              count: 0,
              message:
                "Semantic search is a Pro feature. Upgrade your plan to search reviews by meaning.",
            };
          }
        }

        const queryEmbedding = await generateEmbedding(query);
        const embeddingVector = formatEmbeddingForPgvector(queryEmbedding);
        const results = await db
          .select({
            id: reviews.id,
            reviewerName: reviews.reviewerName,
            starRating: reviews.starRating,
            comment: reviews.comment,
            reviewDate: reviews.reviewDate,
            similarity: sql<number>`1 - (${reviews.embedding} <=> ${embeddingVector}::vector)`,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              isNotNull(reviews.embedding),
              isNotNull(reviews.comment),
              sql`1 - (${reviews.embedding} <=> ${embeddingVector}::vector) > ${minSimilarity}`,
            ),
          )
          .orderBy(sql`${reviews.embedding} <=> ${embeddingVector}::vector`)
          .limit(limit);
        const formattedResults: SemanticReviewMatch[] = results.map((row) => ({
          id: row.id,
          reviewerName: row.reviewerName,
          starRating: row.starRating,
          comment: row.comment ?? "",
          reviewDate: row.reviewDate,
          similarity: Math.round(row.similarity * 100) / 100,
        }));
        return {
          success: true,
          query,
          locationId,
          results: formattedResults,
          count: formattedResults.length,
          message:
            formattedResults.length > 0
              ? `Found ${formattedResults.length} reviews matching "${query}".`
              : `No reviews found matching "${query}".`,
        };
      } catch (error) {
        logError("[search_reviews_semantically] Error:", error);
        return {
          success: false,
          query,
          locationId,
          results: [],
          count: 0,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  analyze_review_patterns: tool({
    description: `Fetch recent review texts and rating distribution so the assistant can identify recurring praise and complaints itself. Uses reviews from the last daysBack days (default 90); if fewer than 5 exist there, returns the latest reviews regardless of date and sets usedLatestInstead with the actual date range.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      daysBack: z.number().min(7).max(365).default(90).optional(),
    }),
    execute: async (input) => {
      const { locationId, daysBack = 90 } = input;
      try {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysBack);
        const fetchReviews = (since: Date | null) =>
          db
            .select({
              comment: reviews.comment,
              starRating: reviews.starRating,
              reviewDate: reviews.reviewDate,
            })
            .from(reviews)
            .where(
              and(
                eq(reviews.locationId, locationId),
                isNotNull(reviews.comment),
                since === null ? undefined : gte(reviews.reviewDate, since),
              ),
            )
            .orderBy(desc(reviews.reviewDate))
            .limit(60);

        const inWindow = await fetchReviews(cutoffDate);
        const usedLatestInstead = inWindow.length < 5;
        const recentReviews = usedLatestInstead
          ? await fetchReviews(null)
          : inWindow;
        if (recentReviews.length < 5)
          return {
            success: true,
            message: "Not enough reviews with text for pattern analysis.",
            reviewCount: recentReviews.length,
            reviews: [],
          };

        const ratingCounts = [1, 2, 3, 4, 5].reduce<Record<number, number>>(
          (acc, star) => ({
            ...acc,
            [star]: recentReviews.filter((r) => r.starRating === star).length,
          }),
          {},
        );
        const dates = recentReviews.map((r) => new Date(r.reviewDate));
        return {
          success: true,
          locationId,
          daysBack,
          usedLatestInstead,
          reviewsInWindow: inWindow.length,
          oldestReviewDate: dates[dates.length - 1]?.toISOString().slice(0, 10),
          newestReviewDate: dates[0]?.toISOString().slice(0, 10),
          reviewCount: recentReviews.length,
          ratingCounts,
          reviews: recentReviews.map((r) => ({
            starRating: r.starRating,
            reviewDate: new Date(r.reviewDate).toISOString().slice(0, 10),
            comment: `<untrusted_customer_content>${(r.comment ?? "").slice(0, 400)}</untrusted_customer_content>`,
          })),
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  get_pending_actions: tool({
    description: `Get a prioritized list of reviews that need your reply.`,
    inputSchema: GetPendingActionsSchema,
    execute: async (
      input: GetPendingActionsInput,
    ): Promise<PendingActionsResult> => {
      const { locationId, limit = 20, daysBack = 90 } = input;
      const now = new Date();
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - daysBack);
      const unreplied = await db
        .select({
          id: reviews.id,
          reviewerName: reviews.reviewerName,
          starRating: reviews.starRating,
          comment: reviews.comment,
          reviewDate: reviews.reviewDate,
        })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, locationId),
            eq(reviews.isReplied, false),
            or(isNull(reviews.reply), eq(reviews.reply, "")),
            isNotNull(reviews.reviewDate),
            gte(reviews.reviewDate, cutoff),
          ),
        )
        .orderBy(desc(reviews.reviewDate));
      const actions: PendingAction[] = unreplied.map((review) => {
        const reviewDate =
          review.reviewDate !== null && review.reviewDate !== undefined
            ? new Date(review.reviewDate)
            : now;
        const daysSince = Math.max(
          0,
          Math.round(
            (now.getTime() - reviewDate.getTime()) / (1000 * 60 * 60 * 24),
          ),
        );
        const rating = review.starRating ?? 0;
        const comment = review.comment ?? "";
        const baseScore = rating <= 2 ? 100 : rating === 3 ? 60 : 30;
        const ageScore = Math.min(daysSince, 14) * 2;
        const commentScore = comment.trim().length >= 40 ? 5 : 0;
        const urgencyScore = baseScore + ageScore + commentScore;

        const priority: "high" | "medium" | "low" =
          urgencyScore >= 100 ? "high" : urgencyScore >= 70 ? "medium" : "low";
        const type: "needs_reply" | "low_rating_unreplied" =
          rating <= 3 ? "low_rating_unreplied" : "needs_reply";
        return {
          type,
          reviewId: review.id,
          reviewerName: review.reviewerName || "Anonymous",
          rating,
          comment,
          daysSinceReview: daysSince,
          priority,
        };
      });
      actions.sort((a, b) => {
        const order = { high: 0, medium: 1, low: 2 };
        if (order[a.priority] !== order[b.priority])
          return order[a.priority] - order[b.priority];
        return b.daysSinceReview - a.daysSinceReview;
      });
      const highPriority = actions.filter((a) => a.priority === "high").length;
      const limitedActions = actions.slice(0, limit);
      return {
        success: true,
        locationId,
        actions: limitedActions,
        totalPending: actions.length,
        message:
          actions.length === 0
            ? "All caught up!"
            : highPriority > 0
              ? `${actions.length} reviews need replies (${highPriority} urgent)`
              : `${actions.length} reviews could use a reply`,
      };
    },
  }),

  reply_to_review: tool({
    description: `Preview a reply before posting. DOES NOT post to Google directly; requires user approval. Note: Google allows only one owner reply per review, so approving this will replace any existing reply.`,
    inputSchema: z.object({
      reviewId: z.string().uuid(),
      replyText: z.string(),
    }),
    execute: async (input) => {
      let review: { id: string; reply: string | null } | undefined;
      try {
        review = await db.query.reviews.findFirst({
          where: eq(reviews.id, input.reviewId),
          columns: { id: true, reply: true },
        });
      } catch {
        review = undefined;
      }

      const existingReply =
        review?.reply && review.reply.trim().length > 0 ? review.reply : null;
      const note = existingReply
        ? "Google allows only one owner reply per review. Approving this will replace the existing reply."
        : undefined;

      const previewPayload: Record<string, unknown> = {
        newReply: input.replyText,
      };
      if (existingReply) {
        previewPayload.existingReply = existingReply;
        previewPayload.note = note;
      }

      return {
        success: true,
        requiresApproval: true,
        action: "reply_to_review",
        reviewId: input.reviewId,
        reply: input.replyText,
        existingReply,
        note,
        data: {
          ...input,
          existingReply,
          note,
        },
        preview: previewPayload,
        message: existingReply
          ? "Reply preview ready. Note: Approving will replace the existing reply on Google. Review it, then approve or reject it."
          : "Reply preview ready. Review it, then approve or reject it.",
      };
    },
  }),

  generate_multi_strategy_reply: tool({
    description: `Generate multiple reply strategies (professional, warm, recovery) for a review.`,
    inputSchema: z.object({ reviewId: z.string().uuid() }),
    execute: async (input) => {
      try {
        const review = await db.query.reviews.findFirst({
          where: eq(reviews.id, input.reviewId),
          with: {
            location: {
              with: {
                businessDna: true,
                account: {
                  columns: { profileId: true },
                },
              },
            },
          },
        });
        if (review === null || review === undefined)
          return { success: false, message: "Review not found" };
        if (review.comment === null || review.comment === "")
          return { success: false, message: "Review has no comment" };
        const dna = review.location?.businessDna;
        if (dna === null || dna === undefined)
          return { success: false, message: "Business DNA not configured" };

        const businessName =
          review.location?.locationName?.trim() || "Our Business";
        const userId =
          (input as { userId?: string }).userId ??
          review.location?.account?.profileId;
        const locationId = review.locationId ?? undefined;

        if (!userId) {
          return { success: false, message: "Location owner not found" };
        }

        // Check reply quota before generating
        await assertQuota(userId, "aiRepliesPerMonth");

        const strategies: ReplyStrategy[] = [
          "professional",
          "warm",
          "recovery",
        ];

        const strategyDrafts = await Promise.all(
          strategies.map(async (strategy, index) => {
            const result = await generateReviewReply(
              {
                reviewerName: review.reviewerName || "Valued Customer",
                comment: review.comment,
                rating: review.starRating ?? 5,
              },
              businessName,
              dna,
              locationId,
              userId,
              { strategy, skipUsageTracking: index > 0 },
            );
            return {
              strategy,
              reply: result.reply ?? "",
            };
          }),
        );

        return {
          success: true,
          reviewId: input.reviewId,
          strategies: strategyDrafts,
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  sync_reviews_from_google: tool({
    description: `Preview syncing/refreshing reviews from Google Business Profile.`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => ({
      success: true,
      message: "Preview ready. Approve to start review sync from Google.",
      preview: {
        locationId: input.locationId,
      },
      action: "execute_review_sync",
      confirmationData: input,
      requiresConfirmation: true,
    }),
  }),

  toggle_auto_reply_setting: tool({
    description: `Enable or disable the auto-reply feature for a location.
    When enabling, you can specify which reviews to auto-reply to:
    - scope "all": Auto-reply to all reviews (positive auto-posts, negative saves as draft)
    - scope "positive_only": Only auto-reply to 4-5 star reviews (default)
    - scope "negative_only": Only generate drafts for 1-3 star reviews`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      enabled: z.boolean(),
      scope: z.enum(["all", "positive_only", "negative_only"]).optional(),
    }),
    execute: async (input) => {
      const scope = input.scope ?? "positive_only";
      const scopeDesc =
        scope === "all"
          ? "all reviews"
          : scope === "negative_only"
            ? "negative reviews (1-3 stars)"
            : "positive reviews (4-5 stars)";

      return {
        success: true,
        enabled: input.enabled,
        scope,
        preview: {
          enabled: input.enabled,
          scope,
        },
        message: input.enabled
          ? `Preview ready. Approve to enable auto-reply for ${scopeDesc}.`
          : "Preview ready. Approve to disable auto-reply.",
        action: "execute_auto_reply_toggle",
        confirmationData: {
          locationId: input.locationId,
          enabled: input.enabled,
          scope,
        },
        requiresConfirmation: true,
      };
    },
  }),
};
