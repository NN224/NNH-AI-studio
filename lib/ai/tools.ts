// lib/ai/tools.ts
import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import { reviews, locations, knowledgeBase, businessDna } from "@/lib/db/schema";
import { eq, desc, sql, and, isNotNull, gte } from "drizzle-orm";
import { generateEmbedding } from "./adapter";
import { GoogleGenerativeAI } from "@google/generative-ai";

// ==================== ZOD SCHEMAS ====================

const GetRecentReviewsSchema = z.object({
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to fetch reviews for"),
});


const GetBusinessStatsSchema = z.object({
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to analyze"),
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
      "Array of time periods when the business is open. Each period defines opening and closing day/time."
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
        "Business description text. Should be compelling and include relevant keywords for SEO."
      ),
    regularHours: RegularHoursSchema.optional().describe(
      "Regular business hours. Provide an array of periods with open/close days and times."
    ),
    websiteUrl: z
      .string()
      .url("Must be a valid URL")
      .optional()
      .describe("The business website URL (must be a valid URL)"),
  })
  .refine(
    (data) => {
      // At least one field besides locationId must be provided
      return (
        data.description !== undefined ||
        data.regularHours !== undefined ||
        data.websiteUrl !== undefined
      );
    },
    {
      message:
        "At least one field (description, regularHours, or websiteUrl) must be provided for update",
    }
  );

/**
 * Schema for semantic search on reviews
 */
