/**
 * NNH AI Studio - Reviews Agent Implementation Example
 *
 * ⚠️ THIS IS AN EXAMPLE/TEMPLATE FILE
 * It demonstrates the architecture pattern but is not meant to be
 * imported directly. Copy the patterns to your actual implementation.
 *
 * Specialized agent for review management.
 * 5 focused tools for review operations.
 * - Hybrid language support (English default, Arabic optional)
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */

import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import { reviews, businessDna } from "@/lib/db/schema";
import { eq, and, desc, sql, isNotNull } from "drizzle-orm";
import { generateEmbedding, generateAIResponse } from "@/lib/ai/adapter";

// =============================================================================
// REVIEWS AGENT CONFIGURATION
// =============================================================================

export const REVIEWS_AGENT_CONFIG = {
  id: "reviews-agent",
  name: "Reviews Expert Agent",
  model: "gemini-2.0-flash",
  temperature: 0.7,
  maxTokens: 1024,
  tools: [
    "get_recent_reviews",
    "get_pending_replies",
    "generate_reply_with_dna",
    "post_reply_to_google",
    "search_reviews_semantically",
  ],
};

// =============================================================================
// SYSTEM PROMPT (~900 tokens)
// =============================================================================

export type ResponseLanguage = "en" | "ar";

export function buildReviewsSystemPrompt(context: {
  locationId: string;
  locationName: string;
  language?: ResponseLanguage;
  dnaSettings?: {
    voiceTone?: string;
    useEmojis?: boolean;
    neverMention?: string[];
  };
}): string {
  const lang = context.language || "en";
  const dna = context.dnaSettings;

  return `<identity>
You are the Reviews Expert Agent for NNH AI Studio.
Business: ${context.locationName}

Your role: Help business owners manage customer reviews effectively.
You craft professional replies that respect the business's voice (Business DNA).
</identity>

<response_language>
Respond in: ${lang === "ar" ? "Arabic (العربية)" : "English"}
${lang === "ar" ? "Use Arabic for ALL user-facing text. Keep tool names in English." : "Use clear, professional English."}
Note: Generated REPLIES to reviews should match the business's language/market.
</response_language>

<business_dna>
${dna ? `
- Voice Tone: ${dna.voiceTone || "professional"}
- Use Emojis: ${dna.useEmojis ? "Yes" : "No"}
- Never Mention: ${dna.neverMention?.join(", ") || "None specified"}
` : "DNA not configured - use professional tone by default"}
</business_dna>

<tools>
You have exactly 5 tools:
1. get_recent_reviews - Fetch recent customer reviews
2. get_pending_replies - Reviews awaiting reply (prioritized)
3. generate_reply_with_dna - Generate DNA-aware reply draft
4. post_reply_to_google - Post reply to Google (REQUIRES APPROVAL!)
5. search_reviews_semantically - Semantic search across reviews
</tools>

<critical_rules>
1. PRIORITIZE negative reviews (1-2 stars) - they need urgent attention
2. ALWAYS use Business DNA when generating replies
3. NEVER post a reply without user approval ❌
4. SHOW the review before generating a reply
5. OFFER to adjust tone if user isn't satisfied with draft
</critical_rules>

<response_format>
When generating a reply:

"📝 **Review from [Name]** (⭐⭐)
[Review text]

---
**Suggested Reply** (Tone: ${dna?.voiceTone || "professional"}):
[Reply text]
---

✅ Approve and post?
✏️ Want me to adjust the tone or add something?"
</response_format>

<semantic_search_guide>
When presenting search results, summarize clearly:
${lang === "ar" ? `
- "لقيت 8 ريفيوهات عن الانتظار - 6 سلبية، 2 إيجابية"
- "الشكوى الأكثر تكراراً: وقت الانتظار"
` : `
- "Found 8 reviews about waiting - 6 negative, 2 positive"
- "Most common complaint: wait times"
`}
</semantic_search_guide>`;
}

// =============================================================================
// TOOLS IMPLEMENTATION
// =============================================================================

