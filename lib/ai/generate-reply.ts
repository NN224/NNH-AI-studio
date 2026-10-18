// lib/ai/generate-reply.ts
import { generateObject } from "ai";
import { z } from "zod";
import { getGracefulReviewReply } from "./adapter";
import { BusinessDNA } from "@/lib/db/schema";
import {
  semanticSearchReviewsAction,
  semanticSearchKnowledgeBaseAction,
} from "@/app/actions/embeddings";
import {
  ReviewSearchResult,
  KnowledgeBaseSearchResult,
} from "@/lib/ai/embeddings";
import { AI_CONFIG, CLAUDE_MODEL_ID } from "./config";
import { logError } from "@/lib/logger";

interface ReviewInput {
  reviewerName: string;
  comment: string | null;
  rating: number;
}

interface GenerateReplyResult {
  success: boolean;
  reply?: string;
  confidence?: number;
  reasoning?: string;
  error?: string;
  /** Whether a graceful fallback was used */
  usedFallbackTemplate?: boolean;
  /** Semantic context used for generation */
  semanticContext?: {
    similarReviews: string[];
    relevantKnowledge: string[];
  };
}

// Schema for AI self-evaluation
const replyEvaluationSchema = z.object({
  reply: z.string().describe("The generated reply text"),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe(
      "Confidence score (0-1) based on how well the reply addresses the review and follows guidelines",
    ),
  reasoning: z
    .string()
    .describe("Brief explanation of why this confidence score was assigned"),
});

/**
 * Retrieve semantic context for review reply generation
 */
async function getSemanticContext(
  review: ReviewInput,
  locationId?: string,
): Promise<{
  similarReviews: string[];
  relevantKnowledge: string[];
}> {
  if (
    locationId === undefined ||
    locationId === "" ||
    review.comment === null ||
    review.comment === undefined ||
    review.comment === ""
  ) {
    return { similarReviews: [], relevantKnowledge: [] };
  }

  try {
    // Search for similar reviews
    const reviewsResult = await semanticSearchReviewsAction({
      locationId,
      query: review.comment,
      limit: 3,
      threshold: 0.6,
      useCache: true,
    });

    // Search for relevant knowledge base entries
    const knowledgeResult = await semanticSearchKnowledgeBaseAction({
      locationId,
      query: review.comment,
      limit: 3,
      threshold: 0.5,
      useCache: true,
    });

    // Extract results - data structure is { results: [...], fromCache: boolean }
    const reviewsData = reviewsResult.success
      ? (reviewsResult.data as { results?: ReviewSearchResult[] })?.results
      : null;
    const knowledgeData = knowledgeResult.success
      ? (knowledgeResult.data as { results?: KnowledgeBaseSearchResult[] })
          ?.results
      : null;

    const similarReviews = Array.isArray(reviewsData)
      ? reviewsData
          .map((r) => r.text)
          .filter((text): text is string => typeof text === "string")
      : [];

    const relevantKnowledge = Array.isArray(knowledgeData)
      ? knowledgeData
          .map((k) => `${k.question}: ${k.answer}`)
          .filter((text): text is string => typeof text === "string")
      : [];

    return { similarReviews, relevantKnowledge };
  } catch (error) {
    logError("Failed to retrieve semantic context:", error);
    return { similarReviews: [], relevantKnowledge: [] };
  }
}

/**
 * Generate a professional reply to a customer review using AI
 * Uses Gemini 2.0 Flash with graceful fallback to templates
 */
