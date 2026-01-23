// lib/ai/tools.ts
import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import {
  reviews,
  locations,
  knowledgeBase,
  businessDna,
  media,
  posts,
  googleCategories,
} from "@/lib/db/schema";
import {
  eq,
  desc,
  sql,
  and,
  isNotNull,
  gte,
  lt,
  max,
  ilike,
} from "drizzle-orm";
import { generateEmbedding } from "../adapter";
import {
  getAllMemories,
  getRelevantMemories,
  setPreference,
  getPreference,
} from "../memory";
// Phase 2: Smart Review Analysis
import { analyzeReview, analyzeAndSaveReview } from "../review-analysis";
import {
  getTopUnaddressedComplaints,
  getPatternSummary,
  markPatternAddressed,
} from "../review-analysis/pattern-detector";
import {
  generateMultipleResponses,
  selectBestStrategy,
  type ResponseStrategy,
} from "../review-analysis/response-strategies";
import { internalTickets, type NewInternalTicket } from "@/lib/db/schema";
import { updateLocation } from "@/app/actions/locations";
import { createPostAction } from "@/app/actions/posts";
import { revalidatePath } from "next/cache";

// Advanced AI Analytics Actions (using SQL functions)
import {
  hybridSearchReviewsAction,
  findSimilarReviewsAction,
  findDuplicateReviewsAction,
  clusterReviewsAction,
} from "@/app/actions/embeddings";
import {
  getSentimentSummaryAction,
  detectRatingAnomaliesAction,
  getLocationInsightsAction,
  getTopIssuesAction,
} from "@/app/actions/analytics";

// ==================== ZOD SCHEMAS ====================

const GetRecentReviewsSchema = z.object({
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to fetch reviews for"),
});

const GetBusinessStatsSchema = z.object({
  locationId: z.string().uuid().describe("The UUID of the location to analyze"),
});

/**
 * Schema for getting location health overview
 */
const GetLocationHealthSchema = z.object({
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to get health metrics for"),
});

/**
 * Schema for auditing profile completeness and SEO readiness
 */
const AuditProfileSchema = z.object({
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to audit for SEO and completeness"),
});

/**
 * Schema for business hours period (matches Google Business Profile API structure)
 */
const BusinessHoursPeriodSchema = z.object({
  openDay: z
    .enum([
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
      "SUNDAY",
    ])
    .describe("The day of the week when the business opens"),
  openTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Must be in HH:MM format (24-hour)")
    .describe("Opening time in 24-hour format (e.g., '09:00')"),
  closeDay: z
    .enum([
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
      "SUNDAY",
    ])
    .describe("The day of the week when the business closes"),
  closeTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Must be in HH:MM format (24-hour)")
    .describe("Closing time in 24-hour format (e.g., '17:00')"),
});

/**
 * Schema for regular business hours
 */
const RegularHoursSchema = z.object({
  periods: z
    .array(BusinessHoursPeriodSchema)
    .min(1)
    .max(14)
    .describe(
      "Array of time periods when the business is open. Each period defines opening and closing day/time.",
    ),
});

/**
 * Schema for updating location information
 * All fields are optional - only provided fields will be updated
 */
const UpdateLocationInfoSchema = z
  .object({
    locationId: z
      .string()
      .uuid()
      .describe("The UUID of the location to update"),
    description: z
      .string()
      .max(750, "Description must be 750 characters or less")
      .optional()
      .describe(
        "Business description text. Should be compelling and include relevant keywords for SEO.",
      ),
    phone: z.string().optional().describe("Business phone number"),
    websiteUrl: z
      .string()
      .url("Must be a valid URL")
      .optional()
      .describe("The business website URL (must be a valid URL)"),
    primaryCategory: z
      .string()
      .optional()
      .describe(
        "Primary business category display name (e.g., 'Restaurant', 'Cafe')",
      ),
    additionalCategories: z
      .array(z.string())
      .optional()
      .describe("Array of additional category display names"),
    regularHours: RegularHoursSchema.optional().describe(
      "Regular business hours. Provide an array of periods with open/close days and times.",
    ),
  })
  .refine(
    (data) => {
      // At least one field besides locationId must be provided
      return (
        data.description !== undefined ||
        data.phone !== undefined ||
        data.websiteUrl !== undefined ||
        data.primaryCategory !== undefined ||
        data.additionalCategories !== undefined ||
        data.regularHours !== undefined
      );
    },
    {
      message:
        "At least one field (description, phone, websiteUrl, primaryCategory, additionalCategories, or regularHours) must be provided for update",
    },
  );

/**
 * Schema for updating a single profile field (safer, more granular approach)
 */
const UpdateProfileFieldSchema = z.object({
  locationId: z.string().uuid().describe("The UUID of the location to update"),
  field: z
    .enum([
      "description",
      "phone",
      "websiteUrl",
      "primaryCategory",
      "additionalCategories",
      "socialProfiles",
    ])
    .describe(
      "The field to update. Choose from: description, phone, websiteUrl, primaryCategory, additionalCategories, socialProfiles",
    ),
  value: z
    .union([
      z.string(),
      z.array(z.string()),
      z.object({
        facebook: z.string().url().optional(),
        instagram: z.string().url().optional(),
        linkedin: z.string().url().optional(),
        twitter: z.string().url().optional(),
        youtube: z.string().url().optional(),
        tiktok: z.string().url().optional(),
        pinterest: z.string().url().optional(),
      }),
    ])
    .describe(
      "The new value for the field. Can be a string (for description, phone, website, primaryCategory), an array of strings (for additionalCategories), or an object (for socialProfiles)",
    ),
});

/**
 * Schema for semantic search on reviews
 */
const SearchReviewsSemanticallySchema = z.object({
  query: z
    .string()
    .min(3, "Query must be at least 3 characters")
    .max(500, "Query must be 500 characters or less")
    .describe(
      "The search query to find semantically similar reviews. For example: 'complaints about waiting time', 'positive feedback about food quality', 'issues with pricing'.",
    ),
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to search reviews for"),
  limit: z
    .number()
    .int()
    .min(1)
    .max(20)
    .default(10)
    .optional()
    .describe("Maximum number of results to return (1-20, default: 10)"),
  minSimilarity: z
    .number()
    .min(0)
    .max(1)
    .default(0.5)
    .optional()
    .describe(
      "Minimum similarity threshold (0-1, default: 0.5). Higher values return more relevant but fewer results.",
    ),
});

/**
 * Schema for getting activity summary
 */
const GetActivitySummarySchema = z.object({
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to get activity summary for"),
});

/**
 * Schema for getting urgent alerts
 */
const GetUrgentAlertsSchema = z.object({
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to check for urgent alerts"),
});

/**
 * Schema for getting pending actions
 */
const GetPendingActionsSchema = z.object({
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to check for pending actions"),
});

// ==================== INFERRED TYPES ====================

type GetRecentReviewsInput = z.infer<typeof GetRecentReviewsSchema>;
type GetBusinessStatsInput = z.infer<typeof GetBusinessStatsSchema>;
type GetLocationHealthInput = z.infer<typeof GetLocationHealthSchema>;
type UpdateLocationInfoInput = z.infer<typeof UpdateLocationInfoSchema>;
type SearchReviewsSemanticallyInput = z.infer<
  typeof SearchReviewsSemanticallySchema
>;
type GetActivitySummaryInput = z.infer<typeof GetActivitySummarySchema>;
type GetUrgentAlertsInput = z.infer<typeof GetUrgentAlertsSchema>;
type GetPendingActionsInput = z.infer<typeof GetPendingActionsSchema>;
type RegularHours = z.infer<typeof RegularHoursSchema>;

// ==================== TOOL RESULT TYPES ====================

export interface ReviewData {
  reviewerName: string | null;
  rating: number | null;
  comment: string | null;
  reply: string | null;
  date: Date | null;
  isReplied: boolean | null;
}

export interface GetRecentReviewsResult {
  success: boolean;
  locationId: string;
  reviews: ReviewData[];
  count: number;
}

export interface GetBusinessStatsResult {
  success: boolean;
  totalReviews: number;
  averageRating: number;
}

export interface GetLocationHealthResult {
  success: boolean;
  locationId: string;
  health: {
    totalReviews: number;
    averageRating: number;
    unrepliedCount: number;
    recentReviews: number; // Last 7 days
    negativeUnreplied: number; // 1-2 stars without reply
    positiveReviews: number; // 4-5 stars this month
    ratingTrend: "improving" | "declining" | "stable";
  };
  urgentIssues: Array<{
    type: string;
    message: string;
    severity: "high" | "medium" | "low";
  }>;
  message: string;
}

export interface UpdateLocationInfoResult {
  success: boolean;
  locationId: string;
  updatedFields: string[];
  message: string;
  preview?: Record<string, unknown>;
  requiresConfirmation?: boolean;
}

export interface SemanticReviewMatch {
  id: string;
  reviewerName: string;
  starRating: number;
  comment: string;
  reviewDate: Date;
  similarity: number;
}

export interface SearchReviewsSemanticallyResult {
  success: boolean;
  query: string;
  locationId: string;
  results: SemanticReviewMatch[];
  count: number;
  message: string;
}

export interface ActivitySummaryResult {
  success: boolean;
  locationId: string;
  summary: {
    totalReviews: number;
    averageRating: number;
    newReviewsToday: number;
    newReviewsThisWeek: number;
    pendingReplies: number;
    recentPositive: number; // 4-5 stars this week
    recentNegative: number; // 1-2 stars this week
  };
  insights: string[];
  greeting: string;
}

export interface UrgentAlert {
  type: "negative_review" | "trending_issue" | "no_reply_24h";
  severity: "high" | "medium";
  message: string;
  reviewId?: string;
  reviewerName?: string;
  rating?: number;
  hoursAgo?: number;
}

export interface UrgentAlertsResult {
  success: boolean;
  locationId: string;
  alerts: UrgentAlert[];
  hasUrgentItems: boolean;
  message: string;
}

export interface PendingAction {
  type: "needs_reply" | "low_rating_unreplied";
  reviewId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  daysSinceReview: number;
  priority: "high" | "medium" | "low";
}

