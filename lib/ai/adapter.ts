// lib/ai/adapter.ts
import { embed, generateText, type LanguageModel } from "ai";
import {
  AI_CONFIG,
  CLAUDE_MODEL_ID,
  GEMINI_MODEL_ID,
  hasGoogleKey,
} from "./config";
import { logError } from "@/lib/logger";

// ==================== GRACEFUL FALLBACK RESPONSES ====================

/**
 * Pre-written responses to use when ALL AI providers fail
 * These ensure the user never sees a broken experience
 */
export const GRACEFUL_FALLBACK_RESPONSES = {
  reviewReply: {
    positive: (reviewerName: string, businessName: string) =>
      `Thank you so much for your wonderful review, ${reviewerName}! We truly appreciate your kind words and are thrilled to hear about your positive experience at ${businessName}. Your feedback means the world to us, and we look forward to welcoming you back soon!`,
    neutral: (reviewerName: string, businessName: string) =>
      `Thank you for taking the time to share your feedback, ${reviewerName}. At ${businessName}, we're always looking for ways to improve. We appreciate your honest review and hope to serve you even better next time.`,
    negative: (reviewerName: string, businessName: string) =>
      `Dear ${reviewerName}, thank you for bringing this to our attention. At ${businessName}, your satisfaction is our priority. We sincerely apologize for any inconvenience and would love the opportunity to make things right. Please reach out to us directly so we can address your concerns.`,
  },
  description: (businessName: string, category: string) =>
    `Welcome to ${businessName}! We are a trusted ${category || "business"} dedicated to providing exceptional service and quality to our valued customers. Visit us today and experience the difference. We look forward to serving you!`,
  chat: "I apologize, but I'm experiencing some technical difficulties at the moment. Please try again in a few moments, or contact support if the issue persists.",
} as const;

/**
 * Get a graceful fallback response for review replies
 */
export function getGracefulReviewReply(
  reviewerName: string,
  businessName: string,
  rating: number,
): string {
  if (rating >= 4) {
    return GRACEFUL_FALLBACK_RESPONSES.reviewReply.positive(
      reviewerName,
      businessName,
    );
  } else if (rating === 3) {
    return GRACEFUL_FALLBACK_RESPONSES.reviewReply.neutral(
      reviewerName,
      businessName,
    );
  } else {
    return GRACEFUL_FALLBACK_RESPONSES.reviewReply.negative(
      reviewerName,
      businessName,
    );
  }
}

/**
 * Generate Embeddings using Gemini Embedding 001
 * Used for: Semantic Search & Business Context Memory
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    // Clean text for best vector quality
    const cleanText = text.replace(/\n/g, " ").trim();

    if (!cleanText) return [];

    const { embedding } = await embed({
      model: AI_CONFIG.embeddingModel,
      value: cleanText,
      providerOptions: {
        google: { outputDimensionality: 768 },
      },
    });

    return embedding;
  } catch (error) {
    logError("[Embedding Error]:", error);
    throw error;
  }
}

type AIActionType =
  | "chat"
  | "reply"
  | "post"
  | "embedding"
  | "daily_brief"
  | "analyze";

type TextGeneration = Awaited<ReturnType<typeof generateText>>;

async function runTextGeneration(
  model: LanguageModel,
  systemPrompt: string,
  userPrompt: string,
  withAnthropicOptions: boolean,
): Promise<TextGeneration> {
  return generateText({
    model,
    system: systemPrompt,
    prompt: userPrompt,
    temperature: 0.7,
    maxRetries: AI_CONFIG.maxRetries,
    maxOutputTokens: AI_CONFIG.maxOutputTokens.reply,
    ...(withAnthropicOptions
      ? { providerOptions: AI_CONFIG.providerOptions }
      : {}),
  });
}

/**
 * Generate with Claude Haiku 5.5, falling back once to Gemini 2.0 Flash
 * when the Claude call fails and a Google key is configured.
 */
async function generateWithFallback(
  systemPrompt: string,
  userPrompt: string,
): Promise<{ result: TextGeneration; modelName: string }> {
  try {
    const result = await runTextGeneration(
      AI_CONFIG.chatModel,
      systemPrompt,
      userPrompt,
      true,
    );
    return { result, modelName: CLAUDE_MODEL_ID };
  } catch (error) {
    if (!hasGoogleKey()) throw error;
    logError("[AI Generation Error] Claude failed, trying Gemini:", error);
    const result = await runTextGeneration(
      AI_CONFIG.fallbackModel,
      systemPrompt,
      userPrompt,
      false,
    );
    return { result, modelName: GEMINI_MODEL_ID };
  }
}

/**
 * Generate Text Response using Claude Haiku 5.5 (Gemini fallback)
 * Used for: Review Replies, Brand Descriptions, Analysis
 */
export async function generateAIResponse(
  systemPrompt: string,
  userPrompt: string,
  // Kept for API compatibility; both preferences use the same model now.
  modelPreference: "smart" | "fast" = "smart",
  options?: {
    userId?: string;
    locationId?: string;
    actionType?: AIActionType;
  },
): Promise<string> {
  try {
    const { result, modelName } = await generateWithFallback(
      systemPrompt,
      userPrompt,
    );
    const { text, usage } = result;

    if (options?.userId !== undefined && options.userId !== "") {
      const { trackAIUsage } = await import("./track-usage");
      await trackAIUsage({
        userId: options.userId,
        locationId: options.locationId,
        actionType: options.actionType ?? "analyze",
        modelName,
        tokensInput: usage.inputTokens ?? 0,
        tokensOutput: usage.outputTokens ?? 0,
        metadata: {
          modelPreference,
          systemPromptLength: systemPrompt.length,
          userPromptLength: userPrompt.length,
        },
      });
    }

    return text;
  } catch (error) {
    logError("[AI Generation Error]:", error);
    throw new Error("Failed to generate AI response. Please try again.", {
      cause: error,
    });
  }
}
