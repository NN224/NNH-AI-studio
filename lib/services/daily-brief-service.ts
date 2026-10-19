/**
 * Daily Brief Service
 *
 * Core business logic for generating daily briefs.
 * Can be used by both server actions and test scripts.
 */

import { db } from "@/lib/db";
import {
  locations,
  reviews,
  reviewDrafts,
  agentActions,
  suggestedPosts,
  businessDna,
  media,
  keywords,
} from "@/lib/db/schema";
import { eq, and, desc, gte, ne } from "drizzle-orm";
import { generateText } from "ai";
import { AI_CONFIG } from "@/lib/ai/config";
import { logError } from "@/lib/logger";
import { extractReviewIdFromActionData } from "@/lib/reviews/review-agent-actions";

/**
 * Helper: Generate AI Reply Draft
 */
async function generateReplyDraft(
  review: {
    id: string;
    reviewerName: string;
    starRating: number | null;
    comment: string | null;
  },
  dna: {
    voiceTone: string | null;
    languageStyle: string | null;
    useEmojis: boolean | null;
    keyServices: string[] | null;
  },
): Promise<{ reply: string; confidence: number } | null> {
  try {
    const rating =
      review.starRating !== null &&
      review.starRating !== undefined &&
      !Number.isNaN(review.starRating)
        ? review.starRating
        : 3;
    const comment =
      review.comment !== null &&
      review.comment !== undefined &&
      review.comment !== ""
        ? review.comment
        : "No comment provided";

    const prompt = `You are a professional business owner responding to a Google review.

**Review Details:**
- Rating: ${rating}/5 stars
- Reviewer: ${review.reviewerName}
- Comment: "${comment}"

**Business DNA:**
- Voice Tone: ${(dna.voiceTone ?? "") !== "" ? dna.voiceTone : "Professional"}
- Language Style: ${(dna.languageStyle ?? "") !== "" ? dna.languageStyle : "Formal"}
- Use Emojis: ${dna.useEmojis === true ? "Yes" : "No"}
- Key Services: ${dna.keyServices !== null && dna.keyServices !== undefined && Array.isArray(dna.keyServices) && dna.keyServices.length > 0 ? dna.keyServices.join(", ") : "N/A"}

Generate a reply that:
1. Thanks the reviewer
2. Addresses their specific feedback
3. Matches the business voice and tone
4. Is concise (2-3 sentences)
5. ${dna.useEmojis === true ? "Includes appropriate emojis" : "No emojis"}
6. HARD RULE: Never state a star rating, review count, price, award or statistic other than the exact values provided; if unsure, do not mention numbers.

Reply:`;

    const result = await generateText({
      model: AI_CONFIG.chatModel,
      providerOptions: AI_CONFIG.providerOptions,
      maxOutputTokens: AI_CONFIG.maxOutputTokens.brief,
      prompt,
      temperature: 0.7,
    });

    const reply = result.text.trim();

    // Calculate confidence based on rating and content quality
    let confidence = 0.7; // Base confidence

    if (rating >= 4) {
      confidence += 0.1; // Positive reviews are easier
    } else if (rating <= 2) {
      confidence -= 0.1; // Negative reviews need care
    }

    if (reply.length > 50 && reply.length < 200) {
      confidence += 0.08; // Good length
    }

    // Ensure confidence is between 0.65 and 0.88
    confidence = Math.max(0.65, Math.min(0.88, confidence));

    return { reply, confidence };
  } catch (error) {
    logError("Error generating reply draft:", error);
    return null;
  }
}

/**
 * Helper: Generate SEO-Optimized Post Suggestion
 *
 * Pulls in location context, tracked keywords, and business DNA
 * to produce a Google Business Post that drives local SEO signals.
 */

/** Topic types rotated day-by-day for content variety */
const POST_TOPIC_ROTATION = [
  "service_highlight", // Spotlight a key service with benefits
  "social_proof", // Leverage reviews / customer stories
  "local_authority", // Mention neighborhood, city, landmarks
  "educational_tip", // Share expert tips related to the industry
  "behind_the_scenes", // Team, process, workspace
  "seasonal_cta", // Timely / seasonal call-to-action
  "faq_answer", // Answer a common customer question
] as const;