const SearchReviewsSemanticallySchema = z.object({
  query: z
    .string()
    .min(3, "Query must be at least 3 characters")
    .max(500, "Query must be 500 characters or less")
    .describe(
      "The search query to find semantically similar reviews. For example: 'complaints about waiting time', 'positive feedback about food quality', 'issues with pricing'."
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
      "Minimum similarity threshold (0-1, default: 0.5). Higher values return more relevant but fewer results."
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

export interface UpdateLocationInfoResult {
  success: boolean;
  locationId: string;
  updatedFields: string[];
  message: string;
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
      input: GetRecentReviewsInput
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
   * Tool 2: Generate Reply with DNA
   * Generates a professional reply using Business DNA settings
   */
  generate_reply_with_dna: tool({
    description: `Generate a professional reply to a review using Business DNA.
This tool creates replies that match the business's voice, tone, and rules.
Use this when the user wants to reply to a review.`,
    inputSchema: z.object({
      reviewId: z.string().uuid().describe("The review ID to reply to"),
      includeDiscount: z.boolean().optional().describe("Whether to offer a discount"),
      customTone: z.enum(["friendly", "formal", "witty", "casual", "empathetic"]).optional().describe("Override the default DNA tone")
    }),
    execute: async (input) => {
      const { reviewId, includeDiscount, customTone } = input;
      const startTime = Date.now();

      // Get review with location and DNA
      const review = await db.query.reviews.findFirst({
        where: eq(reviews.id, reviewId),
        with: {
          location: {
            with: {
              businessDna: true
            }
          }
        }
      });

      if (!review) {
        return {
          success: false,
          error: "Review not found"
        };
      }

      const dna = review.location?.businessDna;
      if (!dna) {
        return {
          success: false,
          error: "Business DNA not configured"
        };
      }

      // Build prompt using DNA
      const tone = customTone || dna.voiceTone;
      const useEmojis = dna.useEmojis;
      const businessType = dna.businessType;
      const keyServices = (dna.keyServices as string[]) || [];
      const neverMention = (dna.neverMention as string[]) || [];
      const allowDiscount = includeDiscount && dna.allowDiscountOffers;

      const prompt = `Generate a professional reply to this Google review.

Business Context:
- Type: ${businessType}
- Key Services: ${keyServices.join(", ")}
- Voice Tone: ${tone}
- Use Emojis: ${useEmojis}
- Never Mention: ${neverMention.join(", ")}

Review (${review.starRating} stars):
"${review.comment}"

Requirements:
1. Use ${tone} tone
2. ${useEmojis ? "Include appropriate emojis" : "No emojis"}
3. Address customer's concerns
4. Mention relevant services naturally
5. ${allowDiscount ? "Include a 10-15% discount offer" : "No discount offer"}
6. Keep it under 200 words
7. Never mention: ${neverMention.join(", ")}

Generate the reply:`;

      // Generate using Gemini
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });
      const result = await model.generateContent(prompt);
      const replyText = result.response.text().trim();

      // Track tool execution
      try {
        const { trackInteractionAction } = await import("@/app/actions/analytics");
        await trackInteractionAction({
          chatId: "", // Will be set by the agent interface
          locationId: review.locationId,
          interactionType: "tool_execution",
          responseTime: Date.now() - startTime,
          toolCallsUsed: ["generate_reply_with_dna"],
          knowledgeBaseEntries: [], // TODO: Track which KB entries were used
        });
      } catch (error) {
        console.error("Failed to track tool execution:", error);
      }

      return {
        success: true,
        reviewId,
        replyText,
        usedDNA: {
          tone,
          emojis: useEmojis,
          discount: allowDiscount
        },
        requiresApproval: true,
        message: "Reply generated successfully. Review and approve to post."
      };
    }
  }),

  /**
   * Tool 3: Get Business Stats
   * Retrieves high-level statistics for a location.
   */
  get_business_stats: tool({
    description: "Get high-level statistics for a location.",
    inputSchema: GetBusinessStatsSchema,
    execute: async (
      input: GetBusinessStatsInput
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
   * Tool 4: Update Location Info
   * Updates location information such as description, business hours, or website URL.
   * Changes are saved to the database and will be synchronized with Google in the background.
   */
  update_location_info: tool({
    description: `Update location information in the database. You can update the business description, regular hours, or website URL.
Changes are saved locally first and will be synchronized with Google Business Profile in the background.
Use this tool when the user wants to modify their business information.`,
    inputSchema: UpdateLocationInfoSchema,
    execute: async (
      input: UpdateLocationInfoInput
    ): Promise<UpdateLocationInfoResult> => {
      const { locationId, description, regularHours, websiteUrl } = input;

      // Build the update object with only provided fields
      const updateData: {
        description?: string;
        regularHours?: RegularHours;
        websiteUrl?: string;
        updatedAt: Date;
      } = {
        updatedAt: new Date(),
      };

      const updatedFields: string[] = [];

      if (description !== undefined) {
        updateData.description = description;
        updatedFields.push("description");
      }

      if (regularHours !== undefined) {
        updateData.regularHours = regularHours;
        updatedFields.push("regularHours");
      }

      if (websiteUrl !== undefined) {
        updateData.websiteUrl = websiteUrl;
        updatedFields.push("websiteUrl");
      }

      // Verify location exists before updating
      const existingLocation = await db
        .select({ id: locations.id, locationName: locations.locationName })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);

      if (existingLocation.length === 0) {
        return {
          success: false,
          locationId,
          updatedFields: [],
          message: `Location with ID ${locationId} not found.`,
        };
      }

      // Perform the update
      await db
        .update(locations)
        .set(updateData)
        .where(eq(locations.id, locationId));

      return {
        success: true,
        locationId,
        updatedFields,
        message: `Database updated successfully for "${existingLocation[0].locationName}". The following fields were updated: ${updatedFields.join(", ")}. Synchronization with Google Business Profile will happen in the background.`,
      };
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
      input: SearchReviewsSemanticallyInput
    ): Promise<SearchReviewsSemanticallyResult> => {
      const {
        query,
        locationId,
        limit = 10,
        minSimilarity = 0.5,
      } = input;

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
              sql`1 - (${reviews.embedding} <=> ${`[${queryEmbedding.join(",")}]`}::vector) > ${minSimilarity}`
            )
          )
          .orderBy(
            // Order by cosine distance (ascending = most similar first)
            sql`${reviews.embedding} <=> ${`[${queryEmbedding.join(",")}]`}::vector`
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
      input: GetActivitySummaryInput
    ): Promise<ActivitySummaryResult> => {
      const { locationId } = input;

      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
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
            sql`${reviews.reviewDate} >= ${todayStart.toISOString()}`
          )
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
            sql`${reviews.reviewDate} >= ${weekAgo.toISOString()}`
          )
        );

      // Get pending replies count
      const pendingReplies = await db
        .select({ count: sql<number>`count(*)` })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, locationId),
            eq(reviews.isReplied, false)
          )
        );

      const totalReviews = Number(overallStats[0]?.count || 0);
      const averageRating = Math.round(Number(overallStats[0]?.avgRating || 0) * 10) / 10;
      const newToday = Number(todayReviews[0]?.count || 0);
      const newThisWeek = Number(weekReviews[0]?.count || 0);
      const recentPositive = Number(weekReviews[0]?.positive || 0);
      const recentNegative = Number(weekReviews[0]?.negative || 0);
      const pending = Number(pendingReplies[0]?.count || 0);

      // Generate smart insights
      const insights: string[] = [];

      if (newToday > 0) {
        insights.push(`📬 ${newToday} new review${newToday > 1 ? "s" : ""} today!`);
      }

      if (recentNegative > 0) {
        insights.push(`⚠️ ${recentNegative} negative review${recentNegative > 1 ? "s" : ""} this week need attention`);
      }

      if (pending > 0) {
        insights.push(`💬 ${pending} review${pending > 1 ? "s" : ""} waiting for your reply`);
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

      const greeting = newToday > 0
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
      input: GetUrgentAlertsInput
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
            sql`${reviews.reviewDate} >= ${twoDaysAgo.toISOString()}`
          )
        )
        .orderBy(desc(reviews.reviewDate))
        .limit(5);

      for (const review of negativeReviews) {
        const hoursAgo = Math.round(
          (now.getTime() - new Date(review.reviewDate).getTime()) / (1000 * 60 * 60)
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
            sql`${reviews.reviewDate} >= ${twoDaysAgo.toISOString()}`
          )
        )
        .orderBy(desc(reviews.reviewDate))
        .limit(5);

      for (const review of unrepliedOld) {
        const hoursAgo = Math.round(
          (now.getTime() - new Date(review.reviewDate).getTime()) / (1000 * 60 * 60)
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
      input: GetPendingActionsInput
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
          and(
            eq(reviews.locationId, locationId),
            eq(reviews.isReplied, false)
          )
        )
        .orderBy(desc(reviews.reviewDate))
        .limit(20);

      const actions: PendingAction[] = unreplied.map((review) => {
        const daysSince = Math.round(
          (now.getTime() - new Date(review.reviewDate).getTime()) / (1000 * 60 * 60 * 24)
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
   * Tool 9: Reply to Review
   * Posts a reply to Google Business Profile (requires approval)
   */
  reply_to_review: tool({
    description: `Post a reply to a Google review. This action requires user approval.
Use this after generating a reply with generate_reply_with_dna.`,
    inputSchema: z.object({
      reviewId: z.string().uuid().describe("The review ID"),
      replyText: z.string().describe("The reply text to post")
    }),
    execute: async (input) => {
      const { reviewId, replyText } = input;

      // This tool returns approval request
      // Actual posting happens after user approves
      return {
        success: true,
        requiresApproval: true,
        action: "reply_to_review",
        data: {
          reviewId,
          replyText
        },
        preview: replyText,
        message: "Reply ready for approval. Click 'Approve' to post to Google."
      };
    }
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
      days: z.number().default(30).describe("Number of days to analyze")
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
              gte(reviews.reviewDate, cutoffDate)
            )
          );

        // Extract keywords from negative reviews
        const negativeReviews = reviewsData.filter(r => (r.starRating || 0) <= 2);
        const negativeComments = negativeReviews.map(r => r.comment || "").join(" ");

        // Simple keyword extraction
        const keywords = extractKeywords(negativeComments);
        const topIssues = keywords.slice(0, 5);

        // Positive themes
        const positiveReviews = reviewsData.filter(r => (r.starRating || 0) >= 4);
        const positiveComments = positiveReviews.map(r => r.comment || "").join(" ");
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
            positiveCount: positiveReviews.length
          },
          insights: generatePatternInsights(topIssues, topStrengths)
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
            positiveCount: 0
          },
          insights: [],
          error: error instanceof Error ? error.message : "Failed to analyze review patterns"
        };
      }
    }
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
      period: z.enum(["week", "month", "quarter"]).default("month").describe("Analysis period")
    }),
    execute: async (input) => {
      const { locationId, period } = input;

      const now = new Date();
      let daysBack = 30;
      if (period === "week") daysBack = 7;
      if (period === "quarter") daysBack = 90;

      const cutoffDate = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);
      const previousPeriodStart = new Date(cutoffDate.getTime() - daysBack * 24 * 60 * 60 * 1000);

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
              gte(reviews.reviewDate, cutoffDate)
            )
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
              sql`${reviews.reviewDate} < ${cutoffDate.toISOString()}`
            )
          );

        // Calculate metrics
        const currentAvg = currentReviews.length > 0
          ? currentReviews.reduce((sum, r) => sum + (r.starRating || 0), 0) / currentReviews.length
          : 0;

        const previousAvg = previousReviews.length > 0
          ? previousReviews.reduce((sum, r) => sum + (r.starRating || 0), 0) / previousReviews.length
          : 0;

        const ratingChange = Math.round((currentAvg - previousAvg) * 10) / 10;
        const volumeChange = currentReviews.length - previousReviews.length;

        // Analyze strengths (from 4-5 star reviews)
        const positiveReviews = currentReviews.filter(r => (r.starRating || 0) >= 4);
        const positiveComments = positiveReviews.map(r => r.comment || "").filter(c => c.length > 10);
        const strengthKeywords = extractKeywordsWithCount(positiveComments.join(" "));

        // Analyze weaknesses (from 1-2 star reviews)
        const negativeReviews = currentReviews.filter(r => (r.starRating || 0) <= 2);
        const negativeComments = negativeReviews.map(r => r.comment || "").filter(c => c.length > 10);
        const weaknessKeywords = extractKeywordsWithCount(negativeComments.join(" "));

        // Generate recommendations
        const recommendations: string[] = [];

        if (negativeReviews.length > 0 && weaknessKeywords.length > 0) {
          recommendations.push(`Address "${weaknessKeywords[0].word}" - mentioned in ${weaknessKeywords[0].count} negative reviews`);
        }

        if (ratingChange < 0) {
          recommendations.push(`Rating dropped ${Math.abs(ratingChange)} points - review recent negative feedback`);
        }

        if (positiveReviews.length > negativeReviews.length * 2 && strengthKeywords.length > 0) {
          recommendations.push(`Highlight "${strengthKeywords[0].word}" in marketing - it's your top strength!`);
        }

        // Pending replies recommendation
        const pendingCount = await db
          .select({ count: sql<number>`count(*)` })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              eq(reviews.isReplied, false)
            )
          );

        const pending = Number(pendingCount[0]?.count || 0);
        if (pending > 0) {
          recommendations.push(`Reply to ${pending} pending reviews to improve engagement`);
        }

        // Overall sentiment
        const positivePercent = currentReviews.length > 0
          ? Math.round((positiveReviews.length / currentReviews.length) * 100)
          : 0;

        let overallSentiment: "excellent" | "good" | "needs_attention" | "critical" = "good";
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
            ratingTrend: ratingChange > 0 ? "improving" : ratingChange < 0 ? "declining" : "stable",
            volumeChange,
            volumeTrend: volumeChange > 0 ? "growing" : volumeChange < 0 ? "declining" : "stable",
          },
          strengths: strengthKeywords.slice(0, 5).map(k => ({
            topic: k.word,
            mentions: k.count,
            insight: `Customers frequently praise "${k.word}"`
          })),
          weaknesses: weaknessKeywords.slice(0, 5).map(k => ({
            topic: k.word,
            mentions: k.count,
            insight: `"${k.word}" appears in negative reviews - consider addressing`
          })),
          recommendations,
          actionItems: [
            ...(pending > 0 ? [`Reply to ${pending} pending reviews`] : []),
            ...(negativeReviews.length > 0 ? [`Address ${negativeReviews.length} negative review${negativeReviews.length > 1 ? 's' : ''}`] : []),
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
          error: error instanceof Error ? error.message : "Failed to generate insights"
        };
      }
    }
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
      query: z.string().min(3).max(500).describe("The question or search query"),
      limit: z.number().int().min(1).max(10).default(5).optional().describe("Max results to return")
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
            message: "Business DNA not configured for this location"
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
              isNotNull(knowledgeBase.embedding)
            )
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
                  ${knowledgeBase.question} ILIKE ${'%' + query + '%'} OR
                  ${knowledgeBase.answer} ILIKE ${'%' + query + '%'}
                )`
              )
            )
            .limit(limit);

          return {
            success: true,
            query,
            searchType: "text_fallback",
            results: textResults.map(r => ({
              id: r.id,
              question: r.question,
              answer: r.answer,
              category: r.category,
              usageCount: r.usageCount,
              similarity: null
            })),
            count: textResults.length,
            message: textResults.length > 0
              ? `Found ${textResults.length} relevant KB entries (text search)`
              : "No matching knowledge base entries found"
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
            similarity: sql<number>`1 - (${knowledgeBase.embedding} <=> ${`[${queryEmbedding.join(",")}]`}::vector)`
          })
          .from(knowledgeBase)
          .where(
            and(
              eq(knowledgeBase.dnaId, dnaId),
              isNotNull(knowledgeBase.embedding),
              // Minimum similarity threshold
              sql`1 - (${knowledgeBase.embedding} <=> ${`[${queryEmbedding.join(",")}]`}::vector) > 0.4`
            )
          )
          .orderBy(
            sql`${knowledgeBase.embedding} <=> ${`[${queryEmbedding.join(",")}]`}::vector`
          )
          .limit(limit);

        // Update usage count for returned entries
        if (results.length > 0) {
          const ids = results.map(r => r.id);
          await db.execute(
            sql`UPDATE knowledge_base SET usage_count = usage_count + 1 WHERE id = ANY(${ids})`
          );
        }

        return {
          success: true,
          query,
          searchType: "semantic",
          results: results.map(r => ({
            id: r.id,
            question: r.question,
            answer: r.answer,
            category: r.category,
            usageCount: r.usageCount,
            similarity: Math.round(r.similarity * 100) / 100
          })),
          count: results.length,
          message: results.length > 0
            ? `Found ${results.length} relevant KB entries`
            : "No matching knowledge base entries found. You may need to add more FAQ entries."
        };
      } catch (error) {
        console.error("[search_knowledge_base] Error:", error);
        return {
          success: false,
          query,
          results: [],
          count: 0,
          message: `Failed to search knowledge base: ${error instanceof Error ? error.message : "Unknown error"}`
        };
      }
    }
  }),

  /**
   * Tool 13: Create Post
   * Creates a Google Business post (requires approval)
   */
  create_post: tool({
    description: `Create a post for Google Business Profile. Requires approval.
