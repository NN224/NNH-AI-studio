// app/actions/ai-reply.ts
"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { generateReviewReply } from "@/lib/ai/generate-reply";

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
  "generateAIResponse",
  generateReplySchema,
  async (input, user) => {
    const startTime = Date.now();

    console.log("\n💬 [AI Reply] Starting generation", {
      timestamp: new Date().toISOString(),
      userId: user.id,
      userEmail: user.email,
      reviewerName: input.reviewerName,
      rating: input.rating,
      businessName: input.businessName,
      hasComment: !!input.comment,
    });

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
      console.log("✅ [AI Reply] Generation successful", {
        userId: user.id,
        replyLength: result.reply?.length || 0,
        duration: `${duration}ms`,
      });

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
// Legacy Wrappers (for backward compatibility)
// ============================================================================

/**
 * @deprecated Use `generateAIResponse` Safe Action directly
 * Legacy wrapper for backward compatibility
 */
export async function generateAIResponseAction(
  reviewerName: string,
  comment: string | null,
  rating: number,
  businessName: string
): Promise<GenerateAIResponseResult> {
  try {
    const result = await generateAIResponse({
      reviewerName,
      comment,
      rating,
      businessName,
    });
    return {
      success: true,
      reply: result.reply,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to generate AI response",
    };
  }
}
