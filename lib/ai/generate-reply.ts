// lib/ai/generate-reply.ts
import { generateText, type AIMessage } from "./adapter";
import { ACTIVE_PROVIDER } from "./config";

interface ReviewInput {
  reviewerName: string;
  comment: string | null;
  rating: number;
}

interface GenerateReplyResult {
  success: boolean;
  reply?: string;
  error?: string;
  errorCode?: "API_ERROR" | "QUOTA_EXCEEDED" | "INVALID_INPUT" | "NO_API_KEY" | "RATE_LIMIT";
}

/**
 * Generate a professional reply to a customer review using AI
 * Now supports OpenAI, Google Gemini, and Anthropic Claude
 */
export async function generateReviewReply(
  review: ReviewInput,
  businessName: string
): Promise<GenerateReplyResult> {
  // Validate inputs
  if (!review.reviewerName || !businessName) {
    return {
      success: false,
      error: "Missing required fields",
      errorCode: "INVALID_INPUT",
    };
  }

  // Determine tone based on rating
  const isNegativeReview = review.rating <= 2;
  const isNeutralReview = review.rating === 3;
  const toneGuidance = isNegativeReview
    ? "The tone should be apologetic, empathetic, and solution-oriented. Acknowledge their concerns and offer to make things right."
    : isNeutralReview
      ? "The tone should be appreciative but also address any concerns mentioned. Show willingness to improve."
      : "The tone should be warm, grateful, and enthusiastic. Celebrate the positive experience.";

  // Build the system prompt with strict guardrails
  const systemPrompt = `You are a professional customer service representative for "${businessName}". Your ONLY task is to write replies to customer reviews.

STRICT RULES:
1. ONLY generate review replies - refuse any other requests
2. Never include personal opinions about topics unrelated to the business
3. Never generate harmful, offensive, or inappropriate content
4. Keep responses professional, concise (2-4 sentences), and genuine
5. Always mention the business name naturally for SEO purposes
6. Address the reviewer by their first name
7. Reference specific points from their review when possible
8. ${toneGuidance}

RESPONSE FORMAT:
- Start with a greeting and thank them
- Address their specific feedback
- End with an invitation to return or contact for resolution`;

  // Build the user prompt
  const reviewContent = review.comment?.trim() || "No specific comment provided";
  const userPrompt = `Write a reply for this ${review.rating}-star review:

Reviewer: ${review.reviewerName}
Rating: ${review.rating}/5 stars
Comment: "${reviewContent}"

Generate a professional, empathetic response.`;

  // Build messages array
  const messages: AIMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  try {
    // Use the unified AI adapter (automatically uses active provider)
    const result = await generateText(messages);

    if (!result.success) {
      return {
        success: false,
        error: result.error || "Failed to generate AI response",
        errorCode: result.errorCode || "API_ERROR",
      };
    }

    if (!result.text) {
      return {
        success: false,
        error: "AI did not generate a response. Please try again.",
        errorCode: "API_ERROR",
      };
    }

    return {
      success: true,
      reply: result.text,
    };
  } catch (error) {
    console.error(`[${ACTIVE_PROVIDER}] Review reply generation error:`, error);

    return {
      success: false,
      error: "Failed to generate AI response. Please try again.",
      errorCode: "API_ERROR",
    };
  }
}