/**
 * Detects patterns like 'N.N-star', 'N.N star', or 'N.N stars' whose number differs
 * from the real rating and replaces it with the formatted real rating.
 * Pure and cheap post-generation check to prevent false public claims.
 */
export function sanitizeRatingClaims(
  content: string,
  realRating: number | string | null | undefined,
): string {
  if (!content) return "";
  if (realRating === null || realRating === undefined || realRating === "") {
    return content;
  }
  const numericRating =
    typeof realRating === "number"
      ? realRating
      : parseFloat(String(realRating));
  if (Number.isNaN(numericRating) || numericRating <= 0) {
    return content;
  }
  const formattedReal = (Math.round(numericRating * 10) / 10).toFixed(1);

  return content.replace(
    /\b(\d+\.\d+)([\s-]stars?)\b/gi,
    (match, numStr: string, suffix: string) => {
      const parsedNum = parseFloat(numStr);
      if (
        !Number.isNaN(parsedNum) &&
        Math.abs(parsedNum - numericRating) >= 0.05
      ) {
        return `${formattedReal}${suffix}`;
      }
      return match;
    },
  );
}

export const sanitizePostClaims = sanitizeRatingClaims;

export interface PostGenerationContext {
  locationName: string;
  city: string | null;
  primaryCategory: string | null;
  description: string | null;
  seoKeywords: string[];
  recentPostTopics: string[];
  averageRating?: number | string | null;
  totalReviewCount?: number | null;
  language?: "en" | "ar";
  dna: {
    voiceTone: string | null;
    languageStyle: string | null;
    useEmojis: boolean | null;
    keyServices: string[] | null;
    businessType: string | null;
    knowledgeBase: string | null;
    neverMention: string[] | null;
  };
}

