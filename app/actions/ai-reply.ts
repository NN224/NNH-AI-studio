// app/actions/ai-reply.ts
"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { generateReviewReply } from "@/lib/ai/generate-reply";
import { db } from "@/lib/db";
import { locations, reviews } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// ============================================================================
// Zod Schemas
// ============================================================================

const generateReplySchema = z.object({
  reviewerName: z.string().min(1, "Reviewer name is required"),
  comment: z.string().nullable(),
  rating: z.number().min(1, "Rating is required").max(5, "Rating must be between 1 and 5"),
  businessName: z.string().min(1, "Business name is required"),
});

interface GenerateAIResponseResult {
  success: boolean;
  reply?: string;
  error?: string;
}

// ============================================================================
// Safe Actions
// ============================================================================

/**
 * Generate an AI-powered review reply
 * Note: This action doesn't require location ownership verification as it only
 * uses AI to generate text based on provided review data (no database access)
 */
export const generateAIResponse = createSafeAction(
  generateReplySchema,
  async (input, ctx) => {
    const { user } = ctx;
    const startTime = Date.now();

    try {
      // Generate AI reply using the AI adapter
      const result = await generateReviewReply(
        {
          reviewerName: input.reviewerName,
          comment: input.comment,
          rating: input.rating,
        },
        input.businessName
      );

      if (!result.success) {
        console.error("❌ [AI Reply] Generation failed", {
          userId: user.id,
          error: result.error,
        });
        throw new Error(result.error ?? "Failed to generate AI response");
      }

      const duration = Date.now() - startTime;

      return { reply: result.reply };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error("❌ [AI Reply] Generation failed", {
        timestamp: new Date().toISOString(),
        userId: user.id,
        reviewerName: input.reviewerName,
        rating: input.rating,
        duration: `${duration}ms`,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }
);

// ============================================================================
// Generate Reply Action (with DNA Context)
// ============================================================================

const generateReplyWithContextSchema = z.object({
  reviewId: z.string().uuid(),
  locationId: z.string().uuid(), // تأكد من تمرير هذا من الواجهة
});

export const generateReplyAction = createSafeAction(
  generateReplyWithContextSchema,
  async (input, ctx) => {
    // 1. Fetch Review & Location Data + SETTINGS 🧬
    const data = await ctx.db
      .select({
        review: reviews,
        locationName: locations.locationName,
        settings: locations.settings, // ✅ جلب الإعدادات (DNA)
      })
      .from(reviews)
      .innerJoin(locations, eq(reviews.locationId, locations.id))
      .where(eq(reviews.id, input.reviewId))
      .limit(1);

    if (!data.length) throw new Error("Review not found");

    const { review, locationName, settings } = data[0];

    // 2. Call AI with DNA Context
    const result = await generateReviewReply(
      {
        reviewerName: review.reviewerName,
        comment: review.comment,
        rating: review.starRating,
      },
      locationName,
      settings // ✅ تمرير الإعدادات هنا
    );

    if (!result.success) {
      throw new Error(result.error || "Failed to generate reply");
    }

    return { reply: result.reply };
  }
);

// ============================================================================
// Legacy Wrappers (for backward compatibility)
// ============================================================================

