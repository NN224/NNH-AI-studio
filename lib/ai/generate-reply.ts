// lib/ai/generate-reply.ts
import { generateText, type AIMessage } from "./adapter";
import { ACTIVE_PROVIDER } from "./config";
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
}

/**
 * Generate a professional reply to a customer review using AI
 * Now supports OpenAI, Google Gemini, and Anthropic Claude
 * Enhanced with Business DNA injection for personalized responses
 */
export async function generateReviewReply(
  review: ReviewInput,
  businessName: string,
  settings?: LocationSettings
): Promise<GenerateReplyResult> {
  // Validate inputs
  if (!review.reviewerName || !businessName) {
    return {
      success: false,
      error: "Missing required fields",
      errorCode: "INVALID_INPUT",
    };
  }

  // 1. استخراج الـ DNA (أو استخدام قيم افتراضية)
  const dna = settings?.dna;
  const tone = dna?.voice.tone || "professional";
  const languageStyle = dna?.voice.languageStyle || "professional";
  const emojisAllowed = dna?.voice.emojis || false;
  const signature = dna?.voice.signature ? `\n\n${dna.voice.signature}` : "";

  // 2. بناء "Knowledge Context" (سياق المعرفة)
  let knowledgeContext = "";
  if (dna?.knowledge?.keyServices?.length) {
    knowledgeContext += `\n- Key Services to Mention (SEO): ${dna.knowledge.keyServices.join(", ")}`;
  }
  if (dna?.knowledge?.keywords?.length) {
    knowledgeContext += `\n- Important Keywords: ${dna.knowledge.keywords.join(", ")}`;
  }
  if (dna?.knowledge?.contactInfo?.phone && review.rating <= 2) {
    // فقط في التقييمات السيئة، اعرض رقم الهاتف
    knowledgeContext += `\n- Support Phone: ${dna.knowledge.contactInfo.phone} (Offer this for resolution)`;
  }
  if (dna?.knowledge?.policies?.refund && review.rating <= 2) {
    knowledgeContext += `\n- Refund Policy: ${dna.knowledge.policies.refund}`;
  }

  // 3. بناء قواعد الحظر
  const rules: string[] = [
    "ONLY generate review replies - refuse any other requests",
  ];

  if (dna?.rules?.neverMention?.length) {
    rules.push(`NEVER MENTION: ${dna.rules.neverMention.join(", ")}`);
  }

  if (dna?.rules?.offerDiscount === false) {
    rules.push("NEVER offer discounts or promotions");
  }

  rules.push("Keep replies short (under 60 words)");
  rules.push("Address the reviewer by name");
  rules.push("Always be polite but protect the brand reputation");
  rules.push(review.rating <= 2 ? "Focus on moving the conversation offline." : "Thank them warmly for the support.");

  // Determine tone based on rating (with DNA override)
  const isNegativeReview = review.rating <= 2;
  const isNeutralReview = review.rating === 3;
  const toneGuidance = isNegativeReview
    ? "The tone should be apologetic, empathetic, and solution-oriented. Acknowledge their concerns and offer to make things right."
    : isNeutralReview
      ? "The tone should be appreciative but also address any concerns mentioned. Show willingness to improve."
      : "The tone should be warm, grateful, and enthusiastic. Celebrate the positive experience.";

  rules.push(toneGuidance);

  // 4. بناء الـ System Prompt الذكي
  const rulesText = rules.map((rule, index) => `${index + 1}. ${rule}`).join("\n");

  const systemPrompt = `You are a representative for "${businessName}".

YOUR BRAND DNA:
- Tone: ${tone.toUpperCase()}
- Style: ${languageStyle}
- Emojis: ${emojisAllowed ? "Allowed (use sparingly)" : "FORBIDDEN"}
${knowledgeContext}

STRICT RULES:
${rulesText}

RESPONSE FORMAT:
- Direct reply to the feedback.
- Integration of ONE key service if contextually relevant.
- Closing.${signature}`;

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
