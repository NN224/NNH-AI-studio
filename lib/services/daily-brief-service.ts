/**
 * Daily Brief Service
 *
 * Single source of truth for generating daily briefs:
 * - generateReplyDraft: AI reply generation for unreplied reviews
 * - generatePostSuggestion: SEO-optimized post suggestion generation
 * - generateDailyBrief: Per-location brief generation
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
  googleAccounts,
} from "@/lib/db/schema";
import { eq, and, desc, gte, ne, inArray, sql } from "drizzle-orm";
import { generateText } from "ai";
import { AI_CONFIG, CLAUDE_MODEL_ID } from "@/lib/ai/config";
import { logError } from "@/lib/logger";
import { trackAIUsage } from "@/lib/ai/track-usage";

// ============================================================================
// Types & Constants
// ============================================================================

const MAX_DRAFTS_PER_LOCATION = 5;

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

export interface ReplyDraftReview {
  id: string;
  reviewerName: string;
  starRating: number | null;
  comment: string | null;
}

export interface ReplyDraftDna {
  locationName?: string | null;
  businessType?: string | null;
  voiceTone?: string | null;
  languageStyle?: string | null;
  useEmojis?: boolean | null;
  keyServices?: string[] | null;
}

export interface ReplyDraftResult {
  reply: string;
  confidence: number;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
}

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

export interface GeneratedPost {
  content: string;
  topicType: "STANDARD" | "EVENT" | "OFFER" | "ALERT";
  imagePrompt: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
}

export interface GenerateBriefOptions {
  locationId: string;
  userId?: string;
  lookbackHours?: number;
  maxDrafts?: number;
  maxPosts?: number;
  countDraftsAsReplies?: boolean;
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

// ============================================================================
// Sanitization Helpers
// ============================================================================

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

// ============================================================================
// AI Generation: Reply Draft
// ============================================================================

export async function generateReplyDraft(
  review: ReplyDraftReview,
  dna: ReplyDraftDna,
): Promise<ReplyDraftResult | null> {
  try {
    const rating =
      review.starRating !== null &&
      review.starRating !== undefined &&
      !Number.isNaN(review.starRating)
        ? review.starRating
        : 3;
    const isPositive = rating >= 4;
    const isNegative = rating <= 2;

    const toneMap = {
      formal: "professional and courteous",
      casual: "friendly and relaxed",
      friendly: "warm and welcoming",
      witty: "clever and engaging",
      empathetic: "understanding and compassionate",
    };

    const vt = dna.voiceTone;
    const tone =
      vt !== undefined && vt !== null && vt !== ""
        ? (toneMap[vt as keyof typeof toneMap] ?? vt)
        : "professional";

    const bt = dna.businessType;
    const businessType =
      bt !== undefined && bt !== null && bt !== "" ? bt : "business";
    const locName =
      dna.locationName !== undefined &&
      dna.locationName !== null &&
      dna.locationName !== ""
        ? dna.locationName
        : "our business";

    const prompt = `You are crafting a reply to a customer review for "${locName}", a ${businessType}.

**Voice Guidelines:**
- Tone: ${tone}
- Style: ${(dna.languageStyle ?? "") !== "" ? dna.languageStyle : "modern"}
- Emojis: ${dna.useEmojis === true ? "Use sparingly (1-2 max)" : "Do not use"}
${Array.isArray(dna.keyServices) && dna.keyServices.length > 0 ? `- Services: ${dna.keyServices.join(", ")}` : ""}

**Review Details:**
- Rating: ${rating}/5 stars
- Reviewer: ${(review.reviewerName ?? "") !== "" ? review.reviewerName : "Customer"}
- Comment: "${(review.comment ?? "") !== "" ? review.comment : "No comment provided"}"

**Your Task:**
Generate a ${isPositive ? "grateful and appreciative" : isNegative ? "empathetic and solution-focused" : "balanced and professional"} reply.

**Requirements:**
1. Keep it concise (2-3 sentences, max 150 words)
2. Be genuine and personal
3. ${isNegative ? "Acknowledge the concern, apologize sincerely, offer to resolve" : isPositive ? "Express genuine gratitude and encourage return visit" : "Thank them for feedback"}
4. Write in the same language as the review
5. Match the business voice (${tone})
6. DO NOT make promises you can't keep
7. DO NOT be overly formal or robotic
8. HARD RULE: Never state a star rating, review count, price, award or statistic other than the exact values provided; if unsure, do not mention numbers.

Reply:`;

    const result = await generateText({
      model: AI_CONFIG.chatModel,
      providerOptions: AI_CONFIG.providerOptions,
      maxOutputTokens: AI_CONFIG.maxOutputTokens.brief,
      prompt,
    });

    const reply = result.text.trim();
    if (reply === "") {
      return null;
    }

    let confidence = 0.7;
    if (isPositive) {
      confidence = 0.88;
    } else if (isNegative) {
      confidence = 0.65;
    } else {
      confidence = 0.75;
    }

    if (
      review.comment === undefined ||
      review.comment === null ||
      review.comment.trim() === ""
    ) {
      confidence -= 0.05;
    }

    return {
      reply,
      confidence: Math.min(confidence, 0.99),
      usage: {
        inputTokens: result.usage?.inputTokens ?? 0,
        outputTokens: result.usage?.outputTokens ?? 0,
      },
    };
  } catch (error) {
    logError("Error generating reply draft:", error);
    return null;
  }
}

// ============================================================================
// AI Generation: Post Suggestion
// ============================================================================

export async function generatePostSuggestion(
  ctx: PostGenerationContext,
): Promise<GeneratedPost | null> {
  try {
    const dayOfYear = Math.floor(
      (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) /
        86400000,
    );
    const topicIndex = dayOfYear % POST_TOPIC_ROTATION.length;
    const todaysTopic = POST_TOPIC_ROTATION[topicIndex];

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

    const keywordBlock =
      ctx.seoKeywords.length > 0
        ? `**Target SEO Keywords (weave 2-3 naturally into the post):**\n${ctx.seoKeywords.map((k) => `- "${k}"`).join("\n")}`
        : `**SEO Guidance:** Use variations of "${ctx.locationName}" + "${(ctx.primaryCategory ?? "") !== "" ? ctx.primaryCategory : "services"}" + "${(ctx.city ?? "") !== "" ? ctx.city : "your area"}" naturally.`;

    const avoidBlock =
      ctx.dna.neverMention !== null &&
      ctx.dna.neverMention !== undefined &&
      Array.isArray(ctx.dna.neverMention) &&
      ctx.dna.neverMention.length > 0
        ? `\n**NEVER mention:** ${ctx.dna.neverMention.join(", ")}`
        : "";

    const recentBlock =
      ctx.recentPostTopics.length > 0
        ? `\n**Recent posts already covered:** ${ctx.recentPostTopics.join(", ")} — choose a DIFFERENT angle.`
        : "";

    const lang = ctx.language ?? "en";
    const isArabic = lang === "ar";
    const languageInstruction = isArabic
      ? `\n**LANGUAGE: Write the ENTIRE post in Arabic (عربي). Use natural Arabic phrasing, not translations. Keep business name in English if it is originally English.**`
      : ``;

    const prompt = `You are creating a Google Business Post for "${ctx.locationName}".${languageInstruction}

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

**Post Type:** Choose ONE:
- STANDARD: General update or highlight
- EVENT: Special event or occasion
- OFFER: Promotion or special deal
- ALERT: Important announcement

**Requirements:**
- Length: 50-150 words
- Natural tone, weave in 2-3 target keywords without hashtags
- Include a strong call-to-action
- HARD RULE: Never state a star rating, review count, price, award or statistic other than the exact values provided; if unsure, do not mention numbers.

**Output Format:**
TYPE: [STANDARD/EVENT/OFFER/ALERT]
CONTENT: [Your post text here]
IMAGE_PROMPT: [Brief description for image generation]`;

    const result = await generateText({
      model: AI_CONFIG.chatModel,
      providerOptions: AI_CONFIG.providerOptions,
      maxOutputTokens: AI_CONFIG.maxOutputTokens.brief,
      prompt,
    });

    const text = result.text.trim();
    if (text === "") {
      return null;
    }

    const typeMatch = text.match(/TYPE:\s*(STANDARD|EVENT|OFFER|ALERT)/i);
    const contentMatch = text.match(/CONTENT:\s*([\s\S]+?)(?=IMAGE_PROMPT:|$)/);
    const imageMatch = text.match(/IMAGE_PROMPT:\s*([\s\S]+?)$/);

    const topicType = (typeMatch?.[1]?.toUpperCase() ?? "STANDARD") as
      | "STANDARD"
      | "EVENT"
      | "OFFER"
      | "ALERT";
    const rawContent = contentMatch?.[1]?.trim() ?? text;
    const content = sanitizeRatingClaims(rawContent, ctx.averageRating);
    const fallbackBusiness =
      ctx.dna.businessType ?? ctx.primaryCategory ?? "business";
    const imagePrompt =
      imageMatch?.[1]?.trim() ?? `Professional photo of ${fallbackBusiness}`;

    return {
      content,
      topicType,
      imagePrompt,
      usage: {
        inputTokens: result.usage?.inputTokens ?? 0,
        outputTokens: result.usage?.outputTokens ?? 0,
      },
    };
  } catch (error) {
    logError("Error generating post suggestion:", error);
    return null;
  }
}

// ============================================================================
// Media Helper
// ============================================================================

async function pickPhotoUrl(
  locationId: string,
  usedUrls: Array<string | null>,
): Promise<string | null> {
  const allPhotos = await db
    .select({
      googleUrl: media.googleUrl,
      supabaseUrl: media.supabaseUrl,
    })
    .from(media)
    .where(
      and(
        eq(media.locationId, locationId),
        eq(media.mediaFormat, "PHOTO"),
        ne(media.category, "LOGO"),
      ),
    );

  const unusedPhotos = allPhotos.filter(
    (photo) => !usedUrls.includes(photo.supabaseUrl ?? photo.googleUrl),
  );
  const availablePhotos = unusedPhotos.length > 0 ? unusedPhotos : allPhotos;

  if (availablePhotos.length === 0) return null;

  const randomPhoto =
    availablePhotos[Math.floor(Math.random() * availablePhotos.length)];

  return randomPhoto?.supabaseUrl ?? randomPhoto?.googleUrl ?? null;
}

// ============================================================================
// Per-Location Brief Generation (Single Source of Truth)
// ============================================================================

export async function generateDailyBrief(
  options: GenerateBriefOptions,
): Promise<GenerateBriefResult> {
  const { locationId } = options;
  const maxDrafts = options.maxDrafts ?? MAX_DRAFTS_PER_LOCATION;
  const maxPosts = options.maxPosts ?? 1;
  const countDraftsAsReplies = options.countDraftsAsReplies ?? false;

  try {
    // 1. Get location with Business DNA and account owner
    const [locationData] = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
        primaryCategory: locations.primaryCategory,
        description: locations.description,
        address: locations.address,
        averageRating: locations.averageRating,
        totalReviewCount: locations.totalReviewCount,
        profileId: googleAccounts.profileId,
        dna: businessDna,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .leftJoin(businessDna, eq(businessDna.locationId, locations.id))
      .where(eq(locations.id, locationId))
      .limit(1);

    if (locationData === null || locationData === undefined) {
      return {
        success: false,
        error: "Location not found",
      };
    }

    const targetUserId = options.userId ?? locationData.profileId;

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

    // 2. Find unreplied reviews from last 48 hours using reviewDate
    // Never select whole review rows (avoids 768-dim embeddings to minimize DB cost)
    const lookbackHours = options.lookbackHours ?? 48;
    const lookbackDate = new Date(Date.now() - lookbackHours * 60 * 60 * 1000);

    const unrepliedReviews =
      maxDrafts > 0
        ? await db
            .select({
              id: reviews.id,
              reviewerName: reviews.reviewerName,
              starRating: reviews.starRating,
              comment: reviews.comment,
              reply: reviews.reply,
              reviewDate: reviews.reviewDate,
            })
            .from(reviews)
            .where(
              and(
                eq(reviews.locationId, locationId),
                eq(reviews.isReplied, false),
                gte(reviews.reviewDate, lookbackDate),
              ),
            )
            .orderBy(desc(reviews.starRating))
            .limit(maxDrafts)
        : [];

    let draftsCreated = 0;
    let draftsSkipped = 0;
    let totalInputTokens = 0;
    let totalOutputTokens = 0;

    if (unrepliedReviews.length > 0) {
      const candidateReviewIds = unrepliedReviews.map((r) => r.id);

      // Single inArray queries for existing drafts and agent actions (replaces per-review lookup)
      const actionReviewId = sql<
        string | null
      >`${agentActions.actionData}->>'reviewId'`;
      const [existingDraftRows, existingActionRows] = await Promise.all([
        db
          .select({ reviewId: reviewDrafts.reviewId })
          .from(reviewDrafts)
          .where(
            and(
              eq(reviewDrafts.locationId, locationId),
              inArray(reviewDrafts.reviewId, candidateReviewIds),
            ),
          )
          .limit(candidateReviewIds.length),
        db
          .select({
            reviewId: actionReviewId,
          })
          .from(agentActions)
          .where(
            and(
              eq(agentActions.locationId, locationId),
              eq(agentActions.actionType, "reply_to_review"),
              inArray(actionReviewId, candidateReviewIds),
            ),
          )
          .limit(candidateReviewIds.length),
      ]);

      const existingDraftIds = new Set(
        existingDraftRows.map((d) => d.reviewId).filter(Boolean),
      );
      const existingActionIds = new Set(
        existingActionRows
          .map((a) => a.reviewId)
          .filter((id): id is string => id !== null && id.trim() !== ""),
      );

      for (const review of unrepliedReviews) {
        if (draftsCreated >= maxDrafts) {
          break;
        }

        const hasSavedReply =
          typeof review.reply === "string" && review.reply.trim() !== "";

        if (
          hasSavedReply ||
          existingDraftIds.has(review.id) ||
          existingActionIds.has(review.id)
        ) {
          draftsSkipped++;
          continue;
        }

        const draft = await generateReplyDraft(
          {
            id: review.id,
            reviewerName:
              (review.reviewerName ?? "") !== ""
                ? review.reviewerName
                : "Customer",
            starRating: review.starRating,
            comment: review.comment,
          },
          {
            locationName: locationData.locationName,
            businessType: dna.businessType,
            voiceTone: dna.voiceTone,
            languageStyle: dna.languageStyle,
            useEmojis: dna.useEmojis,
            keyServices: dna.keyServices,
          },
        );

        if (draft !== null && draft.reply !== "") {
          await db.insert(reviewDrafts).values({
            reviewId: review.id,
            locationId: locationId,
            draftReply: draft.reply,
            confidence: draft.confidence.toString(),
            status: "pending",
          });

          draftsCreated++;
          if (draft.usage) {
            totalInputTokens += draft.usage.inputTokens;
            totalOutputTokens += draft.usage.outputTokens;
          }

          if (countDraftsAsReplies && targetUserId) {
            try {
              await trackAIUsage({
                userId: targetUserId,
                locationId,
                actionType: "reply",
                modelName: CLAUDE_MODEL_ID,
                tokensInput: draft.usage?.inputTokens ?? 0,
                tokensOutput: draft.usage?.outputTokens ?? 0,
                metadata: {
                  reviewId: review.id,
                  source: "weekly_brief",
                },
              });
            } catch (err) {
              logError(
                "[Daily Brief Service] Error tracking reply usage:",
                err,
              );
            }
          }
        } else {
          draftsSkipped++;
        }
      }
    }

    // 3. Generate suggested post if no pending post in last 7 days
    let postsCreated = 0;

    if (maxPosts > 0) {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const recentPendingPosts = await db
        .select({ id: suggestedPosts.id })
        .from(suggestedPosts)
        .where(
          and(
            eq(suggestedPosts.locationId, locationId),
            eq(suggestedPosts.status, "pending"),
            gte(suggestedPosts.createdAt, sevenDaysAgo),
          ),
        )
        .limit(1);

      if (recentPendingPosts.length === 0) {
        const [trackedKeywords, recentPosts] = await Promise.all([
          db
            .select({ term: keywords.term })
            .from(keywords)
            .where(
              and(
                eq(keywords.locationId, locationId),
                eq(keywords.isActive, true),
              ),
            )
            .limit(10),
          db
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
            .limit(5),
        ]);

        const seoKeywords = trackedKeywords.map((k) => k.term);
        const recentPostTopics = recentPosts
          .map((p) =>
            p.content !== null && p.content !== undefined && p.content !== ""
              ? p.content.slice(0, 60) + "..."
              : "",
          )
          .filter((s) => s !== "");

        const addressObj = locationData.address as Record<
          string,
          string
        > | null;
        const locality = addressObj?.locality ?? null;
        const cityVal = addressObj?.city ?? null;
        const adminArea = addressObj?.administrativeArea ?? null;
        const city =
          locality !== null && locality !== undefined && locality !== ""
            ? locality
            : cityVal !== null && cityVal !== undefined && cityVal !== ""
              ? cityVal
              : adminArea !== null &&
                  adminArea !== undefined &&
                  adminArea !== ""
                ? adminArea
                : null;

        const postSuggestion = await generatePostSuggestion({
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

        if (postSuggestion !== null && postSuggestion.content !== "") {
          if (targetUserId) {
            try {
              await trackAIUsage({
                userId: targetUserId,
                locationId,
                actionType: "daily_brief",
                modelName: CLAUDE_MODEL_ID,
                tokensInput: postSuggestion.usage?.inputTokens ?? 0,
                tokensOutput: postSuggestion.usage?.outputTokens ?? 0,
                metadata: {
                  source: "daily_brief",
                  topicType: postSuggestion.topicType,
                },
              });
            } catch (err) {
              logError("[Daily Brief Service] Error tracking post usage:", err);
            }
          }

          const recentlyUsedImages = await db
            .select({ imageUrl: suggestedPosts.imageUrl })
            .from(suggestedPosts)
            .where(
              and(
                eq(suggestedPosts.locationId, locationId),
                gte(suggestedPosts.createdAt, sevenDaysAgo),
              ),
            );

          const usedUrls = recentlyUsedImages
            .map((r) => r.imageUrl)
            .filter((url) => url !== null);

          const imageUrl = await pickPhotoUrl(locationId, usedUrls);

          await db.insert(suggestedPosts).values({
            locationId,
            content: postSuggestion.content,
            topicType: postSuggestion.topicType,
            imagePrompt: postSuggestion.imagePrompt,
            imageUrl,
            status: "pending",
            scheduledFor: null,
          });

          postsCreated = 1;
        }
      }
    }

    // 4. Record aggregated token usage per location (for paid daily runs only)
    if (
      !countDraftsAsReplies &&
      targetUserId &&
      (totalInputTokens > 0 || totalOutputTokens > 0)
    ) {
      try {
        await trackAIUsage({
          userId: targetUserId,
          locationId,
          actionType: "daily_brief",
          modelName: CLAUDE_MODEL_ID,
          tokensInput: totalInputTokens,
          tokensOutput: totalOutputTokens,
          metadata: {
            draftsCreated,
            postsCreated,
          },
        });
      } catch (err) {
        logError("[Daily Brief Service] Error tracking AI usage:", err);
      }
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
