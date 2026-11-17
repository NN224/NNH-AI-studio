// lib/ai/adapter.ts
import { embed, generateText, Output, type LanguageModel } from "ai";
import type { z } from "zod";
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
    maxRetries: AI_CONFIG.maxRetries,
    maxOutputTokens: AI_CONFIG.maxOutputTokens.reply,
    ...(withAnthropicOptions
      ? { providerOptions: AI_CONFIG.providerOptions }
      : {}),
  });
}

/**
 * Run with Claude Haiku 5.5, falling back once to Gemini when the Claude call
 * fails and a Google key is configured. `isClaude` says whether the Anthropic
 * provider options may be sent.
 */
async function withModelFallback<T>(
  run: (model: LanguageModel, isClaude: boolean) => Promise<T>,
): Promise<{ result: T; modelName: string }> {
  try {
    return {
      result: await run(AI_CONFIG.chatModel, true),
      modelName: CLAUDE_MODEL_ID,
    };
  } catch (error) {
    if (!hasGoogleKey()) throw error;
    logError("[AI Generation Error] Claude failed, trying Gemini:", error);
    return {
      result: await run(AI_CONFIG.fallbackModel, false),
      modelName: GEMINI_MODEL_ID,
    };
  }
}

function generateWithFallback(
  systemPrompt: string,
  userPrompt: string,
): Promise<{ result: TextGeneration; modelName: string }> {
  return withModelFallback((model, isClaude) =>
    runTextGeneration(model, systemPrompt, userPrompt, isClaude),
  );
}

export interface StructuredGeneration<T> {
  output: T;
  modelName: string;
  tokensInput: number;
  tokensOutput: number;
  cachedInputTokens: number | undefined;
}

/**
 * Structured output (a zod schema) on the same Claude -> Gemini path. Throws
 * when both fail or the answer does not match the schema; usage is returned,
 * not logged, so the caller logs it only once its result is kept.
 */
export async function generateStructuredAI<T>(input: {
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  maxOutputTokens: number;
  timeoutMs: number;
}): Promise<StructuredGeneration<T>> {
  const { result, modelName } = await withModelFallback(
    async (model, isClaude) => {
      const generation = await generateText({
        model,
        system: input.system,
        prompt: input.prompt,
        output: Output.object({ schema: input.schema }),
        maxRetries: AI_CONFIG.maxRetries,
        maxOutputTokens: input.maxOutputTokens,
        timeout: input.timeoutMs,
        ...(isClaude ? { providerOptions: AI_CONFIG.providerOptions } : {}),
      });
      // Read inside the attempt: a parse failure then falls back to Gemini.
      return { output: generation.output, usage: generation.usage };
    },
  );
  return {
    output: result.output,
    modelName,
    tokensInput: result.usage.inputTokens ?? 0,
    tokensOutput: result.usage.outputTokens ?? 0,
    cachedInputTokens: result.usage.cachedInputTokens,
  };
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
