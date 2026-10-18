"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { eq, and, desc, sql } from "drizzle-orm";
import {
  locations,
  reviews,
  reviewDrafts,
  agentActions,
  suggestedPosts,
  businessDna,
} from "@/lib/db/schema";
import { generateText } from "ai";
import { AI_CONFIG } from "@/lib/ai/config";
import { revalidatePath } from "next/cache";
import { assertFeature } from "@/lib/billing-gate";
import { ERROR_CODES } from "@/lib/errors";
import { calculateReplyConfidence } from "@/lib/ai/reply-confidence";
import { logError, logInfo, logWarn } from "@/lib/logger";
import { extractReviewIdFromActionData } from "@/lib/reviews/review-agent-actions";

// ============================================================================
// Schemas
// ============================================================================

const triggerDailyBriefSchema = z.object({
  locationId: z.uuid({ message: "Invalid location ID" }),
});

// ============================================================================
// Helper: Generate AI Reply Draft
// ============================================================================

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

Reply:`;

    const result = await generateText({
      model: AI_CONFIG.chatModel,
      providerOptions: AI_CONFIG.providerOptions,
      maxOutputTokens: AI_CONFIG.maxOutputTokens.brief,
      prompt,
      temperature: 0.7,
    });

    const reply = result.text.trim();
    const confidence = calculateReplyConfidence(rating, reply);

    return { reply, confidence };
  } catch (error) {
    logError("Error generating reply draft:", error);
    return null;
  }
}

// ============================================================================
// Helper: Generate Post Suggestion
// ============================================================================

async function generatePostSuggestion(
  locationName: string,
  dna: {
    voiceTone: string | null;
    languageStyle: string | null;
    useEmojis: boolean | null;
    keyServices: string[] | null;
  },
): Promise<string | null> {
  try {
    const prompt = `You are creating a Google Business Post for "${locationName}".

**Business DNA:**
- Voice Tone: ${(dna.voiceTone ?? "") !== "" ? dna.voiceTone : "Professional"}
- Language Style: ${(dna.languageStyle ?? "") !== "" ? dna.languageStyle : "Formal"}
- Use Emojis: ${dna.useEmojis === true ? "Yes" : "No"}
- Key Services: ${dna.keyServices !== null && dna.keyServices !== undefined && Array.isArray(dna.keyServices) && dna.keyServices.length > 0 ? dna.keyServices.join(", ") : "N/A"}

Create an engaging post (100-150 words) that:
1. Highlights one of the key services or a general benefit
2. Encourages customer engagement
3. Matches the business voice and tone
4. ${dna.useEmojis === true ? "Includes relevant emojis" : "No emojis"}

