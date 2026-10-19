/**
 * NNH AI Studio - Daily Brief Generator
 *
 * Automated function that runs every morning to:
 * 1. Find new reviews without replies
 * 2. Generate AI reply drafts
 * 3. Generate post suggestions
 * 4. Save to database for user approval
 *
 * This ensures users always have fresh suggestions waiting when they log in.
 */

import { inngest } from "@/lib/inngest/client";
import { db } from "@/lib/db";
import {
  locations,
  reviews,
  reviewDrafts,
  agentActions,
  suggestedPosts,
  businessDna,
  profiles,
  googleAccounts,
  media,
} from "@/lib/db/schema";
import { eq, and, desc, gte, ne, inArray, sql, lt } from "drizzle-orm";
import { generateText } from "ai";
import { AI_CONFIG } from "@/lib/ai/config";
import { logError, logInfo, logWarn } from "@/lib/logger";
import { getEntitlementsForProfile } from "@/app/data/subscription";
import { sanitizeRatingClaims } from "@/lib/services/daily-brief-service";

// ============================================================================
// Types
// ============================================================================

interface LocationWithDna {
  id: string;
  locationName: string;
  googleLocationId: string;
  accountId: string;
  profileId: string;
  averageRating: string | null;
  totalReviewCount: number | null;
  dna: {
    id: string;
    voiceTone: string;
    languageStyle: string;
    useEmojis: boolean;
    businessType: string;
    keyServices: string[];
  } | null;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get all active locations with their Business DNA
 */
async function getActiveLocations(): Promise<LocationWithDna[]> {
  const results = await db
    .select({
      id: locations.id,
      locationName: locations.locationName,
      googleLocationId: locations.googleLocationId,
      accountId: locations.accountId,
      profileId: googleAccounts.profileId,
      averageRating: locations.averageRating,
      totalReviewCount: locations.totalReviewCount,
      dnaId: businessDna.id,
      voiceTone: businessDna.voiceTone,
      languageStyle: businessDna.languageStyle,
      useEmojis: businessDna.useEmojis,
      businessType: businessDna.businessType,
      keyServices: businessDna.keyServices,
    })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
    .leftJoin(businessDna, eq(locations.id, businessDna.locationId))
    .where(and(eq(profiles.isDeleted, false), eq(profiles.isSuspended, false)));

  return results.map((r) => ({
    id: r.id,
    locationName: r.locationName,
    googleLocationId: r.googleLocationId,
    accountId: r.accountId,
    profileId: r.profileId,
    averageRating: r.averageRating,
    totalReviewCount: r.totalReviewCount,
    dna:
      r.dnaId !== undefined && r.dnaId !== null && r.dnaId !== ""
        ? {
            id: r.dnaId,
            voiceTone: r.voiceTone ?? "friendly",
            languageStyle: r.languageStyle ?? "modern",
            useEmojis: r.useEmojis ?? true,
            businessType: r.businessType ?? "business",
            keyServices: Array.isArray(r.keyServices)
              ? (r.keyServices as string[])
              : [],
          }
        : null,
  }));
}

/**
 * Keep only locations whose owner's plan includes the daily brief.
 * Entitlements are fetched once per profile.
 */
async function filterDailyBriefLocations(
  candidates: LocationWithDna[],
): Promise<LocationWithDna[]> {
  const allowedByProfile = new Map<string, boolean>();

  for (const location of candidates) {
    if (!allowedByProfile.has(location.profileId)) {
      const entitlements = await getEntitlementsForProfile(location.profileId);
      allowedByProfile.set(
        location.profileId,
        entitlements.features.dailyBrief,
      );
    }
  }

  return candidates.filter(
    (location) => allowedByProfile.get(location.profileId) === true,
  );
}

/** Max review drafts generated per location per day */
const MAX_DRAFTS_PER_LOCATION = 5;

/**
 * Get unreplied reviews from the last 48 hours (only the first
 * MAX_DRAFTS_PER_LOCATION are ever processed, so only those are read)
 */
async function getUnrepliedReviews(locationId: string): Promise<
  Array<{
    id: string;
    reviewerName: string;
    starRating: number | null;
    comment: string | null;
    reply: string | null;
  }>
> {
  const twoDaysAgo = new Date();
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

  return db
    .select({
      id: reviews.id,
      reviewerName: reviews.reviewerName,
      starRating: reviews.starRating,
      comment: reviews.comment,
      reply: reviews.reply,
    })
    .from(reviews)
    .where(
      and(
        eq(reviews.locationId, locationId),
        eq(reviews.isReplied, false),
        gte(reviews.createdAt, twoDaysAgo),
      ),
    )
    .orderBy(desc(reviews.starRating)) // Process low ratings first
    .limit(MAX_DRAFTS_PER_LOCATION);
}

/**
 * Of the given review ids, return those that already have a reply_to_review
 * agent action. Filtering on actionData->>'reviewId' in SQL bounds the rows
 * to the (at most MAX_DRAFTS_PER_LOCATION) candidate reviews and reads only
 * the id string, not the whole jsonb or the location's full action history.
 */
async function getReviewIdsWithReplyAction(
  locationId: string,
  reviewIds: string[],
): Promise<Set<string>> {
  if (reviewIds.length === 0) {
    return new Set();
  }

  const actionReviewId = sql<
    string | null
  >`${agentActions.actionData}->>'reviewId'`;
  const rows = await db
    .select({ reviewId: actionReviewId })
    .from(agentActions)
    .where(
      and(
        eq(agentActions.locationId, locationId),
        eq(agentActions.actionType, "reply_to_review"),
        inArray(actionReviewId, reviewIds),
      ),
    );

  return new Set(
    rows
      .map((row) => row.reviewId)
      .filter((id): id is string => id !== null && id.trim() !== ""),
  );
}

/**
 * Pick a random non-logo photo URL for a location, preferring photos not used
 * in the last 7 days; falls back to all photos when every one was used.
 */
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