export interface PendingActionsResult {
  success: boolean;
  locationId: string;
  actions: PendingAction[];
  totalPending: number;
  message: string;
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Formats a Google category display name from category ID.
 * Converts "categories/gcid:night_club" or "night_club" to "Night Club".
 * Used consistently across all tools that need category display names.
 */
function formatCategoryDisplayName(value: string): string {
  // Remove prefix if present
  const cleanValue = value.replace("categories/gcid:", "");
  return cleanValue
    .split(/[:/ _-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

// ==================== AGENT TOOLS ====================

export const agentTools = {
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
        // Build conditions
        const conditions = [eq(reviews.locationId, locationId)];

        // Rating filters
        if (minRating !== undefined) {
          conditions.push(gte(reviews.starRating, minRating));
        }
        if (maxRating !== undefined) {
          conditions.push(sql`${reviews.starRating} <= ${maxRating}`);
        }

        // Date filters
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

        // Unreplied filter
        if (unrepliedOnly) {
          conditions.push(eq(reviews.isReplied, false));
        }

        // Execute query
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

        // Get total count for pagination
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
   * The main LLM should use this context to generate the reply directly (no nested LLM call).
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

      // Get review with location and DNA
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
        return {
          success: false,
          error: "Review not found",
        };
      }

      const dna = review.location?.businessDna;
      if (!dna) {
        return {
          success: false,
          error:
            "Business DNA not configured. Please set up your Brand DNA first.",
        };
      }

      // Build context for the main LLM to generate the reply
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
        instructions: `
Generate a reply following these rules:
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
   * Tool 3: Get Business Stats
   * Retrieves high-level statistics for a location.
   */
  get_business_stats: tool({
    description: "Get high-level statistics for a location.",
    inputSchema: GetBusinessStatsSchema,
    execute: async (
      input: GetBusinessStatsInput,
    ): Promise<GetBusinessStatsResult> => {
      const { locationId } = input;

      const stats = await db
        .select({
          count: sql<number>`count(*)`,
          avgRating: sql<number>`avg(${reviews.starRating})`,
        })
        .from(reviews)
        .where(eq(reviews.locationId, locationId));

      const totalReviews = Number(stats[0]?.count || 0);
      const averageRating = Number(stats[0]?.avgRating || 0);

      return {
        success: true,
        totalReviews,
        averageRating: Math.round(averageRating * 10) / 10,
      };
    },
  }),

  /**
   * Tool 3a: Get Location Health Overview
   * Real-time business health metrics for General Manager
   * Returns: total reviews, avg rating, unreplied count, urgent issues
   */
  get_location_health: tool({
    description: `Get comprehensive health overview for a location. Essential for General Manager insights.
Returns real metrics from the database:
- Total reviews and average rating
- Unreplied reviews count
- Negative reviews needing attention
- Recent activity (last 7 days)
- Urgent issues and trends

Use this for daily briefings, health checks, and identifying urgent priorities.`,
    inputSchema: GetLocationHealthSchema,
    execute: async (
      input: GetLocationHealthInput,
    ): Promise<GetLocationHealthResult> => {
      const { locationId } = input;

      try {
        // Get overall stats
        const [overallStats] = await db
          .select({
            totalReviews: sql<number>`count(*)::int`,
            avgRating: sql<number>`COALESCE(avg(${reviews.starRating}), 0)`,
            unrepliedCount: sql<number>`count(*) FILTER (WHERE ${reviews.isReplied} = false)::int`,
          })
          .from(reviews)
          .where(eq(reviews.locationId, locationId));

        const totalReviews = overallStats?.totalReviews || 0;
        const averageRating = Number(overallStats?.avgRating || 0);
        const unrepliedCount = overallStats?.unrepliedCount || 0;

        // Get recent activity (last 7 days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const [recentStats] = await db
          .select({
            recentCount: sql<number>`count(*)::int`,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.reviewDate, sevenDaysAgo),
            ),
          );

        const recentReviews = recentStats?.recentCount || 0;

        // Get negative unreplied reviews (1-2 stars, no reply)
        const [negativeStats] = await db
          .select({
            count: sql<number>`count(*)::int`,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              eq(reviews.isReplied, false),
              sql`${reviews.starRating} <= 2`,
            ),
          );

        const negativeUnreplied = negativeStats?.count || 0;

        // Get positive reviews this month (4-5 stars)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const [positiveStats] = await db
          .select({
            count: sql<number>`count(*)::int`,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.reviewDate, thirtyDaysAgo),
              sql`${reviews.starRating} >= 4`,
            ),
          );

        const positiveReviews = positiveStats?.count || 0;

        // Calculate rating trend (compare last 30 days vs previous 30 days)
        const sixtyDaysAgo = new Date();
        sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

        const [recentAvg] = await db
          .select({
            avg: sql<number>`COALESCE(avg(${reviews.starRating}), 0)`,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.reviewDate, thirtyDaysAgo),
            ),
          );

        const [previousAvg] = await db
          .select({
            avg: sql<number>`COALESCE(avg(${reviews.starRating}), 0)`,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.reviewDate, sixtyDaysAgo),
              lt(reviews.reviewDate, thirtyDaysAgo),
            ),
          );

        const recentAvgRating = Number(recentAvg?.avg || 0);
        const previousAvgRating = Number(previousAvg?.avg || 0);

        let ratingTrend: "improving" | "declining" | "stable" = "stable";
        if (recentAvgRating > previousAvgRating + 0.2) {
          ratingTrend = "improving";
        } else if (recentAvgRating < previousAvgRating - 0.2) {
          ratingTrend = "declining";
        }

        // Identify urgent issues
        const urgentIssues: Array<{
          type: string;
          message: string;
          severity: "high" | "medium" | "low";
        }> = [];

        if (negativeUnreplied > 0) {
          urgentIssues.push({
            type: "negative_unreplied",
            message: `${negativeUnreplied} negative review${negativeUnreplied > 1 ? "s" : ""} need${negativeUnreplied === 1 ? "s" : ""} immediate attention`,
            severity: negativeUnreplied >= 3 ? "high" : "medium",
          });
        }

        if (averageRating < 3.5 && totalReviews >= 10) {
          urgentIssues.push({
            type: "low_rating",
            message: `Overall rating is ${averageRating.toFixed(1)} - below recommended threshold`,
            severity: "high",
          });
        }

        if (ratingTrend === "declining") {
          urgentIssues.push({
            type: "declining_trend",
            message: "Rating has declined in the last 30 days",
            severity: "medium",
          });
        }

        if (unrepliedCount > 10) {
          urgentIssues.push({
            type: "many_unreplied",
            message: `${unrepliedCount} reviews awaiting replies`,
            severity: unrepliedCount > 20 ? "high" : "medium",
          });
        }

        // Build message
        let message = `Location Health: ${averageRating.toFixed(1)}⭐ avg (${totalReviews} total reviews)`;
        if (urgentIssues.length > 0) {
          message += `. ${urgentIssues.length} issue${urgentIssues.length > 1 ? "s" : ""} need attention.`;
        } else {
          message += `. Everything looks good! ✅`;
        }

        return {
          success: true,
          locationId,
          health: {
            totalReviews,
            averageRating: Math.round(averageRating * 10) / 10,
            unrepliedCount,
            recentReviews,
            negativeUnreplied,
            positiveReviews,
            ratingTrend,
          },
          urgentIssues,
          message,
        };
      } catch (error) {
        console.error("[get_location_health] Error:", error);
        return {
          success: false,
          locationId,
          health: {
            totalReviews: 0,
            averageRating: 0,
            unrepliedCount: 0,
            recentReviews: 0,
            negativeUnreplied: 0,
            positiveReviews: 0,
            ratingTrend: "stable",
          },
          urgentIssues: [],
          message: `Failed to fetch location health: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 3b: Get Daily Briefing (Comprehensive Overview Report)
   * Fetches all data needed for the daily briefing in one call.
   * Returns: reviews stats, posts status, photos status, profile score, and smart alerts
   */
  get_daily_briefing: tool({
    description: `Get a comprehensive daily briefing for the business owner.

This tool fetches ALL important data in one call:
- Review stats (total, average, unreplied, negative)
- Last post date and days since
- Last photo date and days since
- Profile completeness score
- Smart alerts and suggested actions

Use this tool to give the business owner a complete overview of their business status.
Perfect for daily check-ins and general status updates.`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The UUID of the location to get briefing for"),
    }),
    execute: async (input) => {
      const { locationId } = input;

      try {
        // 1. Get overall review stats
        const [overallStats] = await db
          .select({
            totalReviews: sql<number>`count(*)::int`,
            avgRating: sql<number>`COALESCE(avg(${reviews.starRating}), 0)`,
            unrepliedCount: sql<number>`count(*) FILTER (WHERE ${reviews.isReplied} = false)::int`,
          })
          .from(reviews)
          .where(eq(reviews.locationId, locationId));

        const totalReviews = overallStats?.totalReviews || 0;
        const averageRating = Number(overallStats?.avgRating || 0);
        const unrepliedCount = overallStats?.unrepliedCount || 0;

        // 2. Get recent activity (last 7 days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const [recentStats] = await db
          .select({
            recentCount: sql<number>`count(*)::int`,
            positiveCount: sql<number>`count(*) FILTER (WHERE ${reviews.starRating} >= 4)::int`,
            negativeCount: sql<number>`count(*) FILTER (WHERE ${reviews.starRating} <= 2)::int`,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.reviewDate, sevenDaysAgo),
            ),
          );

        // 3. Get negative unreplied reviews
        const [negativeStats] = await db
          .select({
            count: sql<number>`count(*)::int`,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              eq(reviews.isReplied, false),
              sql`${reviews.starRating} <= 2`,
            ),
          );

        const negativeUnreplied = negativeStats?.count || 0;

        // 4. Calculate rating trend (last 30 days vs previous 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const sixtyDaysAgo = new Date();
        sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

        const [recentAvg] = await db
          .select({
            avg: sql<number>`COALESCE(avg(${reviews.starRating}), 0)`,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.reviewDate, thirtyDaysAgo),
            ),
          );

        const [previousAvg] = await db
          .select({
            avg: sql<number>`COALESCE(avg(${reviews.starRating}), 0)`,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.reviewDate, sixtyDaysAgo),
              lt(reviews.reviewDate, thirtyDaysAgo),
            ),
          );

        const recentAvgRating = Number(recentAvg?.avg || 0);
        const previousAvgRating = Number(previousAvg?.avg || 0);

        let ratingTrend: "improving" | "declining" | "stable" = "stable";
        let trendEmoji = "➡️";
        if (recentAvgRating > previousAvgRating + 0.2) {
          ratingTrend = "improving";
          trendEmoji = "↑";
        } else if (recentAvgRating < previousAvgRating - 0.2) {
          ratingTrend = "declining";
          trendEmoji = "↓";
        }

        // 5. Get last post date (prefer publishedAt, fallback to createdAt)
        const [lastPostResult] = await db
          .select({
            lastDate: sql<Date | null>`COALESCE(MAX(${posts.publishedAt}), MAX(${posts.createdAt}))`,
          })
          .from(posts)
          .where(eq(posts.locationId, locationId));

        const lastPostDate = lastPostResult?.lastDate;
        const daysSincePost = lastPostDate
          ? Math.floor(
              (Date.now() - new Date(lastPostDate).getTime()) /
                (1000 * 60 * 60 * 24),
            )
          : null;

        // 6. Get last photo date
        const [lastPhotoResult] = await db
          .select({
            lastDate: max(media.createdAt),
          })
          .from(media)
          .where(eq(media.locationId, locationId));

        const lastPhotoDate = lastPhotoResult?.lastDate;
        const daysSincePhoto = lastPhotoDate
          ? Math.floor(
              (Date.now() - new Date(lastPhotoDate).getTime()) /
                (1000 * 60 * 60 * 24),
            )
          : null;

        // 7. Get profile completeness (fetch location data)
        const [locationData] = await db
          .select({
            description: locations.description,
            phone: locations.phone,
            websiteUrl: locations.websiteUrl,
            regularHours: locations.regularHours,
            logoUrl: locations.logoUrl,
            coverUrl: locations.coverUrl,
            additionalCategories: locations.additionalCategories,
            socialProfiles: locations.socialProfiles,
          })
          .from(locations)
          .where(eq(locations.id, locationId));

        // Calculate profile completeness
        let profileScore = 0;
        // Language-neutral field codes - AI will translate based on user language
        const missingFields: string[] = [];

        if (locationData) {
          // Description (20 points)
          if (
            locationData.description &&
            locationData.description.length >= 100
          ) {
            profileScore += 20;
          } else if (locationData.description) {
            profileScore += 10;
            missingFields.push("longer_description"); // Need 100+ chars
          } else {
            missingFields.push("description");
          }

          // Phone (15 points)
          if (locationData.phone) {
            profileScore += 15;
          } else {
            missingFields.push("phone");
          }

          // Website (15 points)
          if (locationData.websiteUrl) {
            profileScore += 15;
          } else {
            missingFields.push("website");
          }

          // Hours (15 points)
          if (locationData.regularHours) {
            profileScore += 15;
          } else {
            missingFields.push("business_hours");
          }

          // Logo (10 points)
          if (locationData.logoUrl) {
            profileScore += 10;
          } else {
            missingFields.push("logo");
          }

          // Cover (10 points)
          if (locationData.coverUrl) {
            profileScore += 10;
          } else {
            missingFields.push("cover_photo");
          }

          // Additional categories (10 points)
          const categories = locationData.additionalCategories as Array<{
            displayName: string;
          }> | null;
          if (categories && categories.length >= 2) {
            profileScore += 10;
          } else {
            missingFields.push("additional_categories");
          }

          // Social profiles (5 points)
          const social = locationData.socialProfiles as Record<
            string,
            string
          > | null;
          if (social && Object.values(social).some((v) => v)) {
            profileScore += 5;
          } else {
            missingFields.push("social_links");
          }
        }

        // 8. Build smart alerts
        const alerts: Array<{
          type: string;
          priority: "high" | "medium" | "low";
          message: string;
          messageAr: string;
          action: string;
          actionUrl: string;
        }> = [];

        // Alert: Negative unreplied reviews
        if (negativeUnreplied > 0) {
          alerts.push({
            type: "negative_review",
            priority: "high",
            message: `${negativeUnreplied} negative review${negativeUnreplied > 1 ? "s" : ""} need${negativeUnreplied === 1 ? "s" : ""} a reply`,
            messageAr: `${negativeUnreplied} تقييم${negativeUnreplied > 1 ? "ات" : ""} سلبي${negativeUnreplied > 1 ? "ة" : ""} بحاجة رد`,
            action: "View Reviews",
            actionUrl: "reviews",
          });
        }

        // Alert: Any unreplied reviews
        if (unrepliedCount > 0 && negativeUnreplied === 0) {
          alerts.push({
            type: "unreplied_review",
            priority: "medium",
            message: `${unrepliedCount} review${unrepliedCount > 1 ? "s" : ""} waiting for reply`,
            messageAr: `${unrepliedCount} تقييم${unrepliedCount > 1 ? "ات" : ""} بانتظار الرد`,
            action: "Reply to Reviews",
            actionUrl: "reviews",
          });
        }

        // Alert: No post in 6+ days
        if (daysSincePost === null || daysSincePost > 6) {
          alerts.push({
            type: "no_recent_post",
            priority:
              daysSincePost === null || daysSincePost > 14 ? "high" : "medium",
            message: daysSincePost
              ? `Last post was ${daysSincePost} days ago`
              : "No posts yet",
            messageAr: daysSincePost
              ? `آخر بوست قبل ${daysSincePost} يوم`
              : "لم تنشر أي بوست بعد",
            action: "Create Post",
            actionUrl: "posts",
          });
        }

        // Alert: No photo in 14+ days
        if (daysSincePhoto === null || daysSincePhoto > 14) {
          alerts.push({
            type: "no_recent_photo",
            priority:
              daysSincePhoto === null || daysSincePhoto > 30
                ? "high"
                : "medium",
            message: daysSincePhoto
              ? `Last photo was ${daysSincePhoto} days ago`
              : "No photos yet",
            messageAr: daysSincePhoto
              ? `آخر صورة قبل ${daysSincePhoto} يوم`
              : "لم تضف أي صور بعد",
            action: "Add Photos",
            actionUrl: "media",
          });
        }

        // Alert: Low profile score
        if (profileScore < 70) {
          alerts.push({
            type: "incomplete_profile",
            priority: profileScore < 50 ? "high" : "medium",
            message: `Profile is ${profileScore}% complete`,
            messageAr: `البروفايل مكتمل ${profileScore}%`,
            action: "Improve Profile",
            actionUrl: "profile",
          });
        }

        // 9. Build suggested actions (sorted by priority)
        const suggestedActions = alerts
          .sort((a, b) => {
            const priorityOrder = { high: 0, medium: 1, low: 2 };
            return priorityOrder[a.priority] - priorityOrder[b.priority];
          })
          .slice(0, 3)
          .map((alert, index) => ({
            priority: index + 1,
            type: alert.type,
            message: alert.message,
            messageAr: alert.messageAr,
            url: alert.actionUrl,
          }));

        // 10. Determine greeting time period (language-neutral)
        const hour = new Date().getHours();
        let greetingTime: "morning" | "afternoon" | "evening" = "afternoon";
        if (hour >= 5 && hour < 12) {
          greetingTime = "morning";
        } else if (hour >= 12 && hour < 17) {
          greetingTime = "afternoon";
        } else {
          greetingTime = "evening";
        }

        return {
          success: true,
          locationId,
          greetingTime, // "morning" | "afternoon" | "evening" - AI formats based on user language

          // Review Stats
          reviewStats: {
            totalReviews,
            averageRating: Math.round(averageRating * 10) / 10,
            unrepliedCount,
            negativeUnreplied,
            ratingTrend,
            trendEmoji,
            recentReviews: recentStats?.recentCount || 0,
            recentPositive: recentStats?.positiveCount || 0,
            recentNegative: recentStats?.negativeCount || 0,
          },

          // Posts Status
          postsStatus: {
            lastPostDate,
            daysSincePost,
            needsPost: daysSincePost === null || daysSincePost > 6,
            status:
              daysSincePost === null
                ? "no_posts"
                : daysSincePost > 6
                  ? "needs_post"
                  : "on_track",
          },

          // Photos Status
          photosStatus: {
            lastPhotoDate,
            daysSincePhoto,
            needsPhotos: daysSincePhoto === null || daysSincePhoto > 14,
            status:
              daysSincePhoto === null
                ? "no_photos"
                : daysSincePhoto > 14
                  ? "needs_photos"
                  : "on_track",
          },

          // Profile Status
          profileStatus: {
            completenessScore: profileScore,
            missingFields,
            needsImprovement: profileScore < 70,
          },

          // Alerts & Actions
          alerts,
          suggestedActions,

          // Summary message
          summary: {
            hasUrgentIssues: alerts.some((a) => a.priority === "high"),
            totalAlerts: alerts.length,
            overallStatus:
              alerts.filter((a) => a.priority === "high").length > 0
                ? "needs_attention"
                : alerts.length > 0
                  ? "good"
                  : "excellent",
          },
        };
      } catch (error) {
        console.error("[get_daily_briefing] Error:", error);
        return {
          success: false,
          locationId,
          error: `Failed to fetch briefing: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 4: Update Location Info
   * Updates location information in the database using the server action.
   * CRITICAL: This tool ACTUALLY writes to the database and revalidates the UI.
   * Changes are saved to the database and will be synchronized with Google in the background.
   */
  update_location_info: tool({
    description: `⚠️ **REQUIRES USER APPROVAL** - Preview location info changes before updating.

**CRITICAL WORKFLOW:**
1. This tool ONLY shows a preview of changes
2. Ask user: "Should I update your Google Business Profile with these changes?"
3. Wait for explicit "yes", "confirm", "go ahead"
4. THEN call execute_location_update

**WHAT THIS UPDATES:**
- Business description (max 750 chars)
- Phone number
- Website URL
- Primary category
- Additional categories
- Business hours

**EXAMPLE:**
AI: "I'll update your profile:
- Description: [new description]
- Phone: [new phone]
Confirm these changes?"
User: "yes"
AI: [calls execute_location_update]`,
    inputSchema: UpdateLocationInfoSchema,
    execute: async (
      input: UpdateLocationInfoInput,
    ): Promise<UpdateLocationInfoResult> => {
      const {
        locationId,
        description,
        phone,
        websiteUrl,
        primaryCategory,
        additionalCategories,
        regularHours,
      } = input;

      try {
        // Build preview data
        const previewData: Record<string, unknown> = {};
        const updatedFields: string[] = [];

        if (description !== undefined) {
          previewData.description = description;
          updatedFields.push("description");
        }

        if (phone !== undefined) {
          previewData.phone = phone;
          updatedFields.push("phone");
        }

        if (websiteUrl !== undefined) {
          previewData.websiteUrl = websiteUrl;
          updatedFields.push("websiteUrl");
        }

        if (regularHours !== undefined) {
          previewData.regularHours = regularHours;
          updatedFields.push("regularHours");
        }

        if (primaryCategory !== undefined) {
          previewData.primaryCategory = primaryCategory;
          updatedFields.push("primaryCategory");
        }

        if (additionalCategories !== undefined) {
          previewData.additionalCategories = additionalCategories.map(
            (cat) => ({
              displayName: formatCategoryDisplayName(cat),
              categoryId: cat,
            }),
          );
          updatedFields.push("additionalCategories");
        }

        // Return preview instead of executing
        return {
          success: true,
          locationId,
          updatedFields,
          message: `📋 **Preview of changes for location ${locationId}:**

${updatedFields
  .map((field) => {
    const value = previewData[field];
    if (field === "additionalCategories") {
      const cats = value as { displayName: string; categoryId: string }[];
      return `- **${field}**: ${cats.map((c) => c.displayName).join(", ")}`;
    }
    return `- **${field}**: ${value}`;
  })
  .join("\n")}

**⚠️ To apply these changes, say "yes", "confirm", or "go ahead"**
I will then call execute_location_update to actually update your profile.`,
          preview: previewData,
          requiresConfirmation: true,
        };
      } catch (error) {
        console.error("[update_location_info] Error:", error);
        return {
          success: false,
          locationId,
          updatedFields: [],
          message: `Failed to preview: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 4.1: Execute Location Update
   * Actually executes the location update after user confirms.
   * ONLY call this AFTER user says "yes", "confirm", "go ahead".
   */
  execute_location_update: tool({
    description: `⚠️ **THIS ACTUALLY UPDATES THE DATABASE**
ONLY use after user confirms the preview from update_location_info.

This tool will:
- Update the location information in the database
- Revalidate the UI to show changes
- Sync with Google Business Profile in background

**IMPORTANT:** Do NOT call this directly. Always use update_location_info first to show preview.`,
    inputSchema: UpdateLocationInfoSchema,
    execute: async (
      input: UpdateLocationInfoInput,
    ): Promise<UpdateLocationInfoResult> => {
      const {
        locationId,
        description,
        phone,
        websiteUrl,
        primaryCategory,
        additionalCategories,
        regularHours,
      } = input;

      try {
        // Build the data object for the server action
        const updateData: Record<string, unknown> = {};
        const updatedFields: string[] = [];

        if (description !== undefined) {
          updateData.description = description;
          updatedFields.push("description");
        }

        if (phone !== undefined) {
          updateData.phone = phone;
          updatedFields.push("phone");
        }

        if (websiteUrl !== undefined) {
          updateData.websiteUrl = websiteUrl;
          updatedFields.push("websiteUrl");
        }

        if (regularHours !== undefined) {
          updateData.regularHours = regularHours;
          updatedFields.push("regularHours");
        }

        // Handle primary category
        if (primaryCategory !== undefined) {
          const isValidCategoryId =
            primaryCategory.startsWith("categories/gcid:");
          if (!isValidCategoryId) {
            throw new Error(
              `Invalid primaryCategory. Expected "categories/gcid:..." but received "${primaryCategory}".`,
            );
          }
          updateData.primaryCategory = primaryCategory;
          updateData.primaryCategoryId = primaryCategory;
          updatedFields.push("primaryCategory");
        }

        // Handle additional categories
        if (additionalCategories !== undefined) {
          const invalidCategories = additionalCategories.filter(
            (cat) => !cat.startsWith("categories/gcid:"),
          );
          if (invalidCategories.length > 0) {
            throw new Error(
              `Invalid additionalCategories. Each entry must start with "categories/gcid:". Invalid: ${invalidCategories.join(
                ", ",
              )}`,
            );
          }

          updateData.additionalCategories = additionalCategories.map((cat) => {
            const displayName = formatCategoryDisplayName(cat);
            return {
              displayName,
              categoryId: cat,
            };
          });
          updatedFields.push("additionalCategories");
        }

        // Call the server action
        const result = await updateLocation({
          locationId,
          data: updateData,
        });

        if (!result.success) {
          return {
            success: false,
            locationId,
            updatedFields: [],
            message: `Failed to update: ${result.error || "Unknown error"}`,
          };
        }

        // Manually revalidate paths to ensure UI updates
        revalidatePath(`/dashboard/locations/${locationId}/profile`);
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath("/dashboard/locations");

        return {
          success: true,
          locationId,
          updatedFields,
          message: `✅ Successfully updated ${updatedFields.join(", ")} in the database. The UI has been refreshed with the new data.`,
        };
      } catch (error) {
        console.error("[execute_location_update] Error:", error);
        return {
          success: false,
          locationId,
          updatedFields: [],
          message: `Failed to update: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 4.4: Search Google Categories
   *
   * Searches the google_categories table for valid Google Business categories.
   * ALWAYS use this tool before setting/updating categories!
   *
   * Returns:
   * - name: The official Google category ID (e.g., "categories/gcid:restaurant")
   * - displayName: Human-readable name (e.g., "Restaurant")
   */
  search_google_categories: tool({
    description: `**SEARCH GOOGLE BUSINESS CATEGORIES**

🔍 Search for valid Google Business Profile categories from the official database.

**CRITICAL:** ALWAYS use this tool BEFORE setting primaryCategory or additionalCategories!
The category names like "Restaurant" or "Night Club" won't work - you need the official Google category ID.

**How it works:**
1. Call this tool with a search term (e.g., "restaurant", "night club", "cafe")
2. Get back a list of valid categories with their official IDs
3. Use the "name" field (e.g., "categories/gcid:restaurant") when updating categories

**Example Usage:**
- User: "Add Night Club category"
- You: First call search_google_categories with query="night club"
- Response: [{name: "categories/gcid:night_club", displayName: "Night club"}]
- Then: Call update_profile_field with the categoryId "categories/gcid:night_club"

**Returns:**
- name: Official Google category ID (USE THIS for updates)
- displayName: Human-readable name (show this to user)`,
    inputSchema: z.object({
      query: z
        .string()
        .min(1)
        .max(256)
        .describe(
          "Search term for categories (e.g., 'restaurant', 'cafe', 'night club'). Maximum 256 characters.",
        ),
      regionCode: z
        .string()
        .optional()
        .describe("Region code (default: AE for UAE)"),
      languageCode: z
        .string()
        .optional()
        .describe("Language code (default: en)"),
      limit: z
        .number()
        .min(1)
        .max(20)
        .optional()
        .describe("Maximum number of results to return (default: 10)"),
    }),
    execute: async (input) => {
      const { query, regionCode, languageCode, limit } = input;
      const region = (regionCode || "AE").toUpperCase();
      const lang = (languageCode || "en").toLowerCase();
      const maxResults = limit || 10;

      // Length validation is already handled by Zod schema (max 256)
      // No need for redundant runtime check

      // Escape LIKE-special characters to prevent pattern injection
      const escapeLikePattern = (str: string): string => {
        return str
          .replace(/\\/g, "\\\\") // Escape backslashes first
          .replace(/%/g, "\\%") // Escape %
          .replace(/_/g, "\\_"); // Escape _
      };

      const escapedQuery = escapeLikePattern(query);
      const wildcardQuery = `%${escapedQuery}%`;
      const isValidRegion = /^[A-Z]{2}$/.test(region);
      const isValidLanguage = /^[a-z]{2}(-[a-z]{2})?$/.test(lang);

      if (!isValidRegion || !isValidLanguage) {
        return {
          success: false,
          categories: [],
          message: "Invalid region or language code.",
        };
      }

      try {
        const results = await db
          .select({
            name: googleCategories.name,
            displayName: googleCategories.displayName,
          })
          .from(googleCategories)
          .where(
            and(
              ilike(googleCategories.displayName, wildcardQuery),
              eq(googleCategories.regionCode, region),
              eq(googleCategories.languageCode, lang),
            ),
          )
          .limit(maxResults);

        if (results.length === 0) {
          return {
            success: true,
            categories: [],
            message: `No categories found matching "${query}". Try a different search term.`,
          };
        }

        return {
          success: true,
          categories: results,
          message: `Found ${results.length} categories matching "${query}". Use the "name" field (e.g., "${results[0].name}") when setting categories.`,
        };
      } catch (error) {
        console.error("[search_google_categories] Error:", error);
        return {
          success: false,
          categories: [],
          message: `Failed to search categories: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 4.5: Update Profile Field (Granular, Safe Updates)
   *
   * SAFER alternative to update_location_info for single field updates.
   * Handles complex fields like categories and social profiles with proper validation.
   *
   * SAFETY FEATURES:
   * - Validates field types before updating
   * - Blocks dangerous fields (businessName, address)
   * - Fetches current data before array operations (add/remove)
   * - Automatic UI refresh via path revalidation
   */
  update_profile_field: tool({
    description: `**SAFE, GRANULAR PROFILE UPDATE TOOL**

Updates a single field in the business profile with proper validation and safety checks.

**IMPORTANT FOR CATEGORIES:**
⚠️ BEFORE setting categories, ALWAYS use \`search_google_categories\` tool first!
You need the official Google category ID (e.g., "categories/gcid:restaurant"), not just the display name.

**ALLOWED FIELDS:**
✅ description - Business description text (max 750 chars)
✅ phone - Phone number
✅ websiteUrl - Website URL (must be valid URL)
✅ primaryCategory - Primary business category (use category ID from search_google_categories)
✅ additionalCategories - Additional categories (array of category IDs from search_google_categories)
✅ socialProfiles - Social media profiles (object with URLs)

**FORBIDDEN FIELDS (Safety):**
❌ businessName - Changing name risks Google suspension. User must do this manually.
❌ address - Changing address risks verification issues. User must do this manually.

**IMPORTANT FOR CATEGORIES:**
- Use "primaryCategory" for the main category (single string)
- Use "additionalCategories" for additional categories (array of strings)
- To ADD a category: First fetch current categories, then append new one
- To REMOVE a category: First fetch current categories, then filter it out
- Example: value: ["Restaurant", "Bar", "Italian Restaurant"]

**Examples:**
- Update description: field="description", value="Best pizza in town!"
- Update phone: field="phone", value="555-1234"
- Set primary category: field="primaryCategory", value="Restaurant"
- Set additional categories: field="additionalCategories", value=["Bar", "Italian Restaurant"]
- Update social: field="socialProfiles", value={ facebook: "https://fb.com/...", instagram: "https://ig.com/..." }

**This tool ACTUALLY writes to the database and refreshes the UI immediately.**`,
    inputSchema: UpdateProfileFieldSchema,
    execute: async (input: z.infer<typeof UpdateProfileFieldSchema>) => {
      const { locationId, field, value } = input;

      try {
        // Validate field-specific constraints
        if (field === "description" && typeof value === "string") {
          if (value.length > 750) {
            return {
              success: false,
              locationId,
              field,
              message: "Description must be 750 characters or less",
            };
          }
        }

        if (field === "websiteUrl" && typeof value === "string") {
          try {
            new URL(value);
          } catch {
            return {
              success: false,
              locationId,
              field,
              message: "Invalid website URL format",
            };
          }
        }

        if (field === "additionalCategories" && !Array.isArray(value)) {
          return {
            success: false,
            locationId,
            field,
            message:
              "additionalCategories must be an array of Google category IDs (e.g., ['categories/gcid:bar']). Use search_google_categories tool first!",
          };
        }

        if (field === "primaryCategory" && typeof value !== "string") {
          return {
            success: false,
            locationId,
            field,
            message:
              "primaryCategory must be a Google category ID (e.g., 'categories/gcid:restaurant'). Use search_google_categories tool first!",
          };
        }

        // Validate category format for category fields
        if (field === "primaryCategory") {
          const categoryId = value as string;
          if (!categoryId.startsWith("categories/gcid:")) {
            return {
              success: false,
              locationId,
              field,
              message: `Invalid category format: "${categoryId}". Category IDs must be in format "categories/gcid:xxx". Use search_google_categories tool first to find valid category IDs!`,
            };
          }
        }

        if (field === "additionalCategories") {
          const categories = value as string[];
          const invalidCats = categories.filter(
            (cat) => !cat.startsWith("categories/gcid:"),
          );
          if (invalidCats.length > 0) {
            return {
              success: false,
              locationId,
              field,
              message: `Invalid category format: "${invalidCats.join(", ")}". Category IDs must be in format "categories/gcid:xxx". Use search_google_categories tool first!`,
            };
          }
        }

        // Build update data for server action
        const updateData: Record<string, unknown> = {};

        if (field === "description") {
          updateData.description = value as string;
        } else if (field === "phone") {
          updateData.phone = value as string;
        } else if (field === "websiteUrl") {
          updateData.websiteUrl = value as string;
        } else if (field === "primaryCategory") {
          // Store the proper Google category ID
          const categoryId = value as string;
          updateData.primaryCategory = categoryId;
          updateData.primaryCategoryId = categoryId;
        } else if (field === "additionalCategories") {
          // Store proper Google category IDs
          updateData.additionalCategories = (value as string[]).map((cat) => {
            return {
              displayName: formatCategoryDisplayName(cat),
              categoryId: cat,
            };
          });
        } else if (field === "socialProfiles") {
          updateData.socialProfiles = value;
        }

        // Call server action
        const result = await updateLocation({
          locationId,
          data: updateData,
        });

        if (!result.success) {
          return {
            success: false,
            locationId,
            field,
            message: `Failed to update ${field}: ${result.error || "Unknown error"}`,
          };
        }

        // Revalidate paths for immediate UI refresh
        revalidatePath(`/dashboard/locations/${locationId}/profile`);
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath("/dashboard/locations");

        return {
          success: true,
          locationId,
          field,
          value,
          message: `✅ Successfully updated ${field} in the database! The changes have been saved and will appear in your profile shortly. If you don't see them within 30 seconds, please refresh the page.`,
        };
      } catch (error) {
        console.error("[update_profile_field] Error:", error);
        return {
          success: false,
          locationId,
          field,
          message: `Failed to update ${field}: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 5: Search Reviews Semantically
   * Performs semantic (meaning-based) search on reviews using vector embeddings.
   * Use this to find reviews that match a concept, not just keywords.
   * Examples: "complaints about waiting", "positive feedback about service", "pricing concerns"
   */
  search_reviews_semantically: tool({
    description: `Search reviews using semantic similarity (meaning-based search, not just keyword matching).
Use this tool when the user asks questions like:
- "What do customers complain about?"
- "What do people say about the service?"
- "Are there complaints about pricing?"
- "What positive feedback have we received about food quality?"
This tool uses AI embeddings to find reviews that are conceptually similar to the query.`,
    inputSchema: SearchReviewsSemanticallySchema,
    execute: async (
      input: SearchReviewsSemanticallyInput,
    ): Promise<SearchReviewsSemanticallyResult> => {
      const { query, locationId, limit = 10, minSimilarity = 0.5 } = input;

      try {
        // Step 1: Generate embedding for the search query
        const queryEmbedding = await generateEmbedding(query);

        // Step 2: Perform cosine similarity search using pgvector
        // The <=> operator computes cosine distance (1 - similarity)
        // So we use 1 - distance to get similarity
        const results = await db
          .select({
            id: reviews.id,
            reviewerName: reviews.reviewerName,
            starRating: reviews.starRating,
            comment: reviews.comment,
            reviewDate: reviews.reviewDate,
            // Compute cosine similarity: 1 - cosine_distance
            similarity: sql<number>`1 - (${reviews.embedding} <=> ${`[${queryEmbedding.join(",")}]`}::vector)`,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              isNotNull(reviews.embedding),
              isNotNull(reviews.comment),
              // Filter by minimum similarity threshold
              sql`1 - (${reviews.embedding} <=> ${`[${queryEmbedding.join(",")}]`}::vector) > ${minSimilarity}`,
            ),
          )
          .orderBy(
            // Order by cosine distance (ascending = most similar first)
            sql`${reviews.embedding} <=> ${`[${queryEmbedding.join(",")}]`}::vector`,
          )
          .limit(limit);

        // Step 3: Format results
        const formattedResults: SemanticReviewMatch[] = results.map((row) => ({
          id: row.id,
          reviewerName: row.reviewerName,
          starRating: row.starRating,
          comment: row.comment || "",
          reviewDate: row.reviewDate,
          similarity: Math.round(row.similarity * 100) / 100,
        }));

        if (formattedResults.length === 0) {
          return {
            success: true,
            query,
            locationId,
            results: [],
            count: 0,
            message: `No reviews found matching "${query}". This could mean no reviews have embeddings yet, or no reviews match the query with similarity above ${minSimilarity}.`,
          };
        }

        return {
          success: true,
          query,
          locationId,
          results: formattedResults,
          count: formattedResults.length,
          message: `Found ${formattedResults.length} reviews semantically matching "${query}".`,
        };
      } catch (error) {
        console.error("[search_reviews_semantically] Error:", error);

        return {
          success: false,
          query,
          locationId,
          results: [],
          count: 0,
          message: `Failed to perform semantic search: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 6: Get Activity Summary
   * Provides a comprehensive summary of recent business activity.
   * Perfect for greeting the user with context when they start a conversation.
   */
  get_activity_summary: tool({
    description: `Get a comprehensive summary of recent business activity.
Use this tool at the START of conversations to greet the user with relevant context.
Returns: new reviews count, rating trends, pending actions, and smart insights.`,
    inputSchema: GetActivitySummarySchema,
    execute: async (
      input: GetActivitySummaryInput,
    ): Promise<ActivitySummaryResult> => {
      const { locationId } = input;

      const now = new Date();
      const todayStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
      );
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      // Get overall stats
      const overallStats = await db
        .select({
          count: sql<number>`count(*)`,
          avgRating: sql<number>`avg(${reviews.starRating})`,
        })
        .from(reviews)
        .where(eq(reviews.locationId, locationId));

      // Get today's reviews
      const todayReviews = await db
        .select({ count: sql<number>`count(*)` })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, locationId),
            sql`${reviews.reviewDate} >= ${todayStart.toISOString()}`,
          ),
        );

      // Get this week's reviews with rating breakdown
      const weekReviews = await db
        .select({
          count: sql<number>`count(*)`,
          positive: sql<number>`count(*) filter (where ${reviews.starRating} >= 4)`,
          negative: sql<number>`count(*) filter (where ${reviews.starRating} <= 2)`,
        })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, locationId),
            sql`${reviews.reviewDate} >= ${weekAgo.toISOString()}`,
          ),
        );

      // Get pending replies count
      const pendingReplies = await db
        .select({ count: sql<number>`count(*)` })
        .from(reviews)
        .where(
          and(eq(reviews.locationId, locationId), eq(reviews.isReplied, false)),
        );

      const totalReviews = Number(overallStats[0]?.count || 0);
      const averageRating =
        Math.round(Number(overallStats[0]?.avgRating || 0) * 10) / 10;
      const newToday = Number(todayReviews[0]?.count || 0);
      const newThisWeek = Number(weekReviews[0]?.count || 0);
      const recentPositive = Number(weekReviews[0]?.positive || 0);
      const recentNegative = Number(weekReviews[0]?.negative || 0);
      const pending = Number(pendingReplies[0]?.count || 0);

      // Generate smart insights
      const insights: string[] = [];

      if (newToday > 0) {
        insights.push(
          `📬 ${newToday} new review${newToday > 1 ? "s" : ""} today!`,
        );
      }

      if (recentNegative > 0) {
        insights.push(
          `⚠️ ${recentNegative} negative review${recentNegative > 1 ? "s" : ""} this week need attention`,
        );
      }

      if (pending > 0) {
        insights.push(
          `💬 ${pending} review${pending > 1 ? "s" : ""} waiting for your reply`,
        );
      }

      if (recentPositive > 3) {
        insights.push(`🌟 Great week! ${recentPositive} positive reviews`);
      }

      if (averageRating >= 4.5) {
        insights.push(`⭐ Excellent rating: ${averageRating} stars`);
      }

      // Generate time-based greeting
      const hour = now.getHours();
      let timeGreeting = "Hello";
      if (hour < 12) timeGreeting = "Good morning";
      else if (hour < 17) timeGreeting = "Good afternoon";
      else timeGreeting = "Good evening";

      const greeting =
        newToday > 0
          ? `${timeGreeting}! You have ${newToday} new review${newToday > 1 ? "s" : ""} since yesterday.`
          : `${timeGreeting}! Here's your business overview.`;

      return {
        success: true,
        locationId,
        summary: {
          totalReviews,
          averageRating,
          newReviewsToday: newToday,
          newReviewsThisWeek: newThisWeek,
          pendingReplies: pending,
          recentPositive,
          recentNegative,
        },
        insights,
        greeting,
      };
    },
  }),

  /**
   * Tool 7: Get Urgent Alerts
   * Returns urgent items that need immediate attention.
   * Negative reviews, reviews without replies for 24h+, trending issues.
   */
  get_urgent_alerts: tool({
    description: `Get urgent alerts that need immediate attention.
Use this tool to check for critical items like:
- New negative reviews (1-2 stars)
- Reviews without replies for over 24 hours
- Trending negative patterns`,
    inputSchema: GetUrgentAlertsSchema,
    execute: async (
      input: GetUrgentAlertsInput,
    ): Promise<UrgentAlertsResult> => {
      const { locationId } = input;

      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);

      const alerts: UrgentAlert[] = [];

      // Check for recent negative reviews (last 48 hours, 1-2 stars)
      const negativeReviews = await db
        .select({
          id: reviews.id,
          reviewerName: reviews.reviewerName,
          starRating: reviews.starRating,
          reviewDate: reviews.reviewDate,
          isReplied: reviews.isReplied,
        })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, locationId),
            sql`${reviews.starRating} <= 2`,
            sql`${reviews.reviewDate} >= ${twoDaysAgo.toISOString()}`,
          ),
        )
        .orderBy(desc(reviews.reviewDate))
        .limit(5);

      for (const review of negativeReviews) {
        const hoursAgo = Math.round(
          (now.getTime() - new Date(review.reviewDate).getTime()) /
            (1000 * 60 * 60),
        );

        alerts.push({
          type: "negative_review",
          severity: review.isReplied ? "medium" : "high",
          message: review.isReplied
            ? `${review.starRating}-star review from ${review.reviewerName} (${hoursAgo}h ago) - replied`
            : `🚨 ${review.starRating}-star review from ${review.reviewerName} needs a response!`,
          reviewId: review.id,
          reviewerName: review.reviewerName || "Anonymous",
          rating: review.starRating || 0,
          hoursAgo,
        });
      }

      // Check for reviews without replies for 24h+
      const unrepliedOld = await db
        .select({
          id: reviews.id,
          reviewerName: reviews.reviewerName,
          starRating: reviews.starRating,
          reviewDate: reviews.reviewDate,
        })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, locationId),
            eq(reviews.isReplied, false),
            sql`${reviews.reviewDate} <= ${oneDayAgo.toISOString()}`,
            sql`${reviews.reviewDate} >= ${twoDaysAgo.toISOString()}`,
          ),
        )
        .orderBy(desc(reviews.reviewDate))
        .limit(5);

      for (const review of unrepliedOld) {
        const hoursAgo = Math.round(
          (now.getTime() - new Date(review.reviewDate).getTime()) /
            (1000 * 60 * 60),
        );

        // Skip if already added as negative review
        if (!alerts.find((a) => a.reviewId === review.id)) {
          alerts.push({
            type: "no_reply_24h",
            severity: "medium",
            message: `Review from ${review.reviewerName} (${review.starRating}★) waiting ${hoursAgo}h for reply`,
            reviewId: review.id,
            reviewerName: review.reviewerName || "Anonymous",
            rating: review.starRating || 0,
            hoursAgo,
          });
        }
      }

      // Sort by severity (high first) then by hours ago
      alerts.sort((a, b) => {
        if (a.severity === "high" && b.severity !== "high") return -1;
        if (a.severity !== "high" && b.severity === "high") return 1;
        return (a.hoursAgo || 0) - (b.hoursAgo || 0);
      });

      return {
        success: true,
        locationId,
        alerts,
        hasUrgentItems: alerts.some((a) => a.severity === "high"),
        message:
          alerts.length > 0
            ? `Found ${alerts.length} item${alerts.length > 1 ? "s" : ""} needing attention`
            : "No urgent items - you're all caught up! 🎉",
      };
    },
  }),

  /**
   * Tool 8: Get Pending Actions
   * Returns a list of reviews that need replies, prioritized by urgency.
   */
  get_pending_actions: tool({
    description: `Get a prioritized list of reviews that need your reply.
Returns reviews sorted by priority:
- High: Negative reviews (1-2 stars) without reply
- Medium: Neutral reviews (3 stars) without reply
- Low: Positive reviews (4-5 stars) without reply`,
    inputSchema: GetPendingActionsSchema,
    execute: async (
      input: GetPendingActionsInput,
    ): Promise<PendingActionsResult> => {
      const { locationId } = input;

      const now = new Date();

      // Get all unreplied reviews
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
          and(eq(reviews.locationId, locationId), eq(reviews.isReplied, false)),
        )
        .orderBy(desc(reviews.reviewDate))
        .limit(20);

      const actions: PendingAction[] = unreplied.map((review) => {
        const daysSince = Math.round(
          (now.getTime() - new Date(review.reviewDate).getTime()) /
            (1000 * 60 * 60 * 24),
        );

        let priority: "high" | "medium" | "low" = "low";
        let type: "needs_reply" | "low_rating_unreplied" = "needs_reply";

        if ((review.starRating || 0) <= 2) {
          priority = "high";
          type = "low_rating_unreplied";
        } else if ((review.starRating || 0) === 3) {
          priority = "medium";
        }

        return {
          type,
          reviewId: review.id,
          reviewerName: review.reviewerName || "Anonymous",
          rating: review.starRating || 0,
          comment: review.comment || "",
          daysSinceReview: daysSince,
          priority,
        };
      });

      // Sort by priority (high > medium > low) then by days (older first)
      actions.sort((a, b) => {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        }
        return b.daysSinceReview - a.daysSinceReview;
      });

      const highPriority = actions.filter((a) => a.priority === "high").length;

      return {
        success: true,
        locationId,
        actions,
        totalPending: actions.length,
        message:
          actions.length === 0
            ? "All caught up! No reviews waiting for replies 🎉"
            : highPriority > 0
              ? `${actions.length} reviews need replies (${highPriority} urgent)`
              : `${actions.length} reviews could use a friendly reply`,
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
2. User says "yes"/"post"/"confirm" → YOU MUST call execute_reply to actually post

REMEMBER THE REVIEW IDs: When you call this tool, save the reviewId! You'll need it for execute_reply.

Can be used for:
1. NEW replies - for reviews without a reply yet
2. EDIT existing replies - if user wants to change a reply that was already posted

Example:
1. reply_to_review({ reviewId: "abc-123", replyText: "Thanks!" }) → Shows preview
2. User: "yes post it"
3. execute_reply({ reviewId: "abc-123", replyText: "Thanks!" }) → Actually posts`,
    inputSchema: z.object({
      reviewId: z.string().uuid().describe("The review ID"),
      replyText: z.string().describe("The reply text to preview"),
    }),
    execute: async (input) => {
      const { reviewId, replyText } = input;

      // This tool returns approval request
      // Actual posting happens via execute_reply after user approves
      return {
        success: true,
        requiresApproval: true,
        action: "reply_to_review",
        data: {
          reviewId,
          replyText,
        },
        preview: replyText,
        message:
          "Reply ready for approval. Say 'yes' or 'approve' to post to Google.",
      };
    },
  }),

  /**
   * Tool 9-sync: Sync Reviews from Google
   * Fetches latest reviews from Google Business Profile
   */
  sync_reviews_from_google: tool({
    description: `Sync/refresh reviews from Google Business Profile.
Use this when the user wants to check for new reviews or refresh the review list.
This fetches the latest reviews from Google and updates the local database.`,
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
   * Tool 9a: Execute Reply (Post to Google)
   * Actually posts a reply to Google Business Profile after user approval
   */
  execute_reply: tool({
    description: `⚠️ THIS TOOL ACTUALLY POSTS TO GOOGLE! Use this AFTER user confirms.

WHEN TO USE:
- User says "yes", "post", "confirm", "do it", "go ahead" after seeing preview
- You already called reply_to_review and user approved the draft

WORKFLOW:
1. reply_to_review shows preview → user approves
2. execute_reply POSTS to Google Business Profile → reply goes live

BATCH POSTING:
If user approves multiple replies, call execute_reply MULTIPLE TIMES in parallel:
execute_reply({ reviewId: "abc-123", replyText: "..." })
execute_reply({ reviewId: "def-456", replyText: "..." })
execute_reply({ reviewId: "ghi-789", replyText: "..." })

Can handle:
1. NEW replies - first time responding to a review
2. EDIT/UPDATE - changing an existing reply

⚠️ CRITICAL: Use the EXACT reviewId and replyText from your reply_to_review call!`,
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

        // Handle specific error cases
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
   * Tool 9b: Toggle Auto-Reply Setting
   * Enable or disable the auto-reply feature for a location (persists to settings)
   */
  toggle_auto_reply_setting: tool({
    description: `Enable or disable the auto-reply feature for a location.
This controls whether the system automatically replies to reviews based on the configured rules.
When enabled, positive reviews (4-5 stars) get auto-replied; negative reviews require manual approval.
This setting is visible in the location's Settings tab.`,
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

  /**
   * Tool 10: Analyze Review Patterns
   * Identifies recurring themes and issues in reviews
   */
  analyze_review_patterns: tool({
    description: `Analyze reviews to identify patterns, recurring themes, and common issues.
Use this to provide proactive insights and suggestions.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      days: z.number().default(30).describe("Number of days to analyze"),
    }),
    execute: async (input) => {
      const { locationId, days } = input;

      try {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);

        // Get reviews
        const reviewsData = await db
          .select()
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.reviewDate, cutoffDate),
            ),
          );

        // Extract keywords from negative reviews
        const negativeReviews = reviewsData.filter(
          (r) => (r.starRating || 0) <= 2,
        );
        const negativeComments = negativeReviews
          .map((r) => r.comment || "")
          .join(" ");

        // Simple keyword extraction
        const keywords = extractKeywords(negativeComments);
        const topIssues = keywords.slice(0, 5);

        // Positive themes
        const positiveReviews = reviewsData.filter(
          (r) => (r.starRating || 0) >= 4,
        );
        const positiveComments = positiveReviews
          .map((r) => r.comment || "")
          .join(" ");
        const positiveKeywords = extractKeywords(positiveComments);
        const topStrengths = positiveKeywords.slice(0, 5);

        return {
          success: true,
          period: `Last ${days} days`,
          totalReviews: reviewsData.length,
          patterns: {
            commonIssues: topIssues,
            strengths: topStrengths,
            negativeCount: negativeReviews.length,
            positiveCount: positiveReviews.length,
          },
          insights: generatePatternInsights(topIssues, topStrengths),
        };
      } catch (error) {
        console.error("[analyze_review_patterns] Error:", error);
        return {
          success: false,
          period: `Last ${days} days`,
          totalReviews: 0,
          patterns: {
            commonIssues: [],
            strengths: [],
            negativeCount: 0,
            positiveCount: 0,
          },
          insights: [],
          error:
            error instanceof Error
              ? error.message
              : "Failed to analyze review patterns",
        };
      }
    },
  }),

  /**
   * Tool 11: Get Business Insights
   * Comprehensive insights tool that combines multiple data sources
   */
  get_business_insights: tool({
    description: `Get comprehensive business insights including strengths, weaknesses, trends, and recommendations.
Use this tool when the user asks:
- "شو لازم أحسن؟" (What should I improve?)
- "اعطيني نصيحة" (Give me advice)
- "كيف أطور شغلي؟" (How to grow my business?)
- "شو نقاط القوة والضعف؟" (What are my strengths and weaknesses?)
This tool provides actionable insights based on review analysis.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location ID"),
      period: z
        .enum(["week", "month", "quarter"])
        .default("month")
        .describe("Analysis period"),
    }),
    execute: async (input) => {
      const { locationId, period } = input;

      const now = new Date();
      let daysBack = 30;
      if (period === "week") daysBack = 7;
      if (period === "quarter") daysBack = 90;

      const cutoffDate = new Date(
        now.getTime() - daysBack * 24 * 60 * 60 * 1000,
      );
      const previousPeriodStart = new Date(
        cutoffDate.getTime() - daysBack * 24 * 60 * 60 * 1000,
      );

      try {
        // Current period reviews
        const currentReviews = await db
          .select({
            starRating: reviews.starRating,
            comment: reviews.comment,
            reviewDate: reviews.reviewDate,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.reviewDate, cutoffDate),
            ),
          );

        // Previous period reviews (for comparison)
        const previousReviews = await db
          .select({
            starRating: reviews.starRating,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.reviewDate, previousPeriodStart),
              sql`${reviews.reviewDate} < ${cutoffDate.toISOString()}`,
            ),
          );

        // Calculate metrics
        const currentAvg =
          currentReviews.length > 0
            ? currentReviews.reduce((sum, r) => sum + (r.starRating || 0), 0) /
              currentReviews.length
            : 0;

        const previousAvg =
          previousReviews.length > 0
            ? previousReviews.reduce((sum, r) => sum + (r.starRating || 0), 0) /
              previousReviews.length
            : 0;

        const ratingChange = Math.round((currentAvg - previousAvg) * 10) / 10;
        const volumeChange = currentReviews.length - previousReviews.length;

        // Analyze strengths (from 4-5 star reviews)
        const positiveReviews = currentReviews.filter(
          (r) => (r.starRating || 0) >= 4,
        );
        const positiveComments = positiveReviews
          .map((r) => r.comment || "")
          .filter((c) => c.length > 10);
        const strengthKeywords = extractKeywordsWithCount(
          positiveComments.join(" "),
        );

        // Analyze weaknesses (from 1-2 star reviews)
        const negativeReviews = currentReviews.filter(
          (r) => (r.starRating || 0) <= 2,
        );
        const negativeComments = negativeReviews
          .map((r) => r.comment || "")
          .filter((c) => c.length > 10);
        const weaknessKeywords = extractKeywordsWithCount(
          negativeComments.join(" "),
        );

        // Generate recommendations
        const recommendations: string[] = [];

        if (negativeReviews.length > 0 && weaknessKeywords.length > 0) {
          recommendations.push(
            `Address "${weaknessKeywords[0].word}" - mentioned in ${weaknessKeywords[0].count} negative reviews`,
          );
        }

        if (ratingChange < 0) {
          recommendations.push(
            `Rating dropped ${Math.abs(ratingChange)} points - review recent negative feedback`,
          );
        }

        if (
          positiveReviews.length > negativeReviews.length * 2 &&
          strengthKeywords.length > 0
        ) {
          recommendations.push(
            `Highlight "${strengthKeywords[0].word}" in marketing - it's your top strength!`,
          );
        }

        // Pending replies recommendation
        const pendingCount = await db
          .select({ count: sql<number>`count(*)` })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              eq(reviews.isReplied, false),
            ),
          );

        const pending = Number(pendingCount[0]?.count || 0);
        if (pending > 0) {
          recommendations.push(
            `Reply to ${pending} pending reviews to improve engagement`,
          );
        }

        // Overall sentiment
        const positivePercent =
          currentReviews.length > 0
            ? Math.round((positiveReviews.length / currentReviews.length) * 100)
            : 0;

        let overallSentiment:
          | "excellent"
          | "good"
          | "needs_attention"
          | "critical" = "good";
        if (positivePercent >= 80) overallSentiment = "excellent";
        else if (positivePercent >= 60) overallSentiment = "good";
        else if (positivePercent >= 40) overallSentiment = "needs_attention";
        else overallSentiment = "critical";

        return {
          success: true,
          period: `Last ${daysBack} days`,
          overview: {
            totalReviews: currentReviews.length,
            averageRating: Math.round(currentAvg * 10) / 10,
            positiveCount: positiveReviews.length,
            negativeCount: negativeReviews.length,
            positivePercent,
            overallSentiment,
          },
          trends: {
            ratingChange,
            ratingTrend:
              ratingChange > 0
                ? "improving"
                : ratingChange < 0
                  ? "declining"
                  : "stable",
            volumeChange,
            volumeTrend:
              volumeChange > 0
                ? "growing"
                : volumeChange < 0
                  ? "declining"
                  : "stable",
          },
          strengths: strengthKeywords.slice(0, 5).map((k) => ({
            topic: k.word,
            mentions: k.count,
            insight: `Customers frequently praise "${k.word}"`,
          })),
          weaknesses: weaknessKeywords.slice(0, 5).map((k) => ({
            topic: k.word,
            mentions: k.count,
            insight: `"${k.word}" appears in negative reviews - consider addressing`,
          })),
          recommendations,
          actionItems: [
            ...(pending > 0 ? [`Reply to ${pending} pending reviews`] : []),
            ...(negativeReviews.length > 0
              ? [
                  `Address ${negativeReviews.length} negative review${negativeReviews.length > 1 ? "s" : ""}`,
                ]
              : []),
            ...(recommendations.length > 0 ? [recommendations[0]] : []),
          ],
        };
      } catch (error) {
        console.error("[get_business_insights] Error:", error);
        return {
          success: false,
          period: `Last ${daysBack} days`,
          overview: null,
          trends: null,
          strengths: [],
          weaknesses: [],
          recommendations: [],
          actionItems: [],
          error:
            error instanceof Error
              ? error.message
              : "Failed to generate insights",
        };
      }
    },
  }),

  /**
   * Tool 12: Search Knowledge Base
   * Semantic search on business FAQ and knowledge base
   */
  search_knowledge_base: tool({
    description: `Search the business knowledge base (FAQ) using semantic similarity.
Use this tool when the user asks questions about:
- Business policies (refund, booking, etc.)
- Operating hours or contact info
- Services and pricing
- Common customer questions
This finds relevant answers even if the question is asked differently.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location ID"),
      query: z
        .string()
        .min(3)
        .max(500)
        .describe("The question or search query"),
      limit: z
        .number()
        .int()
        .min(1)
        .max(10)
        .default(5)
        .optional()
        .describe("Max results to return"),
    }),
    execute: async (input) => {
      const { locationId, query, limit = 5 } = input;

      try {
        // First get the DNA ID for this location
        const dna = await db
          .select({ id: businessDna.id })
          .from(businessDna)
          .where(eq(businessDna.locationId, locationId))
          .limit(1);

        if (dna.length === 0) {
          return {
            success: false,
            query,
            results: [],
            count: 0,
            message: "Business DNA not configured for this location",
          };
        }

        const dnaId = dna[0].id;

        // Check if we have any KB entries with embeddings
        const hasEmbeddings = await db
          .select({ count: sql<number>`count(*)` })
          .from(knowledgeBase)
          .where(
            and(
              eq(knowledgeBase.dnaId, dnaId),
              isNotNull(knowledgeBase.embedding),
            ),
          );

        const embeddingsCount = Number(hasEmbeddings[0]?.count || 0);

        if (embeddingsCount === 0) {
          // Fallback to text search if no embeddings
          const textResults = await db
            .select({
              id: knowledgeBase.id,
              question: knowledgeBase.question,
              answer: knowledgeBase.answer,
              category: knowledgeBase.category,
              usageCount: knowledgeBase.usageCount,
            })
            .from(knowledgeBase)
            .where(
              and(
                eq(knowledgeBase.dnaId, dnaId),
                sql`(
                  ${knowledgeBase.question} ILIKE ${"%" + query + "%"} OR
                  ${knowledgeBase.answer} ILIKE ${"%" + query + "%"}
                )`,
              ),
            )
            .limit(limit);

          return {
            success: true,
            query,
            searchType: "text_fallback",
            results: textResults.map((r) => ({
              id: r.id,
              question: r.question,
              answer: r.answer,
              category: r.category,
              usageCount: r.usageCount,
              similarity: null,
            })),
            count: textResults.length,
            message:
              textResults.length > 0
                ? `Found ${textResults.length} relevant KB entries (text search)`
                : "No matching knowledge base entries found",
          };
        }

        // Semantic search with embeddings
        const queryEmbedding = await generateEmbedding(query);

        const results = await db
          .select({
            id: knowledgeBase.id,
            question: knowledgeBase.question,
            answer: knowledgeBase.answer,
            category: knowledgeBase.category,
            usageCount: knowledgeBase.usageCount,
            similarity: sql<number>`1 - (${knowledgeBase.embedding} <=> ${`[${queryEmbedding.join(",")}]`}::vector)`,
          })
          .from(knowledgeBase)
          .where(
            and(
              eq(knowledgeBase.dnaId, dnaId),
              isNotNull(knowledgeBase.embedding),
              // Minimum similarity threshold
              sql`1 - (${knowledgeBase.embedding} <=> ${`[${queryEmbedding.join(",")}]`}::vector) > 0.4`,
            ),
          )
          .orderBy(
            sql`${knowledgeBase.embedding} <=> ${`[${queryEmbedding.join(",")}]`}::vector`,
          )
          .limit(limit);

        // Update usage count for returned entries
        if (results.length > 0) {
          const ids = results.map((r) => r.id);
          await db.execute(
            sql`UPDATE knowledge_base SET usage_count = usage_count + 1 WHERE id = ANY(${ids})`,
          );
        }

        return {
          success: true,
          query,
          searchType: "semantic",
          results: results.map((r) => ({
            id: r.id,
            question: r.question,
            answer: r.answer,
            category: r.category,
            usageCount: r.usageCount,
            similarity: Math.round(r.similarity * 100) / 100,
          })),
          count: results.length,
          message:
            results.length > 0
              ? `Found ${results.length} relevant KB entries`
              : "No matching knowledge base entries found. You may need to add more FAQ entries.",
        };
      } catch (error) {
        console.error("[search_knowledge_base] Error:", error);
        return {
          success: false,
          query,
          results: [],
          count: 0,
          message: `Failed to search knowledge base: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 13: Create Post
   * Creates a Google Business post (requires approval)
   */
  create_post: tool({
    description: `⚠️ **REQUIRES USER APPROVAL** - Preview a Google Business Profile post before publishing.

**CRITICAL WORKFLOW:**
1. This tool ONLY shows a preview of the post
2. Ask user: "Should I publish this post to your Google Business Profile?"
3. Wait for explicit "yes", "publish", "post it"
4. THEN call execute_post

**WHAT THIS CREATES:**
- Post content (max 1500 chars)
- Call-to-action button (optional)
- Media attachments (if any)

**EXAMPLE:**
AI: "Here's your post preview:
[content]
Should I publish this?"
User: "yes"
AI: [calls execute_post]`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      content: z.string().max(1500).describe("Post content"),
      callToAction: z
        .enum(["BOOK", "ORDER", "LEARN_MORE", "SIGN_UP", "CALL"])
        .optional(),
    }),
    execute: async (input) => {
      const { locationId, content, callToAction } = input;

      return {
        success: true,
        requiresConfirmation: true,
        action: "create_post",
        data: {
          locationId,
          content,
          callToAction,
        },
        preview: {
          content,
          callToAction,
        },
        message: `📋 **Post Preview for location ${locationId}:**

${content}

${callToAction ? `Call-to-action: ${callToAction}` : ""}

**⚠️ To publish this post, say "yes", "publish", or "post it"**
I will then call execute_post to actually publish to your Google Business Profile.`,
      };
    },
  }),

  /**
   * Tool 13.1: Execute Post
   * Actually publishes the post after user confirms.
   * ONLY call this AFTER user says "yes", "publish", "post it".
   */
  execute_post: tool({
    description: `⚠️ **THIS ACTUALLY PUBLISHES TO GOOGLE**
ONLY use after user confirms the preview from create_post.

This tool will:
- Publish the post to Google Business Profile
- The post will be visible to customers immediately

**IMPORTANT:** Do NOT call this directly. Always use create_post first to show preview.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      content: z.string().max(1500).describe("Post content"),
      callToAction: z
        .enum(["BOOK", "ORDER", "LEARN_MORE", "SIGN_UP", "CALL"])
        .optional(),
    }),
    execute: async (input) => {
      const { locationId, content, callToAction } = input;

      try {
        // Call the server action to create the post
        const result = await createPostAction({
          locationId,
          summary: content,
          topicType: "STANDARD",
          callToAction: callToAction
            ? {
                actionType: callToAction,
              }
            : undefined,
        });

        if (!result.success) {
          return {
            success: false,
            message: `Failed to publish post: ${result.error || "Unknown error"}`,
          };
        }

        return {
          success: true,
          message: `✅ Post published successfully to your Google Business Profile!`,
          postId: result.data?.post?.id,
        };
      } catch (error) {
        console.error("[execute_post] Error:", error);
        return {
          success: false,
          message: `Failed to publish post: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  // ===========================================
  // MEMORY TOOLS - Phase 1: Business Memory
  // ===========================================

  /**
   * Tool 14: Remember Preference
   * Store user preferences for future interactions
   */
  remember_preference: tool({
    description: `Store a user preference to remember for future interactions.
Use this when the user explicitly tells you their preference (e.g., "always use formal tone", "don't include emojis").
This helps personalize responses for this business.`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The location this preference applies to"),
      preferenceKey: z
        .enum([
          "response_style",
          "preferred_language",
          "emoji_preference",
          "response_length",
          "signature_style",
          "custom",
        ])
        .describe("Type of preference"),
      preferenceValue: z
        .string()
        .describe(
          "The preference value (e.g., 'formal', 'ar', 'never', 'short')",
        ),
      customKey: z
        .string()
        .optional()
        .describe("Custom key name if preferenceKey is 'custom'"),
    }),
    execute: async (input) => {
      const { locationId, preferenceKey, preferenceValue, customKey } = input;

      try {
        const key =
          preferenceKey === "custom" && customKey ? customKey : preferenceKey;

        const memory = await setPreference(
          locationId,
          key,
          { value: preferenceValue },
          "explicit",
        );

        return {
          success: true,
          message: `Preference saved: ${key} = ${preferenceValue}`,
          memoryId: memory.id,
          locationId,
        };
      } catch (error) {
        console.error("[remember_preference] Error:", error);
        return {
          success: false,
          message: `Failed to save preference: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 15: Recall Context
   * Retrieve relevant memories and preferences for the current conversation
   */
  recall_context: tool({
    description: `Recall relevant memories, preferences, and patterns for this business.
Use this at the start of complex tasks to get context about user preferences.
Returns stored preferences, successful patterns, and relevant past interactions.`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The location to recall context for"),
      query: z
        .string()
        .optional()
        .describe("Optional query to find semantically relevant memories"),
      includePatterns: z
        .boolean()
        .default(false)
        .optional()
        .describe("Include observed patterns"),
    }),
    execute: async (input) => {
      const { locationId, query, includePatterns } = input;

      try {
        // Get all preferences
        const memories = await getAllMemories(locationId);

        const preferences = memories
          .filter((m) => m.memoryType === "preference")
          .map((m) => ({
            key: m.key,
            value: m.value,
            confidence: m.confidence,
            usageCount: m.usageCount,
          }));

        const patterns = includePatterns
          ? memories
              .filter((m) => m.memoryType === "pattern")
              .slice(0, 5)
              .map((m) => ({
                key: m.key,
                value: m.value,
                usageCount: m.usageCount,
              }))
          : [];

        // Get semantically relevant if query provided
        let relevant: Array<{ key: string; value: unknown; score: number }> =
          [];
        if (query) {
          const relevantMemories = await getRelevantMemories(
            locationId,
            query,
            {
              limit: 3,
              minSimilarity: 0.5,
            },
          );
          relevant = relevantMemories.map((m) => ({
            key: m.key,
            value: m.value,
            score: m.relevanceScore || 0,
          }));
        }

        return {
          success: true,
          locationId,
          preferences,
          patterns,
          relevant,
          totalMemories: memories.length,
          message:
            preferences.length > 0
              ? `Found ${preferences.length} preferences and ${patterns.length} patterns`
              : "No stored preferences yet. Preferences will be learned over time.",
        };
      } catch (error) {
        console.error("[recall_context] Error:", error);
        return {
          success: false,
          message: `Failed to recall context: ${error instanceof Error ? error.message : "Unknown error"}`,
          preferences: [],
          patterns: [],
          relevant: [],
        };
      }
    },
  }),

  /**
   * Tool 16: Get Preference
   * Get a specific preference value
   */
  get_preference: tool({
    description: `Get a specific stored preference for this business.
Use this to check if a particular preference has been set before taking action.`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The location to get preference for"),
      preferenceKey: z
        .string()
        .describe(
          "The preference key to look up (e.g., 'response_style', 'emoji_preference')",
        ),
    }),
    execute: async (input) => {
      const { locationId, preferenceKey } = input;

      try {
        const value = await getPreference(locationId, preferenceKey);

        if (value) {
          return {
            success: true,
            found: true,
            key: preferenceKey,
            value,
            message: `Preference found: ${preferenceKey}`,
          };
        }

        return {
          success: true,
          found: false,
          key: preferenceKey,
          value: null,
          message: `No preference set for ${preferenceKey}`,
        };
      } catch (error) {
        console.error("[get_preference] Error:", error);
        return {
          success: false,
          found: false,
          key: preferenceKey,
          value: null,
          message: `Failed to get preference: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  // ==========================================================================
  // PHASE 2: Smart Review Analysis Tools
  // ==========================================================================

  /**
   * Tool 17: Analyze Review Sentiment
   * Deep analysis of a review's sentiment, emotions, and issues
   */
  analyze_review_sentiment: tool({
    description: `Perform deep sentiment analysis on a review.
Returns sentiment score, emotions, issue categories, priority, and suggested response type.
Use this before generating a reply to understand the review better.`,
    inputSchema: z.object({
      reviewId: z.string().uuid().describe("The UUID of the review to analyze"),
    }),
    execute: async (input) => {
      const { reviewId } = input;

      try {
        const result = await analyzeAndSaveReview(reviewId);

        if (!result) {
          return {
            success: false,
            message: "Review not found",
            analysis: null,
          };
        }

        return {
          success: true,
          message: "Review analyzed successfully",
          analysis: {
            sentiment: {
              score: result.sentiment.score,
              label: result.sentiment.label,
              emotions: result.sentiment.emotions,
            },
            issues: result.issues.map((i) => ({
              category: i.category,
              severity: i.severity,
            })),
            priority: result.priority,
            suggestedResponseType: result.suggestedResponseType,
            keyInsights: result.keyInsights,
          },
        };
      } catch (error) {
        console.error("[analyze_review_sentiment] Error:", error);
        return {
          success: false,
          message: `Analysis failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          analysis: null,
        };
      }
    },
  }),

  /**
   * Tool 18: Get Review Patterns
   * Get recurring complaints and praises for a location
   */
  detect_review_patterns: tool({
    description: `Get recurring patterns (complaints and praises) detected across reviews.
Helps identify systemic issues and strengths. Returns unaddressed complaints and top patterns.`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The location to get patterns for"),
    }),
    execute: async (input) => {
      const { locationId } = input;

      try {
        const [topComplaints, summary] = await Promise.all([
          getTopUnaddressedComplaints(locationId, 5),
          getPatternSummary(locationId),
        ]);

        return {
          success: true,
          summary: {
            totalPatterns: summary.totalPatterns,
            unaddressedComplaints: summary.unaddressedComplaints,
            topComplaintTopics: summary.topComplaints,
            topPraiseTopics: summary.topPraises,
          },
          urgentComplaints: topComplaints.map((c) => ({
            id: c.id,
            topic: c.topic,
            occurrences: c.occurrenceCount,
            severity: c.severity,
            examples: c.sampleQuotes.slice(0, 2),
          })),
          message: `Found ${summary.unaddressedComplaints} unaddressed complaints`,
        };
      } catch (error) {
        console.error("[detect_review_patterns] Error:", error);
        return {
          success: false,
          summary: null,
          urgentComplaints: [],
          message: `Failed to detect patterns: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 19: Generate Multi-Strategy Reply
   * Generate review replies using multiple response strategies
   */
  generate_multi_strategy_reply: tool({
    description: `Generate multiple response options for a review using different strategies.
Strategies: professional, personal, compensation, empathetic.
Use this to offer the user different reply options to choose from.`,
    inputSchema: z.object({
      reviewId: z
        .string()
        .uuid()
        .describe("The review to generate replies for"),
      strategies: z
        .array(
          z.enum(["professional", "personal", "compensation", "empathetic"]),
        )
        .optional()
        .describe("Strategies to use (defaults to all)"),
    }),
    execute: async (input) => {
      const { reviewId, strategies } = input;

      try {
        // Fetch the review
        const [review] = await db
          .select()
          .from(reviews)
          .where(eq(reviews.id, reviewId))
          .limit(1);

        if (!review) {
          return {
            success: false,
            message: "Review not found",
            responses: [],
          };
        }

        // Get location and business DNA
        const [location] = await db
          .select()
          .from(locations)
          .where(eq(locations.id, review.locationId))
          .limit(1);

        const [dna] = await db
          .select()
          .from(businessDna)
          .where(eq(businessDna.locationId, review.locationId))
          .limit(1);

        // Analyze the review first
        const analysis = await analyzeReview({
          comment: review.comment,
          starRating: review.starRating,
          isReplied: review.isReplied ?? false,
        });

        // Build context
        const context = {
          reviewerName: review.reviewerName,
          starRating: review.starRating,
          reviewText: review.comment || "",
          sentiment: analysis.sentiment,
          issues: analysis.issues,
          businessName: location?.locationName || "Our Business",
          voiceTone: dna?.voiceTone as
            | "formal"
            | "casual"
            | "friendly"
            | "witty"
            | "empathetic",
          signature: dna?.signature || undefined,
          useEmojis: dna?.useEmojis || false,
        };

        // Select strategies
        const strategiesToUse = strategies || [
          "professional",
          "personal",
          "empathetic",
        ];

        // Generate responses
        const responses = await generateMultipleResponses(
          context,
          strategiesToUse as ResponseStrategy[],
        );

        // Also include the AI-recommended strategy
        const recommendedStrategy = selectBestStrategy(
          review.starRating,
          analysis.sentiment,
          analysis.issues,
        );

        return {
          success: true,
          reviewSummary: {
            reviewer: review.reviewerName,
            rating: review.starRating,
            sentiment: analysis.sentiment.label,
            priority: analysis.priority,
          },
          recommendedStrategy,
          responses: responses.map((r) => ({
            strategy: r.strategy,
            response: r.response,
            keyPoints: r.keyPoints,
            isRecommended: r.strategy === recommendedStrategy,
          })),
          message: `Generated ${responses.length} response options`,
        };
      } catch (error) {
        console.error("[generate_multi_strategy_reply] Error:", error);
        return {
          success: false,
          message: `Failed to generate replies: ${error instanceof Error ? error.message : "Unknown error"}`,
          responses: [],
        };
      }
    },
  }),

  /**
   * Tool 20: Create Internal Ticket
   * Create an action item from a review issue
   */
  create_internal_ticket: tool({
    description: `Create an internal ticket/action item from a review issue.
Use this when a review mentions a problem that needs internal follow-up.
Returns the created ticket for tracking.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location this ticket is for"),
      reviewId: z
        .string()
        .uuid()
        .optional()
        .describe("The review that triggered this ticket"),
      title: z.string().describe("Brief title for the ticket"),
      description: z
        .string()
        .optional()
        .describe("Detailed description of the issue"),
      category: z
        .enum(["service", "product", "staff", "facility", "pricing", "other"])
        .optional()
        .describe("Issue category"),
      priority: z
        .enum(["urgent", "high", "medium", "low"])
        .default("medium")
        .describe("Priority level"),
      suggestedAction: z
        .string()
        .optional()
        .describe("AI-suggested resolution"),
    }),
    execute: async (input) => {
      const {
        locationId,
        reviewId,
        title,
        description,
        category,
        priority,
        suggestedAction,
      } = input;

      try {
        const newTicket: NewInternalTicket = {
          locationId,
          reviewId: reviewId || null,
          title,
          description: description || null,
          category: category || null,
          priority,
          status: "open",
          suggestedAction: suggestedAction || null,
        };

        const [ticket] = await db
          .insert(internalTickets)
          .values(newTicket)
          .returning();

        return {
          success: true,
          ticket: {
            id: ticket.id,
            title: ticket.title,
            priority: ticket.priority,
            status: ticket.status,
            category: ticket.category,
          },
          message: `Ticket created: ${title}`,
        };
      } catch (error) {
        console.error("[create_internal_ticket] Error:", error);
        return {
          success: false,
          ticket: null,
          message: `Failed to create ticket: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 21: Mark Pattern Addressed
   * Mark a recurring complaint pattern as resolved
   */
  mark_pattern_addressed: tool({
    description: `Mark a recurring complaint pattern as addressed/resolved.
Use this after the business has taken action to fix a recurring issue.`,
    inputSchema: z.object({
      patternId: z
        .string()
        .uuid()
        .describe("The pattern ID to mark as addressed"),
      resolutionNotes: z
        .string()
        .optional()
        .describe("Notes about how the issue was resolved"),
    }),
    execute: async (input) => {
      const { patternId, resolutionNotes } = input;

      try {
        await markPatternAddressed(patternId, resolutionNotes);

        return {
          success: true,
          message: "Pattern marked as addressed",
          patternId,
        };
      } catch (error) {
        console.error("[mark_pattern_addressed] Error:", error);
        return {
          success: false,
          message: `Failed to update pattern: ${error instanceof Error ? error.message : "Unknown error"}`,
          patternId,
        };
      }
    },
  }),

  // ===========================================
  // AUTONOMOUS AGENT TOOLS - Phase 3
  // ===========================================

  /**
   * Tool 22: Get Pending Agent Actions
   * Retrieve actions suggested by the autonomous agent that need approval
   */
  get_pending_agent_actions: tool({
    description: `Get actions suggested by the autonomous AI agent that are pending approval.
Use this to show the user what the agent wants to do and let them approve or reject.
Returns suggested actions like auto-replies, tickets, and alerts.`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The location to get pending actions for"),
    }),
    execute: async (input) => {
      const { locationId } = input;

      try {
        const { getPendingActions } = await import("../autonomous");
        const pendingActions = await getPendingActions(locationId);

        if (pendingActions.length === 0) {
          return {
            success: true,
            actions: [],
            message: "No pending actions from the AI agent.",
          };
        }

        const formattedActions = pendingActions.map((action) => ({
          id: action.id,
          type: action.actionType,
          reasoning: action.reasoning,
          confidence: (action.confidenceScore * 100).toFixed(0) + "%",
          data: action.actionData,
          createdAt: action.createdAt,
        }));

        return {
          success: true,
          actions: formattedActions,
          totalPending: pendingActions.length,
          message: `${pendingActions.length} action${pendingActions.length > 1 ? "s" : ""} pending approval`,
        };
      } catch (error) {
        console.error("[get_pending_agent_actions] Error:", error);
        return {
          success: false,
          actions: [],
          message: `Failed to get pending actions: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 23: Approve Agent Action
   * Approve a suggested action from the autonomous agent
   */
  approve_agent_action: tool({
    description: `Approve an action suggested by the autonomous AI agent.
Once approved, the action will be executed (e.g., reply posted, ticket created).
Use this after reviewing and confirming the suggested action is appropriate.`,
    inputSchema: z.object({
      actionId: z.string().uuid().describe("The action ID to approve"),
      modifications: z
        .record(z.string(), z.unknown())
        .optional()
        .describe("Optional modifications to the action data before executing"),
    }),
    execute: async (input) => {
      const { actionId, modifications } = input;

      try {
        const { approveAction } = await import("../autonomous");
        const approved = await approveAction(actionId, "user", modifications);

        return {
          success: true,
          action: {
            id: approved.id,
            type: approved.actionType,
            status: approved.status,
          },
          message: `Action approved. It will be executed shortly.`,
          requiresApproval: false,
        };
      } catch (error) {
        console.error("[approve_agent_action] Error:", error);
        return {
          success: false,
          message: `Failed to approve action: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 24: Reject Agent Action
   * Reject a suggested action from the autonomous agent
   */
  reject_agent_action: tool({
    description: `Reject an action suggested by the autonomous AI agent.
Use this if the suggested action is not appropriate or wanted.
The agent will learn from rejections to improve future suggestions.`,
    inputSchema: z.object({
      actionId: z.string().uuid().describe("The action ID to reject"),
      reason: z
        .string()
        .optional()
        .describe("Reason for rejection (helps the agent learn)"),
    }),
    execute: async (input) => {
      const { actionId, reason } = input;

      try {
        const { rejectAction } = await import("../autonomous");
        const rejected = await rejectAction(actionId, "user", reason);

        return {
          success: true,
          action: {
            id: rejected.id,
            type: rejected.actionType,
            status: rejected.status,
          },
          message: "Action rejected.",
        };
      } catch (error) {
        console.error("[reject_agent_action] Error:", error);
        return {
          success: false,
          message: `Failed to reject action: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 25: Configure Autonomous Guardrails
   * Set rules for what the autonomous agent can do automatically
   */
  configure_guardrails: tool({
    description: `Configure guardrails for the autonomous AI agent.
Set rules for when actions require approval vs auto-execute.
For example: auto-reply to 5-star reviews, but require approval for negative reviews.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location to configure"),
      actionType: z
        .enum([
          "reply_to_review",
          "create_post",
          "update_hours",
          "create_ticket",
          "send_alert",
          "analyze_reviews",
        ])
        .describe("The action type to configure"),
      ruleType: z
        .enum(["auto_execute", "require_approval", "block"])
        .describe("How to handle this action type"),
      conditions: z
        .object({
          confidenceThreshold: z
            .number()
            .min(0)
            .max(1)
            .optional()
            .describe("Minimum confidence score (0-1)"),
          starRating: z
            .object({
              min: z.number().min(1).max(5).optional(),
              max: z.number().min(1).max(5).optional(),
            })
            .optional()
            .describe("Star rating range"),
          maxPerDay: z.number().optional().describe("Maximum actions per day"),
        })
        .optional()
        .describe("Conditions for applying this rule"),
    }),
    execute: async (input) => {
      const { locationId, actionType, ruleType, conditions } = input;

      try {
        const { agentGuardrails } = await import("@/lib/db/schema");
        const { db } = await import("@/lib/db");
        const { eq, and } = await import("drizzle-orm");

        // Convert conditions to match schema format
        const schemaConditions = conditions
          ? {
              starRating: conditions.starRating,
              confidenceThreshold: conditions.confidenceThreshold,
              maxPerDay: conditions.maxPerDay,
            }
          : {};

        // Check for existing guardrail
        const existing = await db
          .select()
          .from(agentGuardrails)
          .where(
            and(
              eq(agentGuardrails.locationId, locationId),
              eq(agentGuardrails.actionType, actionType),
            ),
          )
          .limit(1);

        if (existing.length > 0) {
          // Update existing
          await db
            .update(agentGuardrails)
            .set({
              ruleType,
              conditions: schemaConditions,
              updatedAt: new Date(),
            })
            .where(eq(agentGuardrails.id, existing[0].id));
        } else {
          // Create new
          await db.insert(agentGuardrails).values({
            locationId,
            actionType,
            ruleType,
            conditions: schemaConditions,
            isActive: true,
          });
        }

        const ruleDescription =
          ruleType === "auto_execute"
            ? "will be executed automatically"
            : ruleType === "block"
              ? "will be blocked"
              : "will require your approval";

        return {
          success: true,
          message: `Guardrail configured: ${actionType} ${ruleDescription}`,
          guardrail: {
            actionType,
            ruleType,
            conditions,
          },
        };
      } catch (error) {
        console.error("[configure_guardrails] Error:", error);
        return {
          success: false,
          message: `Failed to configure guardrail: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 26: Get Detected Anomalies
   * Retrieve anomalies detected by the autonomous agent
   */
  get_detected_anomalies: tool({
    description: `Get anomalies detected by the autonomous AI agent.
Returns unusual patterns like rating drops, review surges, or negative trends.
Helps identify issues before they become serious.`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The location to check for anomalies"),
      days: z
        .number()
        .default(7)
        .optional()
        .describe("Number of days to check"),
    }),
    execute: async (input) => {
      const { locationId, days = 7 } = input;

      try {
        const { anomalyDetections } = await import("@/lib/db/schema");
        const { db } = await import("@/lib/db");
        const { eq, desc } = await import("drizzle-orm");

        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - days);

        const anomalies = await db
          .select()
          .from(anomalyDetections)
          .where(eq(anomalyDetections.locationId, locationId))
          .orderBy(desc(anomalyDetections.detectedAt))
          .limit(20);

        const recentAnomalies = anomalies.filter(
          (a) => a.detectedAt && a.detectedAt >= cutoff,
        );

        if (recentAnomalies.length === 0) {
          return {
            success: true,
            anomalies: [],
            message: `No anomalies detected in the past ${days} days. Your metrics look healthy!`,
          };
        }

        const formatted = recentAnomalies.map((a) => ({
          type: a.anomalyType,
          severity: a.severity,
          description: a.description,
          detected: a.detectedAt,
          values: {
            detected: a.detectedValue,
            expected: a.expectedValue,
          },
        }));

        const highSeverity = recentAnomalies.filter(
          (a) => a.severity === "critical" || a.severity === "warning",
        ).length;

        return {
          success: true,
          anomalies: formatted,
          totalDetected: recentAnomalies.length,
          highSeverityCount: highSeverity,
          message:
            highSeverity > 0
              ? `Detected ${highSeverity} high-priority anomalies that need attention`
              : `Found ${recentAnomalies.length} anomalies, no critical issues`,
        };
      } catch (error) {
        console.error("[get_detected_anomalies] Error:", error);
        return {
          success: false,
          anomalies: [],
          message: `Failed to get anomalies: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 27: Toggle Autonomous Mode
   * Enable or disable the autonomous AI agent for a location
   */
  toggle_autonomous_mode: tool({
    description: `Enable or disable the autonomous AI agent for a location.
When enabled, the agent will monitor reviews, detect anomalies, and suggest actions 24/7.
Returns the current autonomous settings.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location to configure"),
      enabled: z
        .boolean()
        .describe(
          "Whether to enable (true) or disable (false) autonomous mode",
        ),
      settings: z
        .object({
          autoReplyPositive: z
            .boolean()
            .optional()
            .describe("Auto-reply to 4-5 star reviews"),
          autoReplyNegative: z
            .boolean()
            .optional()
            .describe("Auto-reply to 1-2 star reviews"),
          monitorRatings: z
            .boolean()
            .optional()
            .describe("Monitor rating trends"),
          createTickets: z
            .boolean()
            .optional()
            .describe("Auto-create tickets for issues"),
          notifyOnAnomaly: z
            .boolean()
            .optional()
            .describe("Send alerts for anomalies"),
          maxActionsPerDay: z
            .number()
            .optional()
            .describe("Maximum daily actions"),
        })
        .optional()
        .describe("Optional: Configure autonomous settings"),
    }),
    execute: async (input) => {
      const { locationId, enabled, settings } = input;

      try {
        const { locations } = await import("@/lib/db/schema");
        const { db } = await import("@/lib/db");
        const { eq } = await import("drizzle-orm");
        const { DEFAULT_AUTONOMOUS_SETTINGS } = await import("../autonomous");

        // Get current location
        const [location] = await db
          .select()
          .from(locations)
          .where(eq(locations.id, locationId))
          .limit(1);

        if (!location) {
          return {
            success: false,
            message: "Location not found",
          };
        }

        // Merge settings
        const currentSettings =
          (location.autonomousSettings as typeof DEFAULT_AUTONOMOUS_SETTINGS) ||
          DEFAULT_AUTONOMOUS_SETTINGS;
        const newSettings = settings
          ? { ...currentSettings, ...settings }
          : currentSettings;

        // Update location
        await db
          .update(locations)
          .set({
            autonomousEnabled: enabled,
            autonomousSettings: newSettings,
            updatedAt: new Date(),
          })
          .where(eq(locations.id, locationId));

        return {
          success: true,
          enabled,
          settings: newSettings,
          message: enabled
            ? "Autonomous AI agent is now active! It will monitor your business 24/7."
            : "Autonomous AI agent has been disabled.",
        };
      } catch (error) {
        console.error("[toggle_autonomous_mode] Error:", error);
        return {
          success: false,
          message: `Failed to toggle autonomous mode: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  // ===========================================
  // PHASE 4: PREDICTIVE INTELLIGENCE TOOLS
  // ===========================================

  /**
   * Tool 28: Get Predictions
   * Retrieve AI-generated predictions for a location
   */
  get_predictions: tool({
    description: `Get AI-generated predictions for a location's future performance.
Includes predictions for rating changes, review volume trends, and sentiment shifts.
Each prediction includes probability, contributing factors, and suggested preventive actions.`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The location to get predictions for"),
      activeOnly: z
        .boolean()
        .default(true)
        .optional()
        .describe("Only return active predictions"),
    }),
    execute: async (input) => {
      const { locationId } = input;

      try {
        const { getActivePredictions, getRiskAssessment } =
          await import("../predictions");

        const predictions = await getActivePredictions(locationId);
        const riskAssessment = await getRiskAssessment(locationId);

        if (predictions.length === 0) {
          return {
            success: true,
            predictions: [],
            riskAssessment,
            message:
              "No active predictions. Your business metrics look stable!",
          };
        }

        return {
          success: true,
          predictions: predictions.map((p) => ({
            id: p.id,
            type: p.predictionType,
            probability: `${Math.round(p.probability * 100)}%`,
            currentValue: p.currentValue,
            predictedValue: p.predictedValue,
            timeframe: p.timeframe,
            targetDate: p.targetDate,
            factors: p.factors,
            suggestedActions: p.suggestedActions,
          })),
          riskAssessment,
          message: `Found ${predictions.length} prediction(s). Overall risk level: ${riskAssessment.overallRisk}`,
        };
      } catch (error) {
        console.error("[get_predictions] Error:", error);
        return {
          success: false,
          predictions: [],
          message: `Failed to get predictions: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 29: Get Risk Assessment
   * Get overall risk assessment for a location
   */
  get_risk_assessment: tool({
    description: `Get a comprehensive risk assessment for a location.
Analyzes predictions and current metrics to determine overall business health.
Returns risk level, specific risk factors, and actionable recommendations.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location to assess"),
    }),
    execute: async (input) => {
      const { locationId } = input;

      try {
        const { getRiskAssessment } = await import("../predictions");

        const assessment = await getRiskAssessment(locationId);

        const riskEmoji = {
          low: "🟢",
          medium: "🟡",
          high: "🔴",
        };

        return {
          success: true,
          assessment: {
            overallRisk: `${riskEmoji[assessment.overallRisk]} ${assessment.overallRisk.toUpperCase()}`,
            riskFactors: assessment.riskFactors,
            recommendations: assessment.recommendations,
          },
          message: `Risk Level: ${assessment.overallRisk.toUpperCase()}. ${assessment.riskFactors.length} risk factor(s) identified.`,
        };
      } catch (error) {
        console.error("[get_risk_assessment] Error:", error);
        return {
          success: false,
          message: `Failed to get risk assessment: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 30: Dismiss Prediction
   * Dismiss a prediction that's no longer relevant
   */
  dismiss_prediction: tool({
    description: `Dismiss a prediction that you've reviewed or consider no longer relevant.
Use this when you've addressed the predicted issue or want to clear the prediction.`,
    inputSchema: z.object({
      predictionId: z.string().uuid().describe("The prediction ID to dismiss"),
    }),
    execute: async (input) => {
      const { predictionId } = input;

      try {
        const { dismissPrediction } = await import("../predictions");

        await dismissPrediction(predictionId, "user");

        return {
          success: true,
          message: "Prediction dismissed successfully.",
        };
      } catch (error) {
        console.error("[dismiss_prediction] Error:", error);
        return {
          success: false,
          message: `Failed to dismiss prediction: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  // ===========================================
  // PHASE 5: COMPETITIVE INTELLIGENCE TOOLS
  // ===========================================

  /**
   * Tool 31: Search Competitors
   * Search for potential competitors near a location
   */
  search_competitors: tool({
    description: `Search for competitor businesses near your location.
Uses Google Places to find similar businesses in the area.
Returns name, rating, review count, and address for each competitor found.`,
    inputSchema: z.object({
      query: z
        .string()
        .describe("Search query (e.g., 'restaurants', 'dental clinics')"),
      address: z.string().describe("Address to search near"),
      maxResults: z
        .number()
        .default(10)
        .optional()
        .describe("Maximum number of results"),
    }),
    execute: async (input) => {
      const { query, address, maxResults = 10 } = input;

      try {
        const { searchPlacesByText, isGooglePlacesConfigured } =
          await import("../competitive/google-places");

        if (!isGooglePlacesConfigured()) {
          return {
            success: false,
            competitors: [],
            message:
              "Google Places API is not configured. Please add GOOGLE_PLACES_API_KEY to enable competitor search.",
          };
        }

        const results = await searchPlacesByText(`${query} near ${address}`);
        const limitedResults = results.slice(0, maxResults);

        return {
          success: true,
          competitors: limitedResults.map((r) => ({
            name: r.name,
            placeId: r.placeId,
            address: r.address,
            rating: r.rating ?? "N/A",
            reviewCount: r.userRatingsTotal ?? 0,
          })),
          count: limitedResults.length,
          message: `Found ${limitedResults.length} potential competitor(s).`,
        };
      } catch (error) {
        console.error("[search_competitors] Error:", error);
        return {
          success: false,
          competitors: [],
          message: `Failed to search competitors: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 32: Add Competitor
   * Add a business to track as a competitor
   */
  add_competitor: tool({
    description: `Add a competitor to track for a location.
Once added, the system will monitor their ratings, reviews, and changes.
You'll receive alerts about opportunities and threats.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("Your location ID"),
      name: z.string().describe("Competitor's business name"),
      googlePlaceId: z
        .string()
        .optional()
        .describe("Google Place ID for automatic syncing"),
      address: z.string().optional().describe("Competitor's address"),
    }),
    execute: async (input) => {
      const { locationId, name, googlePlaceId, address } = input;

      try {
        const { addCompetitor } = await import("../competitive");

        const competitor = await addCompetitor(locationId, {
          name,
          googlePlaceId,
          address,
        });

        return {
          success: true,
          competitor: {
            id: competitor.id,
            name: competitor.name,
            address: competitor.address,
          },
          message: `Now tracking "${name}" as a competitor. ${googlePlaceId ? "Will sync data automatically." : "Add Google Place ID for automatic updates."}`,
        };
      } catch (error) {
        console.error("[add_competitor] Error:", error);
        return {
          success: false,
          message: `Failed to add competitor: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 33: Get Competitor Analysis
   * Get comprehensive competitive analysis for a location
   */
  get_competitor_analysis: tool({
    description: `Get comprehensive competitive analysis for a location.
Includes competitive position, comparison metrics, and strategic insights.
Shows how you compare to competitors and identifies opportunities.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location to analyze"),
    }),
    execute: async (input) => {
      const { locationId } = input;

      try {
        const {
          getCompetitors,
          getCompetitivePosition,
          getActiveInsights,
          getOpportunities,
          getThreats,
        } = await import("../competitive");

        const competitorList = await getCompetitors(locationId);
        const position = await getCompetitivePosition(locationId);
        const insights = await getActiveInsights(locationId);
        const opportunities = await getOpportunities(locationId);
        const threats = await getThreats(locationId);

        if (competitorList.length === 0) {
          return {
            success: true,
            message:
              "No competitors tracked yet. Use search_competitors and add_competitor to start tracking.",
            competitorCount: 0,
          };
        }

        const positionEmoji = {
          leader: "👑",
          challenger: "⚔️",
          follower: "👥",
          nicher: "🎯",
        };

        return {
          success: true,
          analysis: {
            competitorCount: competitorList.length,
            position: `${positionEmoji[position.position]} ${position.position.toUpperCase()}`,
            yourRating: position.yourRating ?? "N/A",
            avgCompetitorRating: position.avgCompetitorRating.toFixed(2),
            ratingAdvantage:
              position.ratingAdvantage > 0
                ? `+${position.ratingAdvantage.toFixed(2)} (ahead)`
                : `${position.ratingAdvantage.toFixed(2)} (behind)`,
            strengths: position.strengths,
            weaknesses: position.weaknesses,
          },
          competitors: competitorList.map((c) => ({
            name: c.name,
            rating: c.currentRating ?? "N/A",
            reviews: c.currentReviewCount ?? 0,
            lastSync: c.lastSyncAt,
          })),
          insights: insights.slice(0, 3).map((i) => ({
            type: i.insightType,
            title: i.title,
            actions: i.suggestedActions,
          })),
          opportunityCount: opportunities.length,
          threatCount: threats.length,
          message: `Competitive position: ${position.position.toUpperCase()}. ${opportunities.length} opportunity(ies), ${threats.length} threat(s).`,
        };
      } catch (error) {
        console.error("[get_competitor_analysis] Error:", error);
        return {
          success: false,
          message: `Failed to get competitor analysis: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 34: Get Competitive Insights
   * Get AI-generated strategic insights about competitors
   */
  get_competitive_insights: tool({
    description: `Get AI-generated strategic insights about your competitive landscape.
Analyzes competitor data to identify patterns, gaps, and opportunities.
Returns actionable insights with suggested responses.`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The location to get insights for"),
    }),
    execute: async (input) => {
      const { locationId } = input;

      try {
        const { getActiveInsights, getOpportunities, getThreats } =
          await import("../competitive");

        const insights = await getActiveInsights(locationId);
        const opportunities = await getOpportunities(locationId);
        const threats = await getThreats(locationId);

        return {
          success: true,
          insights: insights.map((i) => ({
            type: i.insightType,
            title: i.title,
            description: i.description,
            confidence: `${Math.round((i.confidence ?? 0.7) * 100)}%`,
            suggestedActions: i.suggestedActions,
          })),
          opportunities: opportunities.map((o) => ({
            type: o.changeType,
            description: o.suggestedResponse,
            detectedAt: o.detectedAt,
          })),
          threats: threats.map((t) => ({
            type: t.changeType,
            description: t.suggestedResponse,
            detectedAt: t.detectedAt,
          })),
          message: `${insights.length} insight(s), ${opportunities.length} opportunity(ies), ${threats.length} threat(s) found.`,
        };
      } catch (error) {
        console.error("[get_competitive_insights] Error:", error);
        return {
          success: false,
          message: `Failed to get insights: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  // ===========================================
  // PHASE 6: NOTIFICATION TOOLS
  // ===========================================

  /**
   * Tool 35: Get Notifications
   * Retrieve notifications for the current user
   */
  get_notifications: tool({
    description: `Get notifications for a location.
Returns recent notifications including alerts, opportunities, and important updates.
Use this to show the user what's happening with their business.`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The location to get notifications for"),
      unreadOnly: z
        .boolean()
        .default(false)
        .optional()
        .describe("Only return unread notifications"),
      limit: z
        .number()
        .default(20)
        .optional()
        .describe("Maximum number of notifications to return"),
    }),
    execute: async (input) => {
      const { locationId, unreadOnly = false, limit = 20 } = input;

      try {
        const { getNotifications } = await import("@/lib/notifications");
        const { locations, googleAccounts } = await import("@/lib/db/schema");
        const { db } = await import("@/lib/db");
        const { eq } = await import("drizzle-orm");

        // Get profile ID for the location
        const [result] = await db
          .select({ profileId: googleAccounts.profileId })
          .from(locations)
          .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
          .where(eq(locations.id, locationId))
          .limit(1);

        if (!result?.profileId) {
          return {
            success: false,
            notifications: [],
            message: "Location not found or not associated with a profile.",
          };
        }

        const { notifications: notificationList, unreadCount } =
          await getNotifications(result.profileId, {
            unreadOnly,
            locationId,
            limit,
          });

        if (notificationList.length === 0) {
          return {
            success: true,
            notifications: [],
            unreadCount: 0,
            message: unreadOnly
              ? "No unread notifications."
              : "No notifications yet.",
          };
        }

        const formatted = notificationList.map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          priority: n.priority,
          category: n.category,
          isRead: n.isRead,
          actionUrl: n.actionUrl,
          createdAt: n.createdAt,
        }));

        return {
          success: true,
          notifications: formatted,
          totalCount: notificationList.length,
          unreadCount,
          message:
            unreadCount > 0
              ? `${unreadCount} unread notification(s)`
              : "All notifications read",
        };
      } catch (error) {
        console.error("[get_notifications] Error:", error);
        return {
          success: false,
          notifications: [],
          message: `Failed to get notifications: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 36: Mark Notification Read
   * Mark a notification as read
   */
  mark_notification_read: tool({
    description: `Mark a notification as read.
Use this after the user has seen or acknowledged a notification.`,
    inputSchema: z.object({
      notificationId: z
        .string()
        .uuid()
        .describe("The notification ID to mark as read"),
    }),
    execute: async (input) => {
      const { notificationId } = input;

      try {
        const { markAsRead } = await import("@/lib/notifications");

        await markAsRead(notificationId);

        return {
          success: true,
          message: "Notification marked as read.",
        };
      } catch (error) {
        console.error("[mark_notification_read] Error:", error);
        return {
          success: false,
          message: `Failed to mark notification: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 37: Mark All Notifications Read
   * Mark all notifications as read for a location
   */
  mark_all_notifications_read: tool({
    description: `Mark all notifications as read for a location.
Use this when the user wants to clear all unread notifications.`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The location to mark notifications read for"),
    }),
    execute: async (input) => {
      const { locationId } = input;

      try {
        const { markAllAsRead } = await import("@/lib/notifications");
        const { locations, googleAccounts } = await import("@/lib/db/schema");
        const { db } = await import("@/lib/db");
        const { eq } = await import("drizzle-orm");

        // Get profile ID for the location
        const [result] = await db
          .select({ profileId: googleAccounts.profileId })
          .from(locations)
          .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
          .where(eq(locations.id, locationId))
          .limit(1);

        if (!result?.profileId) {
          return {
            success: false,
            message: "Location not found.",
          };
        }

        await markAllAsRead(result.profileId, locationId);

        return {
          success: true,
          message: "All notifications marked as read.",
        };
      } catch (error) {
        console.error("[mark_all_notifications_read] Error:", error);
        return {
          success: false,
          message: `Failed to mark notifications: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 38: Get Notification Preferences
   * Get notification preferences for a location
   */
  get_notification_preferences: tool({
    description: `Get notification preferences for a location.
Shows current settings for in-app and email notifications, quiet hours, and priorities.`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The location to get preferences for"),
    }),
    execute: async (input) => {
      const { locationId } = input;

      try {
        const { getOrCreatePreferences } = await import("@/lib/notifications");
        const { locations, googleAccounts } = await import("@/lib/db/schema");
        const { db } = await import("@/lib/db");
        const { eq } = await import("drizzle-orm");

        // Get profile ID for the location
        const [result] = await db
          .select({ profileId: googleAccounts.profileId })
          .from(locations)
          .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
          .where(eq(locations.id, locationId))
          .limit(1);

        if (!result?.profileId) {
          return {
            success: false,
            message: "Location not found.",
          };
        }

        const prefs = await getOrCreatePreferences(
          result.profileId,
          locationId,
        );

        return {
          success: true,
          preferences: {
            channels: {
              inApp: prefs.inAppEnabled,
              email: prefs.emailEnabled,
            },
            priorities: {
              urgent: prefs.urgentEnabled,
              important: prefs.importantEnabled,
              opportunity: prefs.opportunityEnabled,
              info: prefs.infoEnabled,
            },
            quietHours: {
              enabled: prefs.quietHoursEnabled,
              start: prefs.quietHoursStart,
              end: prefs.quietHoursEnd,
            },
            dailyDigest: {
              enabled: prefs.dailyDigestEnabled,
              time: prefs.dailyDigestTime,
            },
          },
          message: "Notification preferences retrieved.",
        };
      } catch (error) {
        console.error("[get_notification_preferences] Error:", error);
        return {
          success: false,
          message: `Failed to get preferences: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 39: Update Notification Preferences
   * Update notification preferences for a location
   */
  update_notification_preferences: tool({
    description: `Update notification preferences for a location.
Configure which notifications to receive and how (in-app, email).
Set quiet hours to avoid notifications during specific times.`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The location to update preferences for"),
      inAppEnabled: z
        .boolean()
        .optional()
        .describe("Enable in-app notifications"),
      emailEnabled: z
        .boolean()
        .optional()
        .describe("Enable email notifications"),
      urgentEnabled: z
        .boolean()
        .optional()
        .describe("Receive urgent priority notifications"),
      importantEnabled: z
        .boolean()
        .optional()
        .describe("Receive important priority notifications"),
      opportunityEnabled: z
        .boolean()
        .optional()
        .describe("Receive opportunity notifications"),
      infoEnabled: z
        .boolean()
        .optional()
        .describe("Receive info notifications"),
      quietHoursEnabled: z.boolean().optional().describe("Enable quiet hours"),
      quietHoursStart: z
        .string()
        .optional()
        .describe("Quiet hours start time (HH:MM format, e.g., '22:00')"),
      quietHoursEnd: z
        .string()
        .optional()
        .describe("Quiet hours end time (HH:MM format, e.g., '08:00')"),
      dailyDigestEnabled: z
        .boolean()
        .optional()
        .describe("Enable daily digest email"),
    }),
    execute: async (input) => {
      const { locationId, ...updates } = input;

      try {
        const { updatePreferences } = await import("@/lib/notifications");
        const { locations, googleAccounts } = await import("@/lib/db/schema");
        const { db } = await import("@/lib/db");
        const { eq } = await import("drizzle-orm");

        // Get profile ID for the location
        const [result] = await db
          .select({ profileId: googleAccounts.profileId })
          .from(locations)
          .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
          .where(eq(locations.id, locationId))
          .limit(1);

        if (!result?.profileId) {
          return {
            success: false,
            message: "Location not found.",
          };
        }

        const updated = await updatePreferences(
          result.profileId,
          updates,
          locationId,
        );

        const changes: string[] = [];
        if (updates.inAppEnabled !== undefined)
          changes.push(`In-App: ${updates.inAppEnabled ? "ON" : "OFF"}`);
        if (updates.emailEnabled !== undefined)
          changes.push(`Email: ${updates.emailEnabled ? "ON" : "OFF"}`);
        if (updates.quietHoursEnabled !== undefined)
          changes.push(
            `Quiet Hours: ${updates.quietHoursEnabled ? "ON" : "OFF"}`,
          );
        if (updates.dailyDigestEnabled !== undefined)
          changes.push(
            `Daily Digest: ${updates.dailyDigestEnabled ? "ON" : "OFF"}`,
          );

        return {
          success: true,
          preferences: {
            inApp: updated.inAppEnabled,
            email: updated.emailEnabled,
            quietHours: updated.quietHoursEnabled,
            dailyDigest: updated.dailyDigestEnabled,
          },
          message:
            changes.length > 0
              ? `Preferences updated: ${changes.join(", ")}`
              : "Preferences updated.",
        };
      } catch (error) {
        console.error("[update_notification_preferences] Error:", error);
        return {
          success: false,
          message: `Failed to update preferences: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Audit Profile for SEO & Completeness
   * Analyzes the business profile to identify missing information and SEO opportunities
   */
  audit_profile: tool({
    description: `Audit a Google Business Profile for completeness and SEO optimization.

Returns a comprehensive report covering:
- Missing critical fields (phone, website, hours, description)
- Description quality and keyword optimization
- Category and attribute completeness
- Photo/media coverage
- SEO score and ranking potential

Use this when the user wants to:
- "Audit my profile"
- "What am I missing?"
- "Check my profile SEO"
- "How complete is my profile?"`,
    inputSchema: AuditProfileSchema,
    execute: async (input: z.infer<typeof AuditProfileSchema>) => {
      const { locationId } = input;
      try {
        // Fetch location data with all relevant fields
        const location = await db
          .select({
            id: locations.id,
            locationName: locations.locationName,
            description: locations.description,
            phone: locations.phone,
            websiteUrl: locations.websiteUrl,
            regularHours: locations.regularHours,
            primaryCategory: locations.primaryCategory,
            additionalCategories: locations.additionalCategories,
            address: locations.address,
            averageRating: locations.averageRating,
            totalReviewCount: locations.totalReviewCount,
            logoUrl: locations.logoUrl,
            coverUrl: locations.coverUrl,
            metadata: locations.metadata,
          })
          .from(locations)
          .where(eq(locations.id, locationId))
          .limit(1);

        if (location.length === 0) {
          return {
            success: false,
            locationId,
            message: "Location not found",
          };
        }

        const loc = location[0];
        const issues: string[] = [];
        const warnings: string[] = [];
        const strengths: string[] = [];
        let completenessScore = 0;
        const maxScore = 100;

        // Critical Fields Check (40 points)
        if (!loc.phone) {
          issues.push("❌ Missing phone number - customers can't call you");
        } else {
          completenessScore += 10;
          strengths.push("✅ Phone number provided");
        }

        if (!loc.websiteUrl) {
          issues.push("❌ Missing website URL - losing potential conversions");
        } else {
          completenessScore += 10;
          strengths.push("✅ Website URL provided");
        }

        if (
          !loc.regularHours ||
          Object.keys(loc.regularHours as object).length === 0
        ) {
          issues.push(
            "❌ Missing business hours - Google may mark you as closed",
          );
        } else {
          completenessScore += 10;
          strengths.push("✅ Business hours configured");
        }

        if (!loc.description || loc.description.length < 50) {
          issues.push(
            "❌ Business description is too short or missing - aim for 250-750 characters",
          );
        } else if (loc.description.length < 150) {
          warnings.push(
            "⚠️ Description is too short - expand to 250+ characters for better SEO",
          );
          completenessScore += 5;
        } else {
          completenessScore += 10;
          strengths.push("✅ Good description length");
        }

        // SEO & Category Check (30 points)
        if (!loc.primaryCategory) {
          issues.push(
            "❌ Missing primary category - critical for search visibility",
          );
        } else {
          completenessScore += 15;
          strengths.push(`✅ Primary category set: ${loc.primaryCategory}`);
        }

        const additionalCats = loc.additionalCategories as string[] | null;
        if (!additionalCats || additionalCats.length === 0) {
          warnings.push(
            "⚠️ No additional categories - consider adding 2-3 relevant categories",
          );
        } else if (additionalCats.length >= 2) {
          completenessScore += 15;
          strengths.push(
            `✅ ${additionalCats.length} additional categories configured`,
          );
        } else {
          completenessScore += 10;
          warnings.push("⚠️ Add 1-2 more categories for broader visibility");
        }

        // Visual Content (20 points)
        if (!loc.logoUrl) {
          warnings.push(
            "⚠️ Missing logo - adds credibility and brand recognition",
          );
        } else {
          completenessScore += 10;
          strengths.push("✅ Logo uploaded");
        }

        if (!loc.coverUrl) {
          warnings.push(
            "⚠️ Missing cover photo - helps attract attention in search",
          );
        } else {
          completenessScore += 10;
          strengths.push("✅ Cover photo uploaded");
        }

        // Reviews & Reputation (10 points)
        const reviewCount = loc.totalReviewCount || 0;
        if (reviewCount === 0) {
          warnings.push(
            "⚠️ No reviews yet - encourage customers to leave reviews",
          );
        } else if (reviewCount < 10) {
          completenessScore += 5;
          warnings.push(
            `⚠️ Only ${reviewCount} reviews - aim for 25+ for credibility`,
          );
        } else {
          completenessScore += 10;
          strengths.push(
            `✅ ${reviewCount} reviews with ${loc.averageRating || "N/A"} ⭐ rating`,
          );
        }

        // Generate SEO-specific recommendations
        const seoRecommendations: string[] = [];

        if (loc.description && loc.description.length > 0) {
          // Check for keyword optimization
          const hasLocation = loc.address
            ? Object.values(loc.address as object).some(
                (val) => String(val).length > 0,
              )
            : false;
          if (!hasLocation) {
            seoRecommendations.push(
              "💡 Include your city/neighborhood in the description for local SEO",
            );
          }

          // Check for services/products mention
          const hasServices =
            loc.description.toLowerCase().includes("service") ||
            loc.description.toLowerCase().includes("product") ||
            loc.description.toLowerCase().includes("offer");
          if (!hasServices) {
            seoRecommendations.push(
              "💡 Mention specific services or products you offer",
            );
          }

          // Check for call-to-action
          const hasCTA =
            loc.description.toLowerCase().includes("call") ||
            loc.description.toLowerCase().includes("visit") ||
            loc.description.toLowerCase().includes("book") ||
            loc.description.toLowerCase().includes("order");
          if (!hasCTA) {
            seoRecommendations.push(
              "💡 Add a call-to-action (e.g., 'Call today', 'Visit us')",
            );
          }
        }

        // Generate priority action items
        const priorityActions: string[] = [];
        if (issues.length > 0) {
          priorityActions.push(
            "🔴 HIGH PRIORITY: Fix critical issues first",
            ...issues.slice(0, 3),
          );
        }
        if (warnings.length > 0 && priorityActions.length < 5) {
          priorityActions.push(
            "🟡 MEDIUM PRIORITY: Address warnings next",
            ...warnings.slice(0, 2),
          );
        }
        if (seoRecommendations.length > 0 && priorityActions.length < 7) {
          priorityActions.push(
            "🟢 SEO OPTIMIZATION: Enhance for better ranking",
            ...seoRecommendations.slice(0, 2),
          );
        }

        return {
          success: true,
          locationId,
          locationName: loc.locationName,
          completenessScore,
          maxScore,
          percentage: Math.round((completenessScore / maxScore) * 100),
          summary:
            completenessScore >= 80
              ? "🎉 Excellent! Your profile is well-optimized."
              : completenessScore >= 60
                ? "👍 Good progress! A few improvements will help."
                : completenessScore >= 40
                  ? "⚠️ Needs attention - several fields are missing."
                  : "❌ Critical: Your profile needs significant work.",
          criticalIssues: issues,
          warnings,
          strengths,
          seoRecommendations,
          priorityActions,
          nextSteps:
            issues.length > 0
              ? "Start by adding missing critical information (phone, website, hours, description)."
              : warnings.length > 0
                ? "Focus on filling optional fields and optimizing for SEO."
                : "Keep your profile updated with fresh photos and respond to reviews regularly!",
        };
      } catch (error) {
        console.error("[audit_profile] Error:", error);
        return {
          success: false,
          locationId,
          message: `Failed to audit profile: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Get Profile Data
   * Fetches the current profile data for review and optimization
   */
  get_profile_data: tool({
    description: `Get the current profile information for a location.

Returns all profile data including:
- Business name and description
- Contact information (phone, website)
- Categories and attributes
- Business hours
- Address and service area

Use this when the user wants to:
- "Show me my current profile"
- "What does my profile look like?"
- "Review my business information"
- Before suggesting optimizations to understand current state`,
    inputSchema: z.object({
      locationId: z
        .string()
        .uuid()
        .describe("The UUID of the location to fetch profile data for"),
    }),
    execute: async (input: { locationId: string }) => {
      const { locationId } = input;
      try {
        const location = await db
          .select({
            id: locations.id,
            locationName: locations.locationName,
            description: locations.description,
            phone: locations.phone,
            websiteUrl: locations.websiteUrl,
            regularHours: locations.regularHours,
            specialHours: locations.specialHours,
            primaryCategory: locations.primaryCategory,
            additionalCategories: locations.additionalCategories,
            address: locations.address,
            serviceArea: locations.serviceArea,
            averageRating: locations.averageRating,
            totalReviewCount: locations.totalReviewCount,
            logoUrl: locations.logoUrl,
            coverUrl: locations.coverUrl,
            socialProfiles: locations.socialProfiles,
            metadata: locations.metadata,
          })
          .from(locations)
          .where(eq(locations.id, locationId))
          .limit(1);

        if (location.length === 0) {
          return {
            success: false,
            locationId,
            message: "Location not found",
          };
        }

        const loc = location[0];

        // Format the data for easy reading
        return {
          success: true,
          locationId,
          profile: {
            basicInfo: {
              name: loc.locationName,
              description: loc.description || "Not set",
              descriptionLength: loc.description?.length || 0,
              phone: loc.phone || "Not set",
              website: loc.websiteUrl || "Not set",
            },
            categories: {
              primary: loc.primaryCategory || "Not set",
              additional: (loc.additionalCategories as string[]) || [],
            },
            location: {
              address: loc.address || "Not set",
              serviceArea: loc.serviceArea || "Not set",
            },
            hours: {
              regular: loc.regularHours || "Not set",
              special: loc.specialHours || "Not set",
            },
            media: {
              logo: loc.logoUrl ? "Set" : "Not set",
              cover: loc.coverUrl ? "Set" : "Not set",
            },
            reputation: {
              averageRating: loc.averageRating || "N/A",
              totalReviews: loc.totalReviewCount || 0,
            },
            socialProfiles: loc.socialProfiles || {},
            metadata: loc.metadata || {},
          },
          message: `Profile data retrieved for "${loc.locationName}"`,
        };
      } catch (error) {
        console.error("[get_profile_data] Error:", error);
        return {
          success: false,
          locationId,
          message: `Failed to fetch profile data: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  // ==========================================================================
  // ADVANCED AI TOOLS - Using SQL Functions for Better Analysis
  // ==========================================================================

  /**
   * Tool: Hybrid Search Reviews
   * Combines keyword search + semantic search for best results
   */
  hybrid_search_reviews: tool({
    description: `Search reviews using both keyword matching AND semantic similarity.
This is the BEST way to search reviews - it finds matches even if exact words aren't used.
Use this for questions like:
- "What do customers complain about?"
- "Find reviews mentioning wait times"
- "Are there complaints about pricing?"
- "What do people love about our service?"`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location to search in"),
      query: z.string().min(2).describe("What to search for"),
      limit: z.number().min(1).max(30).default(10).describe("Max results"),
    }),
    execute: async (input) => {
      const { locationId, query, limit } = input;

      try {
        const result = await hybridSearchReviewsAction({
          locationId,
          query,
          limit,
          fullTextWeight: 0.4,
          semanticWeight: 0.6,
          useCache: true,
        });

        if (!result.success || !result.data) {
          return {
            success: false,
            message: result.error || "Search failed",
            results: [],
          };
        }

        return {
          success: true,
          message: `Found ${result.data.results.length} reviews matching "${query}"`,
          searchType: result.data.searchType,
          results: result.data.results.map((r) => ({
            id: r.id,
            reviewer: r.reviewerName,
            rating: r.starRating,
            comment: r.comment,
            date: r.reviewDate,
            relevanceScore: Math.round(r.score * 100),
          })),
        };
      } catch (error) {
        console.error("[hybrid_search_reviews] Error:", error);
        return {
          success: false,
          message: `Search failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          results: [],
        };
      }
    },
  }),

  /**
   * Tool: Get Sentiment Overview
   * Aggregate sentiment analysis across all reviews
   */
  get_sentiment_overview: tool({
    description: `Get overall sentiment analysis for a location's reviews.
Returns counts of positive, negative, neutral reviews and average sentiment score.
Use this when asked about overall customer satisfaction or review sentiment.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location to analyze"),
      daysBack: z
        .number()
        .min(7)
        .max(365)
        .default(30)
        .describe("Number of days to analyze"),
    }),
    execute: async (input) => {
      const { locationId, daysBack } = input;

      try {
        const result = await getSentimentSummaryAction({
          locationId,
          daysBack,
        });

        if (!result.success || !result.data) {
          return {
            success: false,
            message: result.error || "Failed to get sentiment",
            sentiment: null,
          };
        }

        const data = result.data;
        const total =
          data.positiveCount + data.negativeCount + data.neutralCount;
        const positivePercent =
          total > 0 ? Math.round((data.positiveCount / total) * 100) : 0;

        return {
          success: true,
          message: `Analyzed ${total} reviews from the last ${daysBack} days`,
          sentiment: {
            positive: data.positiveCount,
            negative: data.negativeCount,
            neutral: data.neutralCount,
            total,
            positivePercent,
            averageScore:
              data.avgSentiment !== null
                ? Math.round(data.avgSentiment * 100) / 100
                : 0,
            interpretation:
              positivePercent >= 70
                ? "Excellent - customers are very happy!"
                : positivePercent >= 50
                  ? "Good - mostly positive with room for improvement"
                  : "Needs attention - many negative reviews",
          },
        };
      } catch (error) {
        console.error("[get_sentiment_overview] Error:", error);
        return {
          success: false,
          message: `Analysis failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          sentiment: null,
        };
      }
    },
  }),

  /**
   * Tool: Detect Rating Anomalies
   * Find unusual patterns in ratings (sudden drops or spikes)
   */
  detect_anomalies: tool({
    description: `Detect unusual patterns in ratings - sudden drops, spikes, or changes.
Use this when asked:
- "Why did my rating drop?"
- "Are there any problems with my reviews?"
- "What's happening with my ratings?"
- "Any unusual review patterns?"`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location to analyze"),
      sensitivity: z
        .number()
        .min(0.5)
        .max(2)
        .default(1.5)
        .describe("How sensitive to anomalies (higher = more sensitive)"),
    }),
    execute: async (input) => {
      const { locationId, sensitivity } = input;

      try {
        const result = await detectRatingAnomaliesAction({
          locationId,
          sensitivity,
        });

        if (!result.success || !result.data) {
          return {
            success: false,
            message: result.error || "Detection failed",
            anomalies: [],
          };
        }

        const anomalies = result.data;

        if (anomalies.length === 0) {
          return {
            success: true,
            message: "No anomalies detected - ratings are stable",
            anomalies: [],
            status: "healthy",
          };
        }

        return {
          success: true,
          message: `Found ${anomalies.length} anomalies in rating patterns`,
          status: anomalies.some((a) => a.severity === "critical")
            ? "critical"
            : "warning",
          anomalies: anomalies.map((a) => ({
            date: a.anomalyDate,
            type: a.anomalyType,
            severity: a.severity,
            dailyRating: a.dailyRating,
            expectedRating: a.expectedRating,
            deviation: a.deviation,
            description:
              a.anomalyType === "rating_drop"
                ? `Rating dropped to ${a.dailyRating?.toFixed(1)} (expected ${a.expectedRating?.toFixed(1)})`
                : `Rating spiked to ${a.dailyRating?.toFixed(1)} (expected ${a.expectedRating?.toFixed(1)})`,
          })),
        };
      } catch (error) {
        console.error("[detect_anomalies] Error:", error);
        return {
          success: false,
          message: `Detection failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          anomalies: [],
        };
      }
    },
  }),

  /**
   * Tool: Find Similar Reviews
   * Find reviews that are similar to a specific review
   */
  find_similar_reviews: tool({
    description: `Find reviews that are similar to a specific review.
Useful for:
- Finding patterns in complaints
- Detecting potential duplicate/fake reviews
- Understanding recurring themes`,
    inputSchema: z.object({
      reviewId: z
        .string()
        .uuid()
        .describe("The review to find similar ones to"),
      threshold: z
        .number()
        .min(0.5)
        .max(1)
        .default(0.8)
        .describe("Similarity threshold (0.8 = 80% similar)"),
      limit: z
        .number()
        .min(1)
        .max(20)
        .default(5)
        .describe("Max similar reviews to find"),
    }),
    execute: async (input) => {
      const { reviewId, threshold, limit } = input;

      try {
        const result = await findSimilarReviewsAction({
          reviewId,
          threshold,
          limit,
        });

        if (!result.success || !result.data) {
          return {
            success: false,
            message: result.error || "Search failed",
            similarReviews: [],
          };
        }

        const similar = result.data.similarReviews;

        if (similar.length === 0) {
          return {
            success: true,
            message: "No similar reviews found - this review is unique",
            similarReviews: [],
          };
        }

        return {
          success: true,
          message: `Found ${similar.length} similar reviews`,
          similarReviews: similar.map((r) => ({
            id: r.id,
            reviewer: r.reviewerName,
            rating: r.starRating,
            comment: r.comment,
            similarity: Math.round(r.similarity * 100),
          })),
          insight:
            similar.length >= 3
              ? "Multiple similar reviews detected - this might indicate a recurring issue or pattern"
              : "A few similar reviews found",
        };
      } catch (error) {
        console.error("[find_similar_reviews] Error:", error);
        return {
          success: false,
          message: `Search failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          similarReviews: [],
        };
      }
    },
  }),

  /**
   * Tool: Detect Duplicate Reviews
   * Find potential duplicate or spam reviews
   */
  detect_duplicate_reviews: tool({
    description: `Find potential duplicate or spam reviews.
Use when concerned about fake reviews or spam.
Returns pairs of highly similar reviews that might be duplicates.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location to check"),
      threshold: z
        .number()
        .min(0.8)
        .max(1)
        .default(0.9)
        .describe("Similarity threshold (0.9 = very similar)"),
    }),
    execute: async (input) => {
      const { locationId, threshold } = input;

      try {
        const result = await findDuplicateReviewsAction({
          locationId,
          threshold,
          limit: 20,
        });

        if (!result.success || !result.data) {
          return {
            success: false,
            message: result.error || "Detection failed",
            duplicates: [],
          };
        }

        const duplicates = result.data.duplicatePairs;

        if (duplicates.length === 0) {
          return {
            success: true,
            message:
              "No duplicate reviews detected - all reviews appear genuine",
            duplicates: [],
            status: "clean",
          };
        }

        return {
          success: true,
          message: `Found ${duplicates.length} potential duplicate pairs`,
          status: duplicates.length > 3 ? "warning" : "info",
          duplicates: duplicates.map((d) => ({
            review1: {
              id: d.review1.id,
              text: d.review1.text.substring(0, 100) + "...",
            },
            review2: {
              id: d.review2.id,
              text: d.review2.text.substring(0, 100) + "...",
            },
            similarity: Math.round(d.similarity * 100),
          })),
          recommendation:
            duplicates.length > 3
              ? "Multiple duplicates found - consider reporting suspicious reviews to Google"
              : "A few similar reviews found - likely coincidental",
        };
      } catch (error) {
        console.error("[detect_duplicate_reviews] Error:", error);
        return {
          success: false,
          message: `Detection failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          duplicates: [],
        };
      }
    },
  }),

  /**
   * Tool: Cluster Reviews by Topic
   * Group reviews into topics/themes
   */
  cluster_reviews_by_topic: tool({
    description: `Group reviews into topics/themes automatically.
Great for understanding what customers talk about most.
Use when asked about common themes, topics, or categories in reviews.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location to analyze"),
      minClusterSize: z
        .number()
        .min(2)
        .max(10)
        .default(3)
        .describe("Minimum reviews per topic"),
    }),
    execute: async (input) => {
      const { locationId, minClusterSize } = input;

      try {
        const result = await clusterReviewsAction({
          locationId,
          threshold: 0.75,
          minClusterSize,
        });

        if (!result.success || !result.data) {
          return {
            success: false,
            message: result.error || "Clustering failed",
            topics: [],
          };
        }

        const clusters = result.data.clusters;

        if (clusters.length === 0) {
          return {
            success: true,
            message: "Not enough reviews to identify distinct topics",
            topics: [],
          };
        }

        return {
          success: true,
          message: `Identified ${clusters.length} main topics in reviews`,
          topics: clusters.map((c) => ({
            topic: c.topic,
            reviewCount: c.reviews.length,
            averageRating:
              Math.round(
                (c.reviews.reduce((sum, r) => sum + r.starRating, 0) /
                  c.reviews.length) *
                  10,
              ) / 10,
            sampleReviews: c.reviews
              .slice(0, 2)
              .map((r) => r.text.substring(0, 80) + "..."),
          })),
          insight: `Top topic: "${clusters[0]?.topic}" with ${clusters[0]?.reviews.length} reviews`,
        };
      } catch (error) {
        console.error("[cluster_reviews_by_topic] Error:", error);
        return {
          success: false,
          message: `Clustering failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          topics: [],
        };
      }
    },
  }),

  /**
   * Tool: Get AI Insights
   * Comprehensive AI-powered insights about the business
   */
  get_ai_insights: tool({
    description: `Get comprehensive AI-powered insights about the business.
Includes sentiment summary, anomalies, top issues, and recommendations.
Use this for a complete overview or when asked "how is my business doing?"`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location to analyze"),
    }),
    execute: async (input) => {
      const { locationId } = input;

      try {
        const result = await getLocationInsightsAction({ locationId });

        if (!result.success || !result.data) {
          return {
            success: false,
            message: result.error || "Failed to get insights",
            insights: null,
          };
        }

        const data = result.data;

        return {
          success: true,
          message: "AI insights generated successfully",
          insights: {
            sentiment: data.sentimentSummary
              ? {
                  positive: data.sentimentSummary.positiveCount,
                  negative: data.sentimentSummary.negativeCount,
                  neutral: data.sentimentSummary.neutralCount,
                  score: data.sentimentSummary.avgSentiment,
                }
              : null,
            anomalies:
              data.ratingAnomalies?.map((a) => ({
                type: a.anomalyType,
                severity: a.severity,
                date: a.anomalyDate,
              })) || [],
            topIssues:
              data.topIssues?.map((i) => ({
                category: i.issueCategory,
                count: i.occurrenceCount,
                avgRating: i.avgStarRating,
              })) || [],
            hasProblems:
              (data.ratingAnomalies?.length || 0) > 0 ||
              (data.sentimentSummary?.negativeCount || 0) > 5,
            summary: data.ratingAnomalies?.length
              ? `Warning: ${data.ratingAnomalies.length} rating anomalies detected`
              : data.sentimentSummary?.positiveCount >
                  data.sentimentSummary?.negativeCount
                ? "Business is performing well overall"
                : "There are some areas that need attention",
          },
        };
      } catch (error) {
        console.error("[get_ai_insights] Error:", error);
        return {
          success: false,
          message: `Failed to get insights: ${error instanceof Error ? error.message : "Unknown error"}`,
          insights: null,
        };
      }
    },
  }),

  /**
   * Tool: Get Top Issues
   * Get the most common issues/complaints from reviews
   */
  get_top_issues: tool({
    description: `Get the most common issues and complaints from reviews.
Ranked by frequency. Use when asked about problems, complaints, or areas to improve.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location to analyze"),
      maxIssues: z
        .number()
        .min(3)
        .max(20)
        .default(10)
        .describe("Number of top issues to return"),
    }),
    execute: async (input) => {
      const { locationId, maxIssues } = input;

      try {
        const result = await getTopIssuesAction({
          locationId,
          maxIssues,
          daysBack: 30,
        });

        if (!result.success || !result.data) {
          return {
            success: false,
            message: result.error || "Failed to get issues",
            issues: [],
          };
        }

        const issues = result.data;

        if (issues.length === 0) {
          return {
            success: true,
            message: "No significant issues found in reviews",
            issues: [],
            status: "excellent",
          };
        }

        return {
          success: true,
          message: `Found ${issues.length} issue categories`,
          issues: issues.map((i, idx) => ({
            rank: idx + 1,
            category: i.issueCategory,
            mentions: i.occurrenceCount,
            averageRating: i.avgStarRating,
            priority:
              i.occurrenceCount >= 5
                ? "high"
                : i.occurrenceCount >= 3
                  ? "medium"
                  : "low",
          })),
          topIssue: issues[0]
            ? `Most common: "${issues[0].issueCategory}" (${issues[0].occurrenceCount} mentions)`
            : null,
        };
      } catch (error) {
        console.error("[get_top_issues] Error:", error);
        return {
          success: false,
          message: `Failed to get issues: ${error instanceof Error ? error.message : "Unknown error"}`,
          issues: [],
        };
      }
    },
  }),
};

// Helper functions for analyze_review_patterns
function extractKeywords(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 3);

  const frequency = new Map<string, number>();
  words.forEach((w) => frequency.set(w, (frequency.get(w) || 0) + 1));

  return Array.from(frequency.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([word]) => word);
}

// Helper function for get_business_insights - returns keywords with counts
function extractKeywordsWithCount(
  text: string,
): { word: string; count: number }[] {
  // Common stop words to filter out
  const stopWords = new Set([
    "the",
    "and",
    "for",
    "was",
    "were",
    "are",
    "been",
    "being",
    "have",
    "has",
    "had",
    "this",
    "that",
    "with",
    "from",
    "they",
    "will",
    "would",
    "could",
    "should",
    "very",
    "really",
    "just",
    "about",
    "there",
    "their",
    "what",
    "when",
    "where",
    "which",
    "while",
    "also",
    "here",
    "more",
    "some",
    "such",
    "than",
    "then",
    "these",
    "those",
    "only",
    "other",
    "into",
    "over",
    "after",
    "before",
    "place",
    "time",
    "good",
    "great",
    "nice",
    "best",
    "ever",
    "come",
    "came",
    "went",
    "going",
    "make",
    "made",
    "like",
    "love",
    "back",
    "well",
    "even",
  ]);

  const words = text
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 3 && !stopWords.has(w));

  const frequency = new Map<string, number>();
  words.forEach((w) => frequency.set(w, (frequency.get(w) || 0) + 1));

  return Array.from(frequency.entries())
    .filter(([, count]) => count >= 2) // Only keywords mentioned at least twice
    .sort((a, b) => b[1] - a[1])
    .map(([word, count]) => ({ word, count }));
}

function generatePatternInsights(
  issues: string[],
  strengths: string[],
): string[] {
  const insights: string[] = [];

  if (issues.length > 0) {
    insights.push(
      `⚠️ Recurring issue: "${issues[0]}" mentioned frequently in negative reviews`,
    );
  }

  if (strengths.length > 0) {
    insights.push(
      `✅ Customers love: "${strengths[0]}" - highlight this in marketing`,
    );
  }

  return insights;
}

// Export tool names as a type for use in frontend type guards
export type AgentToolName = keyof typeof agentTools;

// Export RegularHours type for use elsewhere
export type { RegularHours };