export async function generatePostSuggestion(
  ctx: PostGenerationContext,
): Promise<string | null> {
  try {
    // Pick today's topic based on day-of-year for deterministic rotation
    const dayOfYear = Math.floor(
      (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) /
        86400000,
    );
    const topicIndex = dayOfYear % POST_TOPIC_ROTATION.length;
    const todaysTopic = POST_TOPIC_ROTATION[topicIndex];

    // Format real rating and reviews count for truthfulness
    const numericRating =
      ctx.averageRating !== null &&
      ctx.averageRating !== undefined &&
      ctx.averageRating !== ""
        ? parseFloat(String(ctx.averageRating))
        : null;
    const ratingDisplay =
      numericRating !== null && !Number.isNaN(numericRating)
        ? `${(Math.round(numericRating * 10) / 10).toFixed(1)}/5 stars`
        : "Not yet rated";
    const reviewCountDisplay = ctx.totalReviewCount ?? 0;

    // Build keyword guidance
    const keywordBlock =
      ctx.seoKeywords.length > 0
        ? `**Target SEO Keywords (weave 2-3 naturally into the post):**\n${ctx.seoKeywords.map((k) => `- "${k}"`).join("\n")}`
        : `**SEO Guidance:** Use variations of "${ctx.locationName}" + "${(ctx.primaryCategory ?? "") !== "" ? ctx.primaryCategory : "services"}" + "${(ctx.city ?? "") !== "" ? ctx.city : "your area"}" naturally.`;

    // Build avoidance rules
    const avoidBlock =
      ctx.dna.neverMention !== null &&
      ctx.dna.neverMention !== undefined &&
      Array.isArray(ctx.dna.neverMention) &&
      ctx.dna.neverMention.length > 0
        ? `\n**NEVER mention:** ${ctx.dna.neverMention.join(", ")}`
        : "";

    // Build recent topics to avoid repetition
    const recentBlock =
      ctx.recentPostTopics.length > 0
        ? `\n**Recent posts already covered:** ${ctx.recentPostTopics.join(", ")} — choose a DIFFERENT angle.`
        : "";

    // Language handling
    const lang = ctx.language ?? "en";
    const isArabic = lang === "ar";
    const languageInstruction = isArabic
      ? `\n**LANGUAGE: Write the ENTIRE post in Arabic (عربي). Use natural Arabic phrasing, not translations. Keep business name in English if it is originally English.**`
      : ``;

    const prompt = `You are an expert Local SEO content writer creating a Google Business Profile post for "${ctx.locationName}".${languageInstruction}

**Today's Content Angle:** ${todaysTopic.replace(/_/g, " ")}

**Business Context:**
- Business type: ${(ctx.dna.businessType ?? "") !== "" ? ctx.dna.businessType : (ctx.primaryCategory ?? "") !== "" ? ctx.primaryCategory : "Local business"}
- Category: ${(ctx.primaryCategory ?? "") !== "" ? ctx.primaryCategory : "N/A"}
- City/Area: ${(ctx.city ?? "") !== "" ? ctx.city : "N/A"}
- Verified Average Rating: ${ratingDisplay}
- Total Reviews: ${reviewCountDisplay}
- Key services: ${ctx.dna.keyServices !== null && ctx.dna.keyServices !== undefined && Array.isArray(ctx.dna.keyServices) && ctx.dna.keyServices.length > 0 ? ctx.dna.keyServices.join(", ") : "N/A"}
- Business description: ${(ctx.description ?? "") !== "" ? ctx.description : "N/A"}
${ctx.dna.knowledgeBase !== null && ctx.dna.knowledgeBase !== undefined && ctx.dna.knowledgeBase !== "" ? `- Extra knowledge: ${ctx.dna.knowledgeBase.slice(0, 500)}` : ""}

**Voice & Style:**
- Tone: ${(ctx.dna.voiceTone ?? "") !== "" ? ctx.dna.voiceTone : "Professional"}
- Style: ${(ctx.dna.languageStyle ?? "") !== "" ? ctx.dna.languageStyle : "Modern"}
- Emojis: ${ctx.dna.useEmojis === true ? "Yes, use 2-4 relevant emojis" : "No emojis"}

${keywordBlock}
${avoidBlock}
${recentBlock}

**SEO Post Requirements — MANDATORY:**
1. First sentence must contain the business name AND city/area (local signal).
2. Naturally embed 2-3 target keywords — no keyword stuffing, no hashtags.
3. Include a strong call-to-action (book now, visit us, call today, learn more, etc.).
4. Mention a specific service, benefit, or differentiator — be concrete, not generic.
5. 120-180 words. Front-load the most important info.
6. Write for HUMANS first — Google rewards natural, helpful content.
7. Do NOT use hashtags, markdown formatting, or bullet points.
8. The post should read like a confident business update, not an ad.
9. HARD RULE: Never state a star rating, review count, price, award or statistic other than the exact values provided; if unsure, do not mention numbers.

Write the post now:`;

    const result = await generateText({
      model: AI_CONFIG.chatModel,
      providerOptions: AI_CONFIG.providerOptions,
      maxOutputTokens: AI_CONFIG.maxOutputTokens.brief,
      prompt,
      temperature: 0.75,
    });

    const rawContent = result.text.trim();
    return sanitizeRatingClaims(rawContent, ctx.averageRating);
  } catch (error) {
    logError("Error generating post suggestion:", error);
    return null;
  }
}

export interface GenerateBriefOptions {
  locationId: string;
  userId?: string; // Optional, for RLS bypass in tests
}

export interface GenerateBriefResult {
  success: boolean;
  data?: {
    draftsCreated: number;
    draftsSkipped: number;
    postsCreated: number;
    totalReviews: number;
  };
  error?: string;
}

/**
 * Generate daily brief for a location
 *
 * This is the core logic that both the server action and test scripts call.
 * No authentication checks here - caller is responsible for that.
 */
