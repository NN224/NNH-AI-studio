// app/actions/ai-reply.ts
"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { generateReviewReply } from "@/lib/ai/generate-reply";

const generateReplySchema = z.object({
  reviewerName: z.string().min(1, "Reviewer name is required"),
  comment: z.string().nullable(),
  rating: z.number().min(1).max(5),
  businessName: z.string().min(1, "Business name is required"),
});

interface GenerateAIResponseResult {
  success: boolean;
  reply?: string;
  error?: string;
}

/**
 * Server action to generate an AI-powered review reply
 */
export async function generateAIResponseAction(
  reviewerName: string,
  comment: string | null,
  rating: number,
  businessName: string
): Promise<GenerateAIResponseResult> {
  try {
    // 1. Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Please log in to use AI features.",
      };
    }

    // 2. Validate input
    const validation = generateReplySchema.safeParse({
      reviewerName,
      comment,
      rating,
      businessName,
    });

    if (!validation.success) {
      return {
        success: false,
        error: validation.error.errors[0]?.message ?? "Invalid input",
      };
    }

    // 3. Generate AI reply
    const result = await generateReviewReply(
      {
        reviewerName: validation.data.reviewerName,
        comment: validation.data.comment,
        rating: validation.data.rating,
      },
      validation.data.businessName
    );

    if (!result.success) {
      return {
        success: false,
        error: result.error ?? "Failed to generate AI response",
      };
    }

    return {
      success: true,
      reply: result.reply,
    };
  } catch (error) {
    console.error("Generate AI response error:", error);
    return {
      success: false,
      error: "An unexpected error occurred. Please try again.",
    };
  }
}
