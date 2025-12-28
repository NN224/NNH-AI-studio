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
  // ✅ إضافة locationId إجباري لجلب الإعدادات
  locationId: z.string().uuid("Location ID is required"), 
  reviewerName: z.string().min(1, "Reviewer name is required"),
  comment: z.string().nullable(),
  rating: z.number().min(1).max(5),
  businessName: z.string().min(1),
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
 * Generate an AI-powered review reply with Brand DNA 🧬
 */
export const generateAIResponse = createSafeAction(
  generateReplySchema,
  async (input, ctx) => {
    const { user } = ctx;
    const startTime = Date.now();

    try {
      // 1. Fetch Location Settings (DNA) from Database 🧬
      // نحتاج لجلب الإعدادات لنعرف "شخصية" البزنس
      const locationData = await ctx.db
        .select({ settings: locations.settings })
        .from(locations)
        .where(eq(locations.id, input.locationId))
        .limit(1);

      const settings = locationData[0]?.settings || null;

      // 2. Generate AI reply passing the settings
      const result = await generateReviewReply(
        {
          reviewerName: input.reviewerName,
          comment: input.comment,
          rating: input.rating,
        },
        input.businessName,
        settings // ✅ تمرير الإعدادات هنا
      );

      if (!result.success) {
        throw new Error(result.error ?? "Failed to generate AI response");
      }

      return { reply: result.reply };

    } catch (error) {
      console.error("❌ [AI Reply] Generation failed", {
        userId: user.id,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error; // Let the client handle the error toast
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