Post:`;

    const result = await generateText({
      model: AI_CONFIG.chatModel,
      providerOptions: AI_CONFIG.providerOptions,
      maxOutputTokens: AI_CONFIG.maxOutputTokens.brief,
      prompt,
      temperature: 0.8,
    });

    return result.text.trim();
  } catch (error) {
    logError("Error generating post suggestion:", error);
    return null;
  }
}

// ============================================================================
// Main Action: Trigger Daily Brief On-Demand
// ============================================================================

/**
 * Trigger Daily Brief generation on-demand for a specific location
 *
 * This is called when a new user first visits the Overview page
 * and we want to immediately generate AI suggestions instead of
 * waiting for the morning cron job.
 *
 * @example
 * ```tsx
 * const result = await triggerDailyBrief({ locationId: "..." });
 * if (result.success) {
 *   console.warn(`Generated ${result.data.draftsCreated} drafts`);
 * }
 * ```
 */
export const triggerDailyBrief = createSafeAction(
  triggerDailyBriefSchema,
  async (input, ctx) => {
    const { user, db: dbClient, requestId, helpers } = ctx;

    logWarn("🚀 [Daily Brief On-Demand] Starting", {
      requestId,
      userId: user.id,
      locationId: input.locationId,
    });

    // 1. Verify ownership
    const isOwner = await helpers.verifyLocationOwnership(input.locationId);
    if ((isOwner ?? false) !== true) {
      throw new Error(ERROR_CODES.PERMISSION_DENIED);
    }

    // 2. Daily brief is a Pro feature
    await assertFeature(user.id, "dailyBrief");

    // 3. Get location with Business DNA
    const [locationData] = await dbClient
      .select({
        id: locations.id,
        locationName: locations.locationName,
        dna: businessDna,
      })
      .from(locations)
      .leftJoin(businessDna, eq(businessDna.locationId, locations.id))
      .where(eq(locations.id, input.locationId))
      .limit(1);

    if (locationData === undefined || locationData === null) {
      throw new Error(ERROR_CODES.PERMISSION_DENIED);
    }

    const dna = locationData.dna ?? {
      voiceTone: "Professional",
      languageStyle: "Formal",
      useEmojis: false,
      keyServices: null,
    };

    // 3. Find unreplied reviews from last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const unrepliedReviews = await dbClient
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
          eq(reviews.locationId, input.locationId),
          eq(reviews.isReplied, false),
          sql`${reviews.reviewDate} >= ${thirtyDaysAgo.toISOString()}`,
        ),
      )
      .orderBy(desc(reviews.reviewDate))
      .limit(5); // Max 5 drafts for onboarding

    logWarn(
      `📊 [Daily Brief] Found ${unrepliedReviews.length} unreplied reviews`,
    );

    const existingReplyActions = await dbClient
      .select({
        actionData: agentActions.actionData,
      })
      .from(agentActions)
      .where(
        and(
          eq(agentActions.locationId, input.locationId),
          eq(agentActions.actionType, "reply_to_review"),
        ),
      );

    const existingReplyActionReviewIds = new Set(
      existingReplyActions
        .map((action) => extractReviewIdFromActionData(action.actionData))
        .filter((reviewId): reviewId is string => reviewId !== null),
    );

    // 4. Generate reply drafts
    let draftsCreated = 0;
    for (const review of unrepliedReviews) {
      const existingDraft = await dbClient
        .select({ id: reviewDrafts.id })
        .from(reviewDrafts)
        .where(eq(reviewDrafts.reviewId, review.id))
        .limit(1);

      const hasSavedReply =
        typeof review.reply === "string" && review.reply.trim() !== "";

      if (
        existingDraft.length > 0 ||
        hasSavedReply ||
        existingReplyActionReviewIds.has(review.id)
      ) {
        continue;
      }

      const draft = await generateReplyDraft(review, dna);

      if (
        draft !== undefined &&
        draft !== null &&
        (draft.reply ?? "").trim() !== ""
      ) {
        await dbClient.insert(reviewDrafts).values({
          reviewId: review.id,
          locationId: input.locationId,
          draftReply: draft.reply,
          confidence: draft.confidence.toString(),
          status: "pending",
        });

        draftsCreated++;
      }

      // Rate limiting - 1 second between generations
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    logInfo(`✅ [Daily Brief] Created ${draftsCreated} reply drafts`);

    // 5. Generate one post suggestion
    let postsCreated = 0;
    const postContent = await generatePostSuggestion(
      locationData.locationName,
      dna,
    );

    if (
      postContent !== undefined &&
      postContent !== null &&
      (postContent ?? "").trim() !== ""
    ) {
      // Calculate suggested schedule (tomorrow at 10 AM)
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);

      await dbClient.insert(suggestedPosts).values({
        locationId: input.locationId,
        content: postContent,
        topicType: "STANDARD",
        scheduledFor: tomorrow.toISOString(),
        status: "pending",
      });

      postsCreated = 1;
    }

    logInfo(`✅ [Daily Brief] Created ${postsCreated} post suggestion`);

    // 6. Revalidate overview page
    revalidatePath(`/dashboard/locations/${input.locationId}`);

    logInfo("🎉 [Daily Brief On-Demand] Complete", {
      requestId,
      draftsCreated,
      postsCreated,
    });

    return {
      draftsCreated,
      postsCreated,
      totalGenerated: draftsCreated + postsCreated,
    };
  },
);
