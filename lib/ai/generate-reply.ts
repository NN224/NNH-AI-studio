// lib/ai/generate-reply.ts
import { generateAIResponse, getGracefulReviewReply } from "./adapter";
import { BusinessDNA } from "@/lib/db/schema";
import { semanticSearchReviewsAction, semanticSearchKnowledgeBaseAction } from "@/app/actions/embeddings";
import { ReviewSearchResult, KnowledgeBaseSearchResult } from "@/lib/ai/embeddings";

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
  /** Semantic context used for generation */
  semanticContext?: {
    similarReviews: string[];
    relevantKnowledge: string[];
  };
}

/**
 * Retrieve semantic context for review reply generation
 */
async function getSemanticContext(
  review: ReviewInput,
  locationId?: string
): Promise<{
  similarReviews: string[];
  relevantKnowledge: string[];
}> {
  if (!locationId || !review.comment) {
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

    const similarReviews = reviewsResult.success && (reviewsResult as unknown as { data: ReviewSearchResult[] }).data
      ? (reviewsResult as unknown as { data: ReviewSearchResult[] }).data.map((r) => r.text).filter(Boolean)
      : [];

    const relevantKnowledge = knowledgeResult.success && (knowledgeResult as unknown as { data: KnowledgeBaseSearchResult[] }).data
      ? (knowledgeResult as unknown as { data: KnowledgeBaseSearchResult[] }).data.map((k) => `${k.question}: ${k.answer}`).filter(Boolean)
      : [];

    return { similarReviews, relevantKnowledge };
  } catch (error) {
    console.error("Failed to retrieve semantic context:", error);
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
  locationId?: string
): Promise<GenerateReplyResult> {
  // Validate inputs
  if (!review.reviewerName || !businessName) {
    return {
      success: false,
      error: "Missing required fields",
    };
  }

  // --- Semantic Context Retrieval ---
  const semanticContext = await getSemanticContext(review, locationId);

  // Voice settings
  const tone = dna?.voiceTone || "friendly";
  const style = dna?.languageStyle || "modern";
  const useEmojis = dna?.useEmojis;
  const signature = dna?.signature ? `\n\n${dna.signature}` : "";

  // Knowledge settings
  let knowledgeContext = "";
  if (dna?.businessType) {
    knowledgeContext += `\n- Business Type: ${dna.businessType}`;
  }
  if (dna?.keyServices?.length) {
    knowledgeContext += `\n- Key Services (mention ONE if relevant): ${dna.keyServices.join(", ")}`;
  }

  // Contact info for negative reviews
  const isNegativeReview = review.rating <= 2;
  if (isNegativeReview && dna?.contactPhone) {
    knowledgeContext += `\n- Support Phone: ${dna.contactPhone} (Offer for resolving issues)`;
  }
  if (isNegativeReview && dna?.contactEmail) {
    knowledgeContext += `\n- Support Email: ${dna.contactEmail}`;
  }

  // Policies (for context when relevant)
  if (dna?.refundPolicy) {
    knowledgeContext += `\n- Refund Policy: ${dna.refundPolicy}`;
  }
  if (dna?.bookingPolicy) {
    knowledgeContext += `\n- Booking Policy: ${dna.bookingPolicy}`;
  }

  // Extended knowledge base
  if (dna?.knowledgeBase) {
    knowledgeContext += `\n- Additional Context: ${dna.knowledgeBase}`;
  }

  // Rules settings
  let negativeConstraints = "";
  if (dna?.neverMention?.length) {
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

  // Build the system prompt with DNA injection
  const systemPrompt = `You are a representative for "${businessName}".

YOUR BRAND DNA:
- Tone: ${tone.toUpperCase()}
- Style: ${style}
- Emojis: ${useEmojis}
${knowledgeContext}
${semanticContextStr}

STRICT RULES:
1. Keep responses concise (under 60 words).
2. Never include personal opinions unrelated to the business.
3. Never generate harmful or offensive content.
4. Always mention the business name naturally for SEO.
5. Address the reviewer by name ("${review.reviewerName}").
6. ${review.rating <= 2 ? "Focus on moving the conversation offline." : "Thank them warmly."}
7. ${toneGuidance}
8. ${dna?.allowDiscountOffers && isNegativeReview ? "You may offer a discount if appropriate." : "Do not offer discounts unless explicitly authorized."}${negativeConstraints}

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
      semanticContext,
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
