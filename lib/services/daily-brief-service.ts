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
  suggestedPosts,
  businessDna,
  media,
} from "@/lib/db/schema";
import { eq, and, desc, gte, ne, sql } from "drizzle-orm";
import { generateText } from "ai";
import { AI_CONFIG } from "@/lib/ai/config";
import { logError } from "@/lib/logger/newrelic";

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
    const rating = review.starRating || 3;
    const comment = review.comment || "No comment provided";

    const prompt = `You are a professional business owner responding to a Google review.

**Review Details:**
- Rating: ${rating}/5 stars
- Reviewer: ${review.reviewerName}
- Comment: "${comment}"

**Business DNA:**
- Voice Tone: ${dna.voiceTone || "Professional"}
- Language Style: ${dna.languageStyle || "Formal"}
- Use Emojis: ${dna.useEmojis ? "Yes" : "No"}
- Key Services: ${dna.keyServices?.join(", ") || "N/A"}

Generate a reply that:
1. Thanks the reviewer
2. Addresses their specific feedback
3. Matches the business voice and tone
4. Is concise (2-3 sentences)
5. ${dna.useEmojis ? "Includes appropriate emojis" : "No emojis"}

Reply:`;

    const result = await generateText({
      model: AI_CONFIG.chatModel,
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
 * Helper: Generate Post Suggestion
 */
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
- Voice Tone: ${dna.voiceTone || "Professional"}
- Language Style: ${dna.languageStyle || "Formal"}
- Use Emojis: ${dna.useEmojis ? "Yes" : "No"}
- Key Services: ${dna.keyServices?.join(", ") || "N/A"}

Create an engaging post (100-150 words) that:
1. Highlights one of the key services or a general benefit
2. Encourages customer engagement
3. Matches the business voice and tone
4. ${dna.useEmojis ? "Includes relevant emojis" : "No emojis"}

Post:`;

    const result = await generateText({
      model: AI_CONFIG.chatModel,
      prompt,
      temperature: 0.8,
    });

    return result.text.trim();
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
        dna: businessDna,
      })
      .from(locations)
      .leftJoin(businessDna, eq(businessDna.locationId, locations.id))
      .where(eq(locations.id, locationId))
      .limit(1);

    if (!locationData) {
      return {
        success: false,
        error: "Location not found",
      };
    }

    const dna = locationData.dna || {
      voiceTone: "Professional",
      languageStyle: "Formal",
      useEmojis: false,
      keyServices: null,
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

      // Generate AI reply
      const aiReply = await generateReplyDraft(
        {
          id: review.id,
          reviewerName: review.reviewerName || "Customer",
          starRating: review.starRating,
          comment: review.comment,
        },
        dna,
      );

      if (!aiReply) {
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

    // 4. Generate one post suggestion with a random business photo
    let postsCreated = 0;
    const postContent = await generatePostSuggestion(
      locationData.locationName,
      dna,
    );

    if (postContent) {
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