  const randomPhoto =
    availablePhotos[Math.floor(Math.random() * availablePhotos.length)];

  return randomPhoto?.supabaseUrl ?? randomPhoto?.googleUrl ?? null;
}

/**
 * Check if a draft already exists for this review
 */
async function hasDraftForReview(reviewId: string): Promise<boolean> {
  const existing = await db
    .select({ id: reviewDrafts.id })
    .from(reviewDrafts)
    .where(eq(reviewDrafts.reviewId, reviewId))
    .limit(1);

  return existing.length > 0;
}

/**
 * Generate AI reply for a review
 */
async function generateReplyDraft(
  review: {
    id: string;
    reviewerName: string;
    starRating: number | null;
    comment: string | null;
  },
  location: LocationWithDna,
): Promise<{ reply: string; confidence: number }> {
  const rating = review.starRating ?? 3;
  const isPositive = rating >= 4;
  const isNegative = rating <= 2;

  // Build prompt based on Business DNA
  const toneMap = {
    formal: "professional and courteous",
    casual: "friendly and relaxed",
    friendly: "warm and welcoming",
    witty: "clever and engaging",
    empathetic: "understanding and compassionate",
  };

  const vt = location.dna?.voiceTone;
  const tone =
    vt !== undefined && vt !== null && vt !== ""
      ? toneMap[vt as keyof typeof toneMap]
      : "professional";

  const bt = location.dna?.businessType;
  const businessType =
    bt !== undefined && bt !== null && bt !== "" ? bt : "business";

  const prompt = `You are crafting a reply to a customer review for "${location.locationName}", a ${businessType}.

**Voice Guidelines:**
- Tone: ${tone}
- Style: ${location.dna?.languageStyle ?? "modern"}
- Emojis: ${(location.dna?.useEmojis ?? false) ? "Use sparingly (1-2 max)" : "Do not use"}
${Array.isArray(location.dna?.keyServices) && location.dna.keyServices.length > 0 ? `- Services: ${location.dna.keyServices.join(", ")}` : ""}

**Review Details:**
- Rating: ${rating}/5 stars
- Reviewer: ${review.reviewerName}
- Comment: "${review.comment ?? "No comment provided"}"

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

  try {
    const result = await generateText({
      model: AI_CONFIG.chatModel,
      providerOptions: AI_CONFIG.providerOptions,
      maxOutputTokens: AI_CONFIG.maxOutputTokens.brief,
      prompt,
      temperature: 0.8, // Higher creativity for more personalized replies
    });

    // Calculate confidence based on rating and comment length
    let confidence = 0.7;

    if (isPositive) {
      confidence = 0.88; // High confidence for positive reviews
    } else if (isNegative) {
      confidence = 0.65; // Lower confidence for negative (needs human review)
    } else {
      confidence = 0.75; // Medium confidence for neutral
    }

    // Adjust based on comment presence
    if (
      review.comment === undefined ||
      review.comment === null ||
      review.comment === ""
    ) {
      confidence -= 0.05; // Lower if no comment to work with
    }

    return {
      reply: result.text.trim(),
      confidence: Math.min(confidence, 0.99), // Cap at 99%
    };
  } catch (error) {
    logError("[Daily Brief] Error generating reply:", error);
    return {
      reply: "",
      confidence: 0,
    };
  }
}

/**
 * Generate post suggestion for a location
 */
async function generatePostSuggestion(location: LocationWithDna): Promise<{
  content: string;
  topicType: "STANDARD" | "EVENT" | "OFFER" | "ALERT";
  imagePrompt: string;
} | null> {
  // Check if we already have a pending post from last 7 days
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const recentPosts: Array<{ id: string }> = await db
    .select({ id: suggestedPosts.id })
    .from(suggestedPosts)
    .where(
      and(
        eq(suggestedPosts.locationId, location.id),
        eq(suggestedPosts.status, "pending"),
        gte(suggestedPosts.createdAt, sevenDaysAgo),
      ),
    )
    .limit(1);

  // Don't generate if there's already a pending post
  if (recentPosts.length > 0) {
    return null;
  }

  // Get recent reviews for context
  const recentReviews = await db
    .select({
      starRating: reviews.starRating,
      comment: reviews.comment,
    })
    .from(reviews)
    .where(eq(reviews.locationId, location.id))
    .orderBy(desc(reviews.createdAt))
    .limit(10);

  const parsedRating =
    location.averageRating !== null &&
    location.averageRating !== undefined &&
    location.averageRating !== ""
      ? parseFloat(location.averageRating)
      : null;
  const ratingDisplay =
    parsedRating !== null && !Number.isNaN(parsedRating)
      ? `${(Math.round(parsedRating * 10) / 10).toFixed(1)}/5 stars`
      : "Not yet rated";
  const reviewCountDisplay = location.totalReviewCount ?? 0;

  const postBusinessType =
    location.dna?.businessType !== undefined &&
    location.dna?.businessType !== null &&
    location.dna?.businessType !== ""
      ? location.dna.businessType
      : "business";
  const prompt = `You are creating a Google Business Post for "${location.locationName}", a ${postBusinessType}.

**Business Context:**
${Array.isArray(location.dna?.keyServices) && location.dna.keyServices.length > 0 ? `- Services: ${location.dna.keyServices.join(", ")}` : ""}
- Verified Average Rating: ${ratingDisplay}
- Total Reviews: ${reviewCountDisplay}
- Voice: ${location.dna?.voiceTone ?? "friendly"}

**Your Task:**
Create an engaging post that:
1. Highlights your services or offers
2. Encourages customer engagement
3. Stays relevant to current season/trends
4. Includes a clear call-to-action

**Post Type:** Choose ONE:
- STANDARD: General update or highlight
- EVENT: Special event or occasion
- OFFER: Promotion or special deal
- ALERT: Important announcement

**Requirements:**
- Length: 50-150 words
- Engaging opening
- Clear benefit to customer
- Call-to-action at end
- ${(location.dna?.useEmojis ?? false) ? "Use 2-3 relevant emojis" : "No emojis"}
- Professional yet approachable
- HARD RULE: Never state a star rating, review count, price, award or statistic other than the exact values provided; if unsure, do not mention numbers.

**Output Format:**
TYPE: [STANDARD/EVENT/OFFER/ALERT]
CONTENT: [Your post text here]
IMAGE_PROMPT: [Brief description for image generation, e.g., "Professional photo of a cafe interior with customers"]`;

  try {
    const result = await generateText({
      model: AI_CONFIG.chatModel,
      providerOptions: AI_CONFIG.providerOptions,
      maxOutputTokens: AI_CONFIG.maxOutputTokens.brief,
      prompt,
      temperature: 0.9, // Higher creativity for varied content
    });

    const text = result.text.trim();

    // Parse the response
    const typeMatch = text.match(/TYPE:\s*(STANDARD|EVENT|OFFER|ALERT)/i);
    const contentMatch = text.match(/CONTENT:\s*([\s\S]+?)(?=IMAGE_PROMPT:|$)/);
    const imageMatch = text.match(/IMAGE_PROMPT:\s*([\s\S]+?)$/);

    const topicType = (typeMatch?.[1]?.toUpperCase() ?? "STANDARD") as
      | "STANDARD"
      | "EVENT"
      | "OFFER"
      | "ALERT";
    const rawContent = contentMatch?.[1]?.trim() ?? text;
    const content = sanitizeRatingClaims(rawContent, location.averageRating);
    const imgBusinessType = location.dna?.businessType;
    const fallbackBusiness =
      imgBusinessType !== undefined &&
      imgBusinessType !== null &&
      imgBusinessType !== ""
        ? imgBusinessType
        : "business";
    const imagePrompt =
      imageMatch?.[1]?.trim() ?? `Professional photo of ${fallbackBusiness}`;

    return {
      content,
      topicType,
      imagePrompt,
    };
  } catch (error) {
    logError("[Daily Brief] Error generating post:", error);
    return null;
  }
}

// ============================================================================
// Main Function
// ============================================================================

export const generateDailyBrief = inngest.createFunction(
  {
    id: "generate-daily-brief",
    name: "Generate Daily Brief (Review Drafts & Post Suggestions)",
    concurrency: {
      limit: 5, // Process 5 locations at a time
    },
  },
  { cron: "0 3 * * *" }, // Daily at 7 AM Dubai time (UTC+4)
  async ({ step }) => {
    logWarn("🌅 [Daily Brief] Starting generation...");

    // Step 1: Get all active locations
    const activeLocations = await step.run("get-active-locations", async () => {
      return filterDailyBriefLocations(await getActiveLocations());
    });

    // Step 2: Expire stale pending suggested posts older than 14 days
    await step.run("expire-stale-suggestions", async () => {
      const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
      await db
        .update(suggestedPosts)
        .set({
          status: "rejected",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(suggestedPosts.status, "pending"),
            lt(suggestedPosts.createdAt, fourteenDaysAgo),
          ),
        );
    });

    // Step 3: Process each location
    const results = await step.run("process-locations", async () => {
      const stats = {
        locationsProcessed: 0,
        draftsCreated: 0,
        postsCreated: 0,
        errors: 0,
      };

      for (const location of activeLocations) {
        try {
          // Get unreplied reviews
          const unrepliedReviews = await getUnrepliedReviews(location.id);

          // Generate drafts for each review (max 5 per location per day)
          const reviewsToProcess = unrepliedReviews.slice(
            0,
            MAX_DRAFTS_PER_LOCATION,
          );
          const existingReplyActionReviewIds =
            await getReviewIdsWithReplyAction(
              location.id,
              reviewsToProcess.map((review) => review.id),
            );

          for (const review of reviewsToProcess) {
            const hasSavedReply =
              typeof review.reply === "string" && review.reply.trim() !== "";

            if (hasSavedReply || existingReplyActionReviewIds.has(review.id)) {
              continue;
            }

            // Skip if draft already exists
            const hasExisting = await hasDraftForReview(review.id);
            if (hasExisting) {
              continue;
            }

            // Generate reply
            const draft = await generateReplyDraft(review, location);

            if (draft.reply) {
              // Save to database
              await db.insert(reviewDrafts).values({
                reviewId: review.id,
                locationId: location.id,
                draftReply: draft.reply,
                confidence: draft.confidence.toString(),
                status: "pending",
              });

              stats.draftsCreated++;
            }

            // Note: Rate limiting handled by inngest concurrency
          }

          // Generate one post suggestion per location
          const postSuggestion = await generatePostSuggestion(location);

          if (postSuggestion) {
            // Pick a random photo from the location's media (exclude LOGO and recently used)
            // Get recently used images from last 7 days to avoid repetition
            const recentlyUsedImages = await db
              .select({ imageUrl: suggestedPosts.imageUrl })
              .from(suggestedPosts)
              .where(
                and(
                  eq(suggestedPosts.locationId, location.id),
                  gte(
                    suggestedPosts.createdAt,
                    new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
                  ),
                ),
              );

            const usedUrls = recentlyUsedImages
              .map((r) => r.imageUrl)
              .filter((url) => url !== null);

            const imageUrl = await pickPhotoUrl(location.id, usedUrls);

            await db.insert(suggestedPosts).values({
              locationId: location.id,
              content: postSuggestion.content,
              topicType: postSuggestion.topicType,
              imagePrompt: postSuggestion.imagePrompt,
              imageUrl,
              status: "pending",
              scheduledFor: null, // User can set this when approving
            });

            stats.postsCreated++;
          }

          stats.locationsProcessed++;

          // Note: Rate limiting handled by inngest concurrency
        } catch (error) {
          logError(
            `❌ [Daily Brief] Error processing location ${location.id}:`,
            error,
          );
          stats.errors++;
        }
      }

      return stats;
    });

    logInfo("✅ [Daily Brief] Generation complete", { results });

    return {
      success: true,
      stats: results,
    };
  },
);