Use this to announce updates, promotions, or events.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      content: z.string().max(1500).describe("Post content"),
      callToAction: z.enum(["BOOK", "ORDER", "LEARN_MORE", "SIGN_UP", "CALL"]).optional()
    }),
    execute: async (input) => {
      const { locationId, content, callToAction } = input;

      return {
        success: true,
        requiresApproval: true,
        action: "create_post",
        data: {
          locationId,
          content,
          callToAction
        },
        preview: content,
        message: "Post ready for approval. Click 'Approve' to publish."
      };
    }
  }),
};

// Helper functions for analyze_review_patterns
function extractKeywords(text: string): string[] {
  const words = text.toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 3);

  const frequency = new Map<string, number>();
  words.forEach(w => frequency.set(w, (frequency.get(w) || 0) + 1));

  return Array.from(frequency.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([word]) => word);
}

// Helper function for get_business_insights - returns keywords with counts
function extractKeywordsWithCount(text: string): { word: string; count: number }[] {
  // Common stop words to filter out
  const stopWords = new Set([
    'the', 'and', 'for', 'was', 'were', 'are', 'been', 'being', 'have', 'has', 'had',
    'this', 'that', 'with', 'from', 'they', 'will', 'would', 'could', 'should',
    'very', 'really', 'just', 'about', 'there', 'their', 'what', 'when', 'where',
    'which', 'while', 'also', 'here', 'more', 'some', 'such', 'than', 'then',
    'these', 'those', 'only', 'other', 'into', 'over', 'after', 'before',
    'place', 'time', 'good', 'great', 'nice', 'best', 'ever', 'come', 'came',
    'went', 'going', 'make', 'made', 'like', 'love', 'back', 'well', 'even'
  ]);

  const words = text.toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 3 && !stopWords.has(w));

  const frequency = new Map<string, number>();
  words.forEach(w => frequency.set(w, (frequency.get(w) || 0) + 1));

  return Array.from(frequency.entries())
    .filter(([, count]) => count >= 2) // Only keywords mentioned at least twice
    .sort((a, b) => b[1] - a[1])
    .map(([word, count]) => ({ word, count }));
}

function generatePatternInsights(issues: string[], strengths: string[]): string[] {
  const insights: string[] = [];

  if (issues.length > 0) {
    insights.push(`⚠️ Recurring issue: "${issues[0]}" mentioned frequently in negative reviews`);
  }

  if (strengths.length > 0) {
    insights.push(`✅ Customers love: "${strengths[0]}" - highlight this in marketing`);
  }

  return insights;
}

// Export tool names as a type for use in frontend type guards
export type AgentToolName = keyof typeof agentTools;

// Export RegularHours type for use elsewhere
export type { RegularHours };