export async function generateDailyBrief(
  options: GenerateBriefOptions,
): Promise<GenerateBriefResult> {
  const { locationId } = options;

  try {
    // 1. Get location with Business DNA
    const [locationData] = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
        primaryCategory: locations.primaryCategory,
        description: locations.description,
        address: locations.address,
        averageRating: locations.averageRating,
        totalReviewCount: locations.totalReviewCount,
        dna: businessDna,
      })
      .from(locations)
      .leftJoin(businessDna, eq(businessDna.locationId, locations.id))
      .where(eq(locations.id, locationId))
      .limit(1);

    if (locationData === null || locationData === undefined) {
      return {
        success: false,
        error: "Location not found",
      };
    }

    const dna =
      locationData.dna !== null && locationData.dna !== undefined
        ? locationData.dna
        : {
            voiceTone: "Professional",
            languageStyle: "Formal",
            useEmojis: false,
            keyServices: null,
            businessType: null,
            knowledgeBase: null,
            neverMention: null,
          };

    // 2. Find unreplied reviews from last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const unrepliedReviews = await db
      .select()
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, locationId),
          eq(reviews.isReplied, false),
          gte(reviews.reviewDate, thirtyDaysAgo),
        ),
      )
      .orderBy(desc(reviews.reviewDate))
      .limit(50);

    if (unrepliedReviews.length === 0) {
      return {
        success: true,
        data: {
          draftsCreated: 0,
          draftsSkipped: 0,
          postsCreated: 0,
          totalReviews: 0,
        },
      };
    }

    // 3. Generate drafts for each review
    let draftsCreated = 0;
    let draftsSkipped = 0;
    const existingReplyActions = await db
      .select({
        actionData: agentActions.actionData,
      })
      .from(agentActions)
      .where(
        and(
          eq(agentActions.locationId, locationId),
          eq(agentActions.actionType, "reply_to_review"),
        ),
      );

    const existingReplyActionReviewIds = new Set(
      existingReplyActions
        .map((action) => extractReviewIdFromActionData(action.actionData))
        .filter((reviewId): reviewId is string => reviewId !== null),
    );

    for (const review of unrepliedReviews) {
      // Check if draft already exists
      const existingDraft = await db
        .select()
        .from(reviewDrafts)
        .where(eq(reviewDrafts.reviewId, review.id))
        .limit(1);

      if (existingDraft.length > 0) {
        draftsSkipped++;
        continue;
      }

      const hasSavedReply =
        typeof review.reply === "string" && review.reply.trim() !== "";

      if (hasSavedReply || existingReplyActionReviewIds.has(review.id)) {
        draftsSkipped++;
        continue;
      }

      // Generate AI reply
      const aiReply = await generateReplyDraft(
        {
          id: review.id,
          reviewerName:
            (review.reviewerName ?? "") !== ""
              ? review.reviewerName
              : "Customer",
          starRating: review.starRating,
          comment: review.comment,
        },
        dna,
      );

      if (aiReply === null || aiReply === undefined) {
        draftsSkipped++;
        continue;
      }

      // Save draft
      await db.insert(reviewDrafts).values({
        reviewId: review.id,
        locationId: locationId,
        draftReply: aiReply.reply,
        confidence: aiReply.confidence.toString(),
        status: "pending",
      });

      draftsCreated++;
    }

    // 4. Generate one SEO-optimized post suggestion with a random business photo

    // 4a. Fetch tracked SEO keywords for this location
    const trackedKeywords = await db
      .select({ term: keywords.term })
      .from(keywords)
      .where(
        and(eq(keywords.locationId, locationId), eq(keywords.isActive, true)),
      )
      .limit(10);

    const seoKeywords = trackedKeywords.map((k) => k.term);

    // 4b. Get recent post content snippets to avoid topic repetition
    const recentPosts = await db
      .select({ content: suggestedPosts.content })
      .from(suggestedPosts)
      .where(
        and(
          eq(suggestedPosts.locationId, locationId),
          gte(
            suggestedPosts.createdAt,
            new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
          ),
        ),
      )
      .orderBy(desc(suggestedPosts.createdAt))
      .limit(5);

    const recentPostTopics = recentPosts
      .map((p) =>
        p.content !== null && p.content !== undefined && p.content !== ""
          ? p.content.slice(0, 60) + "..."
          : "",
      )
      .filter((s) => s !== "");

    // 4c. Extract city from address JSON
    const addressObj = locationData.address as Record<string, string> | null;
    const locality = addressObj?.locality ?? null;
    const cityVal = addressObj?.city ?? null;
    const adminArea = addressObj?.administrativeArea ?? null;
    const city =
      locality !== null && locality !== undefined && locality !== ""
        ? locality
        : cityVal !== null && cityVal !== undefined && cityVal !== ""
          ? cityVal
          : adminArea !== null && adminArea !== undefined && adminArea !== ""
            ? adminArea
            : null;

    let postsCreated = 0;
    const postContent = await generatePostSuggestion({
      locationName: locationData.locationName,
      city,
      primaryCategory: locationData.primaryCategory,
      description: locationData.description,
      averageRating: locationData.averageRating,
      totalReviewCount: locationData.totalReviewCount,
      seoKeywords,
      recentPostTopics,
      dna: {
        voiceTone: dna.voiceTone,
        languageStyle: dna.languageStyle,
        useEmojis: dna.useEmojis,
        keyServices: dna.keyServices,
        businessType: dna.businessType,
        knowledgeBase: dna.knowledgeBase,
        neverMention: dna.neverMention,
      },
    });

    if (
      postContent !== null &&
      postContent !== undefined &&
      postContent !== ""
    ) {
      // Calculate suggested schedule (tomorrow at 10 AM)
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);

      // Pick a random photo from the location's media (exclude LOGO)
      // Get recently used images from last 7 days to avoid repetition
      const recentlyUsedImages = await db
        .select({ imageUrl: suggestedPosts.imageUrl })
        .from(suggestedPosts)
        .where(
          and(
            eq(suggestedPosts.locationId, locationId),
            gte(
              suggestedPosts.createdAt,
              new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            ),
          ),
        );

      const usedUrls = recentlyUsedImages
        .map((r) => r.imageUrl)
        .filter((url) => url !== null);

      // Get available photos excluding recently used ones
      let availablePhotos = await db
        .select({
          googleUrl: media.googleUrl,
          supabaseUrl: media.supabaseUrl,
          category: media.category,
          id: media.id,
        })
        .from(media)
        .where(
          and(
            eq(media.locationId, locationId),
            eq(media.mediaFormat, "PHOTO"),
            ne(media.category, "LOGO"),
          ),
        );

      // Filter out recently used images
      availablePhotos = availablePhotos.filter((photo) => {
        const photoUrl = photo.supabaseUrl ?? photo.googleUrl;
        return !usedUrls.includes(photoUrl);
      });

      // If no unused photos, use all photos (reset the cycle)
      if (availablePhotos.length === 0) {
        availablePhotos = await db
          .select({
            googleUrl: media.googleUrl,
            supabaseUrl: media.supabaseUrl,
            category: media.category,
            id: media.id,
          })
          .from(media)
          .where(
            and(
              eq(media.locationId, locationId),
              eq(media.mediaFormat, "PHOTO"),
              ne(media.category, "LOGO"),
            ),
          );
      }

      // Pick random photo with better randomization
      const randomIndex = Math.floor(Math.random() * availablePhotos.length);
      const randomPhoto = availablePhotos[randomIndex];

      const imageUrl =
        randomPhoto?.supabaseUrl ?? randomPhoto?.googleUrl ?? null;

      await db.insert(suggestedPosts).values({
        locationId: locationId,
        content: postContent,
        imageUrl,
        topicType: "STANDARD",
        scheduledFor: tomorrow.toISOString().split("T")[0], // Date only (YYYY-MM-DD)
        status: "pending",
      });

      postsCreated = 1;
    }

    return {
      success: true,
      data: {
        draftsCreated,
        draftsSkipped,
        postsCreated,
        totalReviews: unrepliedReviews.length,
      },
    };
  } catch (error) {
    logError("[Daily Brief Service] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
