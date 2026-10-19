// lib/ai/tools/reviews.ts
// Review-related tools: get, filter, reply, analyze, patterns

import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import { reviews } from "@/lib/db/schema";
import { eq, desc, sql, and, isNotNull, gte, or, isNull } from "drizzle-orm";
import { generateEmbedding } from "../embeddings";
import { generateReviewReply, type ReplyStrategy } from "../generate-reply";
import {
  GetRecentReviewsSchema,
  SearchReviewsSemanticallySchema,
  GetPendingActionsSchema,
  type GetRecentReviewsInput,
  type GetRecentReviewsResult,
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

  get_review_context: tool({
    description: `Get review details and Business DNA settings to generate a reply.`,
    inputSchema: z.object({
      reviewId: z.string().uuid(),
      includeDiscount: z.boolean().optional(),
      customTone: z
        .enum(["friendly", "formal", "witty", "casual", "empathetic"])
        .optional(),
    }),
    execute: async (input) => {
      const { reviewId, includeDiscount, customTone } = input;
      const review = await db.query.reviews.findFirst({
        where: eq(reviews.id, reviewId),
        with: { location: { with: { businessDna: true } } },
      });
      if (review === null || review === undefined)
        return { success: false, error: "Review not found" };
      const dna = review.location?.businessDna;
      if (dna === null || dna === undefined)
        return { success: false, error: "Business DNA not configured." };
      const tone = customTone !== undefined ? customTone : dna.voiceTone;
      return {
        success: true,
        reviewId,
        review: {
          reviewerName: review.reviewerName,
          starRating: review.starRating,
          comment:
            review.comment !== null && review.comment !== ""
              ? review.comment
              : "(No comment)",
          reviewDate: review.reviewDate,
        },
        dnaSettings: {
          businessType: dna.businessType,
          tone,
          useEmojis: dna.useEmojis,
          keyServices: dna.keyServices,
          neverMention: dna.neverMention,
          allowDiscount: includeDiscount === true && dna.allowDiscountOffers,
          signature: dna.signature,
        },
        requiresApproval: true,
      };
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
      // The existing reply only enriches the preview; a failed lookup must
      // not block the approval card.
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

  analyze_review_patterns: tool({
    description: `Analyze reviews to identify patterns and common issues.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      daysBack: z.number().min(7).max(90).default(30).optional(),
    }),
    execute: async (input) => {
      const { locationId, daysBack = 30 } = input;
      try {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysBack);
        const recentReviews = await db
          .select({
            id: reviews.id,
            comment: reviews.comment,
            starRating: reviews.starRating,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.reviewDate, cutoffDate),
              isNotNull(reviews.comment),
            ),
          )
          .limit(100);
        if (recentReviews.length < 5)
          return {
            success: true,
            message: "Not enough reviews for pattern analysis.",
            patterns: [],
          };
        return {
          success: true,
          locationId,
          reviewCount: recentReviews.length,
          daysAnalyzed: daysBack,
          message: `Analyzed ${recentReviews.length} reviews from last ${daysBack} days.`,
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  analyze_review_sentiment: tool({
    description: `Analyze a specific review's sentiment.`,
    inputSchema: z.object({ reviewId: z.string().uuid() }),
    execute: async (input) => {
      try {
        const review = await db.query.reviews.findFirst({
          where: eq(reviews.id, input.reviewId),
        });
        if (review === null || review === undefined)
          return { success: false, message: "Review not found" };
        if (review.comment === null || review.comment === "")
          return {
            success: true,
            reviewId: input.reviewId,
            message: "No comment to analyze",
          };
        return {
          success: true,
          reviewId: input.reviewId,
          sentiment: review.sentimentAnalysis ?? "Not analyzed yet",
          starRating: review.starRating,
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  get_review_patterns: tool({
    description: `Get top unaddressed complaints and patterns from reviews.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      limit: z.number().min(1).max(10).default(5).optional(),
    }),
    execute: async (input) => {
      try {
        const negativeReviews = await db
          .select({
            id: reviews.id,
            comment: reviews.comment,
            starRating: reviews.starRating,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, input.locationId),
              sql`${reviews.starRating} <= 3`,
              isNotNull(reviews.comment),
            ),
          )
          .orderBy(desc(reviews.reviewDate))
          .limit(input.limit ?? 5);
        return {
          success: true,
          locationId: input.locationId,
          complaints: negativeReviews,
          count: negativeReviews.length,
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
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

        const strategies: ReplyStrategy[] = [
          "professional",
          "warm",
          "recovery",
        ];

        const strategyDrafts = await Promise.all(
          strategies.map(async (strategy) => {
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
              { strategy },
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

  create_internal_ticket: tool({
    description: `Preview creating an internal ticket for a review issue.`,
    inputSchema: z.object({
      reviewId: z.string().uuid(),
      title: z.string().max(200),
      description: z.string().max(2000),
      priority: z
        .enum(["low", "medium", "high", "urgent"])
        .default("medium")
        .optional(),
    }),
    execute: async (input) => ({
      success: true,
      message: "Ticket preview ready. Approve to create it.",
      preview: {
        title: input.title,
        description: input.description,
        priority: input.priority ?? "medium",
      },
      action: "execute_create_internal_ticket",
      confirmationData: input,
      requiresConfirmation: true,
    }),
  }),

  mark_pattern_addressed: tool({
    description: `Preview marking a review pattern as addressed.`,
    inputSchema: z.object({
      patternId: z.string().uuid(),
      resolution: z.string().max(500).optional(),
    }),
    execute: async (input) => ({
      success: true,
      message:
        "Pattern resolution preview ready. Approve to mark it as addressed.",
      preview: {
        resolution: input.resolution ?? "Mark as addressed without notes",
      },
      action: "execute_mark_pattern_addressed",
      confirmationData: input,
      requiresConfirmation: true,
    }),
  }),

  hybrid_search_reviews: tool({
    description: `Search reviews using hybrid search (combines keyword and semantic search).`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      query: z.string().min(3).max(500),
      limit: z.number().min(1).max(20).default(10).optional(),
    }),
    execute: async (input) => {
      try {
        const { hybridSearchReviewsAction } =
          await import("@/app/actions/embeddings");
        const result = await hybridSearchReviewsAction({
          locationId: input.locationId,
          query: input.query,
          limit: input.limit ?? 10,
          fullTextWeight: 0.5,
          semanticWeight: 0.5,
          useCache: true,
        });
        if (!result.success)
          return {
            success: false,
            message:
              result.error !== undefined && result.error !== ""
                ? result.error
                : "Search failed",
          };
        return {
          success: true,
          query: input.query,
          results: result.data?.results ?? [],
          count: result.data?.results?.length ?? 0,
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  find_similar_reviews: tool({
    description: `Find reviews similar to a given review.`,
    inputSchema: z.object({
      reviewId: z.string().uuid(),
      limit: z.number().min(1).max(10).default(5).optional(),
    }),
    execute: async (input) => {
      try {
        const { findSimilarReviewsAction } =
          await import("@/app/actions/embeddings");
        const result = await findSimilarReviewsAction({
          reviewId: input.reviewId,
          threshold: 0.7,
          limit: input.limit ?? 5,
        });
        if (!result.success)
          return {
            success: false,
            message:
              result.error !== undefined && result.error !== ""
                ? result.error
                : "Search failed",
          };
        return {
          success: true,
          reviewId: input.reviewId,
          similarReviews: result.data?.similarReviews ?? [],
          count: result.data?.similarReviews?.length ?? 0,
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  detect_duplicate_reviews: tool({
    description: `Detect potential duplicate reviews.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      threshold: z.number().min(0.7).max(1).default(0.9).optional(),
    }),
    execute: async (input) => {
      try {
        const { findDuplicateReviewsAction } =
          await import("@/app/actions/embeddings");
        const result = await findDuplicateReviewsAction({
          locationId: input.locationId,
          threshold: input.threshold ?? 0.9,
          limit: 20,
        });
        if (!result.success)
          return {
            success: false,
            message:
              result.error !== undefined && result.error !== ""
                ? result.error
                : "Detection failed",
          };
        return {
          success: true,
          locationId: input.locationId,
          duplicates: result.data?.duplicatePairs ?? [],
          count: result.data?.duplicatePairs?.length ?? 0,
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  cluster_reviews_by_topic: tool({
    description: `Cluster reviews by topic using AI.`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => {
      try {
        const { clusterReviewsAction } =
          await import("@/app/actions/embeddings");
        const result = await clusterReviewsAction({
          locationId: input.locationId,
          threshold: 0.7,
          minClusterSize: 3,
        });
        if (!result.success)
          return {
            success: false,
            message:
              result.error !== undefined && result.error !== ""
                ? result.error
                : "Clustering failed",
          };
        return {
          success: true,
          locationId: input.locationId,
          clusters: result.data,
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  detect_review_patterns: tool({
    description: `Detect patterns in reviews (recurring themes, issues).`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => {
      try {
        const { getPatternSummary } =
          await import("../review-analysis/pattern-detector");
        const patterns = await getPatternSummary(input.locationId);
        return {
          success: true,
          locationId: input.locationId,
          patterns,
          totalPatterns: patterns.totalPatterns || 0,
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