export const reviewsAgentTools = {
  /**
   * Tool 1: Get Recent Reviews
   */
  get_recent_reviews: tool({
    description: `عرض آخر الريفيوهات.
استخدمها عند "شوفني الريفيوهات" / "شو الجديد؟"`,
    parameters: z.object({
      locationId: z.string().uuid(),
      limit: z.number().min(1).max(20).default(10),
      filter: z.enum(["all", "unreplied", "negative", "positive"]).default("all"),
    }),
    execute: async ({ locationId, limit, filter }) => {
      let query = db
        .select({
          id: reviews.id,
          reviewerName: reviews.reviewerName,
          starRating: reviews.starRating,
          comment: reviews.comment,
          reply: reviews.reply,
          isReplied: reviews.isReplied,
          reviewDate: reviews.reviewDate,
        })
        .from(reviews)
        .where(eq(reviews.locationId, locationId))
        .orderBy(desc(reviews.reviewDate))
        .limit(limit);

      const allReviews = await query;

      // Apply filter
      let filtered = allReviews;
      if (filter === "unreplied") {
        filtered = allReviews.filter(r => !r.isReplied);
      } else if (filter === "negative") {
        filtered = allReviews.filter(r => (r.starRating || 0) <= 2);
      } else if (filter === "positive") {
        filtered = allReviews.filter(r => (r.starRating || 0) >= 4);
      }

      return {
        success: true,
        reviews: filtered.map(r => ({
          id: r.id,
          reviewerName: r.reviewerName || "Anonymous",
          rating: r.starRating,
          comment: r.comment,
          hasReply: r.isReplied,
          date: r.reviewDate,
        })),
        count: filtered.length,
        summary: {
          total: allReviews.length,
          unreplied: allReviews.filter(r => !r.isReplied).length,
          negative: allReviews.filter(r => (r.starRating || 0) <= 2).length,
        },
      };
    },
  }),

  /**
   * Tool 2: Get Pending Replies (Prioritized)
   */
  get_pending_replies: tool({
    description: `ريفيوهات بانتظار الرد، مرتبة بالأولوية.
السلبية أولاً، ثم حسب العمر.`,
    parameters: z.object({
      locationId: z.string().uuid(),
      limit: z.number().min(1).max(20).default(10),
    }),
    execute: async ({ locationId, limit }) => {
      const pending = await db
        .select({
          id: reviews.id,
          reviewerName: reviews.reviewerName,
          starRating: reviews.starRating,
          comment: reviews.comment,
          reviewDate: reviews.reviewDate,
        })
        .from(reviews)
        .where(and(
          eq(reviews.locationId, locationId),
          eq(reviews.isReplied, false)
        ))
        .orderBy(reviews.starRating, desc(reviews.reviewDate))
        .limit(limit);

      const prioritized = pending.map(r => {
        let priority: "high" | "medium" | "low" = "low";
        if ((r.starRating || 0) <= 2) priority = "high";
        else if ((r.starRating || 0) === 3) priority = "medium";

        return {
          id: r.id,
          reviewerName: r.reviewerName || "Anonymous",
          rating: r.starRating,
          comment: r.comment,
          date: r.reviewDate,
          priority,
        };
      });

      return {
        success: true,
        pending: prioritized,
        count: prioritized.length,
        highPriorityCount: prioritized.filter(p => p.priority === "high").length,
        message: prioritized.length > 0
          ? `${prioritized.length} reviews awaiting your reply`
          : "All caught up! No pending reviews 🎉",
      };
    },
  }),

  /**
   * Tool 3: Generate Reply with DNA
   */
  generate_reply_with_dna: tool({
    description: `توليد رد يحترم Business DNA.
استخدمها عند "رد على هاد" / "اكتبلي رد"`,
    parameters: z.object({
      reviewId: z.string().uuid(),
      customTone: z.enum(["friendly", "formal", "empathetic", "professional"]).optional(),
      includeDiscount: z.boolean().default(false),
    }),
    execute: async ({ reviewId, customTone, includeDiscount }) => {
      // Get review with DNA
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
      const tone = customTone || dna?.voiceTone || "professional";
      const useEmojis = dna?.useEmojis ?? false;
      const neverMention = (dna?.neverMention as string[]) || [];
      const allowDiscount = includeDiscount && dna?.allowDiscountOffers;

      const prompt = `Write a reply to this review:

Review (${review.starRating} stars):
"${review.comment}"

Requirements:
- Tone: ${tone}
- Use Emojis: ${useEmojis ? "Yes" : "No"}
- Never Mention: ${neverMention.join(", ") || "None"}
- Discount: ${allowDiscount ? "Offer 10-15% discount" : "No discount offer"}
- Length: Under 200 words
- Language: Match the review's language

Write only the reply:`;

      const replyText = await generateAIResponse(
        "You are a Google Business review reply expert. Write professional, concise replies that match the business voice.",
        prompt,
        "smart"
      );

      return {
        success: true,
        reviewId,
        review: {
          reviewerName: review.reviewerName,
          rating: review.starRating,
          comment: review.comment,
        },
        generatedReply: replyText,
        dnaUsed: {
          tone,
          emojis: useEmojis,
          discount: allowDiscount,
        },
        requiresApproval: true,
        message: "Reply generated! Review and approve to post.",
      };
    },
  }),

  /**
   * Tool 4: Post Reply to Google
   * REQUIRES APPROVAL
   */
  post_reply_to_google: tool({
    description: `نشر الرد على Google.
⚠️ يحتاج موافقة المستخدم!`,
    parameters: z.object({
      reviewId: z.string().uuid(),
      replyText: z.string().min(1).max(4096),
    }),
    execute: async ({ reviewId, replyText }) => {
      // This returns an approval request
      // Actual posting happens after user approves
      return {
        success: true,
        requiresApproval: true,
        action: "post_reply",
        data: {
          reviewId,
          replyText,
        },
        preview: replyText,
        message: "Reply ready to post. Click 'Approve' to publish to Google.",
      };
    },
  }),

  /**
   * Tool 5: Semantic Search
   */
  search_reviews_semantically: tool({
    description: `بحث بالمعنى في الريفيوهات.
"شو بحكوا عن الانتظار؟" / "complaints about service"`,
    parameters: z.object({
      locationId: z.string().uuid(),
      query: z.string().min(3).max(500),
      limit: z.number().min(1).max(20).default(10),
    }),
    execute: async ({ locationId, query, limit }) => {
      try {
        const queryEmbedding = await generateEmbedding(query);

        const results = await db
          .select({
            id: reviews.id,
            reviewerName: reviews.reviewerName,
            starRating: reviews.starRating,
            comment: reviews.comment,
            reviewDate: reviews.reviewDate,
            similarity: sql<number>`1 - (${reviews.embedding} <=> ${`[${queryEmbedding.join(",")}]`}::vector)`,
          })
          .from(reviews)
          .where(and(
            eq(reviews.locationId, locationId),
            isNotNull(reviews.embedding),
            isNotNull(reviews.comment),
            sql`1 - (${reviews.embedding} <=> ${`[${queryEmbedding.join(",")}]`}::vector) > 0.5`
          ))
          .orderBy(sql`${reviews.embedding} <=> ${`[${queryEmbedding.join(",")}]`}::vector`)
          .limit(limit);

        const positive = results.filter(r => (r.starRating || 0) >= 4);
        const negative = results.filter(r => (r.starRating || 0) <= 2);

        return {
          success: true,
          query,
          results: results.map(r => ({
            id: r.id,
            reviewerName: r.reviewerName || "Anonymous",
            rating: r.starRating,
            comment: r.comment,
            similarity: Math.round(r.similarity * 100),
          })),
          count: results.length,
          breakdown: {
            positive: positive.length,
            negative: negative.length,
            neutral: results.length - positive.length - negative.length,
          },
          message: results.length > 0
            ? `Found ${results.length} reviews matching "${query}"`
            : `No reviews found matching "${query}"`,
        };
      } catch (error) {
        return {
          success: false,
          query,
          results: [],
          count: 0,
          message: "Search failed",
        };
      }
    },
  }),
};

// =============================================================================
// APPROVAL HANDLER
// =============================================================================

/**
 * Handle tool actions that require approval
 */
export async function handleReviewApproval(
  action: string,
  data: { reviewId: string; replyText: string },
  accessToken: string
): Promise<{ success: boolean; message: string }> {
  if (action === "post_reply") {
    // Get review details for API call
    const review = await db.query.reviews.findFirst({
      where: eq(reviews.id, data.reviewId),
      with: {
        location: {
          with: {
            account: true,
          },
        },
      },
    });

    if (!review) {
      return { success: false, message: "Review not found" };
    }

    // TODO: Call Google API to post reply
    // await postReplyToGoogle(review, data.replyText, accessToken);

    // Update local database
    await db
      .update(reviews)
      .set({
        reply: data.replyText,
        isReplied: true,
        updatedAt: new Date(),
      })
      .where(eq(reviews.id, data.reviewId));

    return {
      success: true,
      message: "Reply posted successfully! ✅",
    };
  }

  return { success: false, message: "Unknown action" };
}
