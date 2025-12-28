// lib/ai/generate-reply.ts
import {
  generateTextWithFallback,
  getGracefulReviewReply,
  type AIMessage,
} from "./adapter";
import { LocationSettings } from "@/lib/db/schema";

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
  /** Which AI provider was used (if successful) */
  usedProvider?: string;
  /** Whether a graceful fallback was used */
  usedFallbackTemplate?: boolean;
}

/**
 * Generate a professional reply to a customer review using AI
 * Now with automatic provider fallback and graceful degradation 🧬
 *
 * If all AI providers fail, returns a pre-written template response
 * so the user never sees an error.
 */
export async function generateReviewReply(
  review: ReviewInput,
  businessName: string,
  settings?: LocationSettings | null
): Promise<GenerateReplyResult> {
  // Validate inputs
  if (!review.reviewerName || !businessName) {
    return {
      success: false,
      error: "Missing required fields",
      errorCode: "INVALID_INPUT",
    };
  }

  // --- 🧬 1. استخراج الـ Business DNA ---
  const dna = settings?.dna;

  // إعدادات الصوت (Tone & Voice)
  const tone = dna?.voice?.tone || "professional";
  const style = dna?.voice?.languageStyle || "direct";
  const useEmojis = dna?.voice?.emojis ? "Allowed (use sparingly and naturally)" : "FORBIDDEN (Do not use emojis)";
  const signature = dna?.voice?.signature ? `\n\n${dna.voice.signature}` : "";

  // إعدادات المعرفة (Knowledge)
  let knowledgeContext = "";
  if (dna?.knowledge?.businessType) {
    knowledgeContext += `\n- Business Type: ${dna.knowledge.businessType}`;
  }
  if (dna?.knowledge?.keyServices?.length) {
    knowledgeContext += `\n- Key Services (mention ONE if relevant): ${dna.knowledge.keyServices.join(", ")}`;
  }

  // رقم الهاتف للطوارئ (فقط للمراجعات السيئة جداً)
  const showPhone = review.rating <= 2 && dna?.knowledge?.contactInfo?.phone;
  if (showPhone) {
    knowledgeContext += `\n- Support Phone: ${dna.knowledge.contactInfo?.phone} (Offer this specifically for resolving this issue)`;
  }

  // إعدادات القواعد (Rules)
  let negativeConstraints = "";
  if (dna?.rules?.neverMention?.length) {
    negativeConstraints = `\n9. NEVER MENTION: ${dna.rules.neverMention.join(", ")}`;
  }

  // --- نهاية استخراج الـ DNA ---

  // Determine base tone based on rating (Merged with DNA Tone)
  const isNegativeReview = review.rating <= 2;
  const toneGuidance = isNegativeReview
    ? `The tone should be ${tone} but apologetic and solution-oriented. Acknowledge concerns.`
    : `The tone should be ${tone}, grateful, and enthusiastic.`;

  // Build the system prompt with DNA injection
  const systemPrompt = `You are a representative for "${businessName}".

  YOUR BRAND DNA 🧬:
  - Tone: ${tone.toUpperCase()}
  - Style: ${style}
  - Emojis: ${useEmojis}
  ${knowledgeContext}

  STRICT RULES:
  1. Keep responses concise (under 60 words).
  2. Never include personal opinions unrelated to the business.
  3. Never generate harmful or offensive content.
  4. Always mention the business name naturally for SEO.
  5. Address the reviewer by name ("${review.reviewerName}").
  6. ${review.rating <= 2 ? "Focus on moving the conversation offline." : "Thank them warmly."}
  7. ${toneGuidance}
  8. Do not offer discounts unless explicitly authorized.${negativeConstraints}

  RESPONSE FORMAT:
  - Direct reply to the feedback.
  - Closing.${signature}`;

  // Build the user prompt
  const reviewContent = review.comment?.trim() || "No specific comment provided";
  const userPrompt = `Write a reply for this ${review.rating}-star review:

Reviewer: ${review.reviewerName}
Rating: ${review.rating}/5 stars
Comment: "${reviewContent}"`;

  // Build messages array
  const messages: AIMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  try {
    // Use the fallback-enabled AI adapter
    const result = await generateTextWithFallback(messages, {
      enableFallback: true, // Try all providers if one fails
    });

    if (result.success && result.text) {
      return {
        success: true,
        reply: result.text,
        usedProvider: result.usedProvider,
      };
    }

    // All providers failed - use graceful fallback template
    console.warn("[generateReviewReply] All AI providers failed, using template fallback", {
      failedProviders: result.failedProviders,
    });

    return {
      success: true, // Still return success to user!
      reply: getGracefulReviewReply(review.reviewerName, businessName, review.rating),
      usedFallbackTemplate: true,
    };

  } catch (error) {
    console.error("[generateReviewReply] Unexpected error:", error);

    // Even on unexpected errors, return a template so user isn't blocked
    return {
      success: true,
      reply: getGracefulReviewReply(review.reviewerName, businessName, review.rating),
      usedFallbackTemplate: true,
    };
  }
}
