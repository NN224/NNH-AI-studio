// lib/ai/generate-reply.ts
import { generateAIResponse, getGracefulReviewReply } from "./adapter";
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
  /** Whether a graceful fallback was used */
  usedFallbackTemplate?: boolean;
}

/**
 * Generate a professional reply to a customer review using AI
 * Uses Gemini 2.0 Flash with graceful fallback to templates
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
    };
  }

  // --- Business DNA Extraction ---
  const dna = settings?.dna;

  // Voice settings
  const tone = dna?.voice?.tone || "professional";
  const style = dna?.voice?.languageStyle || "direct";
  const useEmojis = dna?.voice?.emojis
    ? "Allowed (use sparingly and naturally)"
    : "FORBIDDEN (Do not use emojis)";
  const signature = dna?.voice?.signature ? `\n\n${dna.voice.signature}` : "";

  // Knowledge settings
  let knowledgeContext = "";
  if (dna?.knowledge?.businessType) {
    knowledgeContext += `\n- Business Type: ${dna.knowledge.businessType}`;
  }
  if (dna?.knowledge?.keyServices?.length) {
    knowledgeContext += `\n- Key Services (mention ONE if relevant): ${dna.knowledge.keyServices.join(", ")}`;
  }

  // Phone number for emergencies (only for very bad reviews)
  const showPhone = review.rating <= 2 && dna?.knowledge?.contactInfo?.phone;
  if (showPhone) {
    knowledgeContext += `\n- Support Phone: ${dna.knowledge.contactInfo?.phone} (Offer this specifically for resolving this issue)`;
  }

  // Rules settings
  let negativeConstraints = "";
  if (dna?.rules?.neverMention?.length) {
    negativeConstraints = `\n9. NEVER MENTION: ${dna.rules.neverMention.join(", ")}`;
  }

  // Determine base tone based on rating
  const isNegativeReview = review.rating <= 2;
  const toneGuidance = isNegativeReview
    ? `The tone should be ${tone} but apologetic and solution-oriented. Acknowledge concerns.`
    : `The tone should be ${tone}, grateful, and enthusiastic.`;

  // Build the system prompt with DNA injection
  const systemPrompt = `You are a representative for "${businessName}".

YOUR BRAND DNA:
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

  try {
    // Use Gemini 2.0 Flash (smart mode)
    const reply = await generateAIResponse(systemPrompt, userPrompt, "smart");

    return {
      success: true,
      reply,
    };
  } catch (error) {
    console.error("[generateReviewReply] AI generation failed:", error);

    // Return graceful fallback template so user isn't blocked
    return {
      success: true,
      reply: getGracefulReviewReply(review.reviewerName, businessName, review.rating),
      usedFallbackTemplate: true,
    };
  }
}