export async function generateReviewReply(
  review: ReviewInput,
  businessName: string,
  dna?: BusinessDNA | null,
  locationId?: string,
  userId?: string,
): Promise<GenerateReplyResult> {
  // Validate inputs
  if (
    review.reviewerName === null ||
    review.reviewerName === undefined ||
    review.reviewerName === "" ||
    businessName === ""
  ) {
    return {
      success: false,
      error: "Missing required fields",
    };
  }

  // --- Semantic Context Retrieval ---
  const semanticContext = await getSemanticContext(review, locationId);

  // Voice settings
  const tone = dna?.voiceTone ?? "friendly";
  const style = dna?.languageStyle ?? "modern";
  const useEmojis = dna?.useEmojis ?? true;

  // Knowledge settings
  let knowledgeContext = "";
  if (dna?.businessType !== undefined && dna.businessType !== "") {
    knowledgeContext += `\n- Business Type: ${dna.businessType}`;
  }
  if (Array.isArray(dna?.keyServices) && dna.keyServices.length > 0) {
    knowledgeContext += `\n- Key Services (mention ONE if relevant): ${dna.keyServices.join(", ")}`;
  }

  // Contact info for negative reviews
  const isNegativeReview = review.rating <= 2;
  if (
    isNegativeReview &&
    dna?.contactPhone !== undefined &&
    dna.contactPhone !== ""
  ) {
    knowledgeContext += `\n- Support Phone: ${dna.contactPhone} (Offer for resolving issues)`;
  }
  if (
    isNegativeReview &&
    dna?.contactEmail !== undefined &&
    dna.contactEmail !== ""
  ) {
    knowledgeContext += `\n- Support Email: ${dna.contactEmail}`;
  }

  // Policies (for context when relevant)
  if (dna?.refundPolicy !== undefined && dna.refundPolicy !== "") {
    knowledgeContext += `\n- Refund Policy: ${dna.refundPolicy}`;
  }
  if (dna?.bookingPolicy !== undefined && dna.bookingPolicy !== "") {
    knowledgeContext += `\n- Booking Policy: ${dna.bookingPolicy}`;
  }

  // Extended knowledge base
  if (dna?.knowledgeBase !== undefined && dna.knowledgeBase !== "") {
    knowledgeContext += `\n- Additional Context: ${dna.knowledgeBase}`;
  }

  // Rules settings
  let negativeConstraints = "";
  if (Array.isArray(dna?.neverMention) && dna.neverMention.length > 0) {
    negativeConstraints = `\n9. NEVER MENTION: ${dna.neverMention.join(", ")}`;
  }

  // Determine tone guidance based on rating
  const toneGuidance = isNegativeReview
    ? `The tone should be ${tone} but apologetic and solution-oriented. Acknowledge concerns.`
    : `The tone should be ${tone}, grateful, and enthusiastic.`;

  // Add semantic context to knowledge
  let semanticContextStr = "";
  if (semanticContext.similarReviews.length > 0) {
    semanticContextStr += `\n- Similar Reviews Context: ${semanticContext.similarReviews.slice(0, 2).join("; ")}`;
  }
  if (semanticContext.relevantKnowledge.length > 0) {
    semanticContextStr += `\n- Relevant Knowledge: ${semanticContext.relevantKnowledge.slice(0, 2).join("; ")}`;
  }

  // Build emoji instruction
  const emojiInstruction = useEmojis
    ? "Use 1-2 relevant emojis naturally in your response (like 😊, 🙏, ✨)"
    : "Do NOT use any emojis in your response";

  // Build style instruction
  const styleInstruction =
    {
      modern: "Use contemporary, fresh language",
      traditional: "Use formal, classic language",
      direct: "Be concise and straight to the point",
    }[style] ?? "Use natural, conversational language";

  // Build signature instruction
  const signatureInstruction =
    dna?.signature !== undefined && dna.signature !== ""
      ? `\n10. End your response with this exact signature:\n"${dna.signature}"`
      : "";

  // Build the system prompt with DNA injection
  const systemPrompt = `You are a representative for "${businessName}".

YOUR BRAND VOICE:
- Tone: ${tone.toUpperCase()} (${toneGuidance})
- Style: ${styleInstruction}
- ${emojiInstruction}
${knowledgeContext}
${semanticContextStr}

STRICT RULES:
1. Keep responses concise (under 60 words, not counting signature).
2. Never include personal opinions unrelated to the business.
3. Never generate harmful or offensive content.
4. Always mention the business name naturally for SEO.
5. Address the reviewer by name ("${review.reviewerName}").
6. ${review.rating <= 2 ? "Focus on moving the conversation offline." : "Thank them warmly."}
7. ${dna?.allowDiscountOffers === true && isNegativeReview ? "You may offer a discount if appropriate." : "Do not offer discounts unless explicitly authorized."}${negativeConstraints}${signatureInstruction}

RESPONSE FORMAT:
Write a warm, personal reply that addresses the review directly.`;

  // Build the user prompt
  const reviewContentText = review.comment?.trim();
  const reviewContent =
    reviewContentText !== undefined && reviewContentText !== ""
      ? reviewContentText
      : "No specific comment provided";
  const userPrompt = `Write a reply for this ${review.rating}-star review:

Reviewer: ${review.reviewerName}
Rating: ${review.rating}/5 stars
Comment: "${reviewContent}"

After generating the reply, evaluate its quality:
- How well does it address the specific points in the review?
- Does it follow all the guidelines (tone, style, length, etc.)?
- Is it appropriate for the rating (${review.rating} stars)?
- Would this reply likely satisfy the reviewer?

Provide:
1. The reply text
2. A confidence score (0-1) based on your evaluation
3. A brief reasoning explaining your confidence score`;

  try {
    // Use Claude Haiku 5.5 with structured output for self-evaluation
    const { object, usage } = await generateObject({
      model: AI_CONFIG.chatModel,
      schema: replyEvaluationSchema,
      system: systemPrompt,
      prompt: userPrompt,
      temperature: 0.7,
      maxOutputTokens: AI_CONFIG.maxOutputTokens.reply,
      providerOptions: AI_CONFIG.providerOptions,
    });

    // Track AI usage if userId is provided
    if (
      userId !== undefined &&
      userId !== "" &&
      usage !== null &&
      usage !== undefined
    ) {
      const { trackAIUsage } = await import("./track-usage");
      await trackAIUsage({
        userId,
        locationId,
        actionType: "reply",
        modelName: CLAUDE_MODEL_ID,
        tokensInput: usage.inputTokens ?? 0,
        tokensOutput: usage.outputTokens ?? 0,
        metadata: {
          reviewerName: review.reviewerName,
          rating: review.rating,
          confidence: object.confidence,
        },
      });
    }

    return {
      success: true,
      reply: object.reply,
      confidence: object.confidence,
      reasoning: object.reasoning,
      semanticContext,
    };
  } catch (error) {
    logError("[generateReviewReply] AI generation failed:", error);

    // Return graceful fallback template so user isn't blocked
    const fallbackReply = getGracefulReviewReply(
      review.reviewerName,
      businessName,
      review.rating,
    );
    return {
      success: true,
      reply: fallbackReply,
      confidence: 0.7, // Default confidence for fallback
      reasoning: "Used fallback template due to AI generation error",
      usedFallbackTemplate: true,
    };
  }
}
