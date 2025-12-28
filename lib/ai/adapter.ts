// lib/ai/adapter.ts
import {
  openai,
  gemini,
  claude,
  ACTIVE_PROVIDER,
  getActiveConfig,
  type AIProvider,
} from "./config";
import type { Content, Part } from "@google/generative-ai";

// ==================== TYPES ====================

export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface GenerateOptions {
  provider?: AIProvider;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface GenerateResult {
  success: boolean;
  text?: string;
  error?: string;
  errorCode?:
    | "API_ERROR"
    | "QUOTA_EXCEEDED"
    | "INVALID_INPUT"
    | "NO_API_KEY"
    | "RATE_LIMIT";
}

// ==================== FALLBACK CONFIGURATION ====================

/**
 * Priority order for provider fallback
 * When a provider fails, the system will try the next one in this order
 */
const PROVIDER_FALLBACK_ORDER: AIProvider[] = ["openai", "gemini", "claude"];

/**
 * Error codes that should trigger a fallback to the next provider
 */
const FALLBACK_ERROR_CODES: GenerateResult["errorCode"][] = [
  "QUOTA_EXCEEDED",
  "RATE_LIMIT",
  "API_ERROR",
];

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
  rating: number
): string {
  if (rating >= 4) {
    return GRACEFUL_FALLBACK_RESPONSES.reviewReply.positive(reviewerName, businessName);
  } else if (rating === 3) {
    return GRACEFUL_FALLBACK_RESPONSES.reviewReply.neutral(reviewerName, businessName);
  } else {
    return GRACEFUL_FALLBACK_RESPONSES.reviewReply.negative(reviewerName, businessName);
  }
}

// ==================== UNIFIED AI GENERATION ====================

/**
 * Unified function to generate text using any AI provider
 * Automatically routes to the active provider or specified provider
 */
export async function generateText(
  messages: AIMessage[],
  options: GenerateOptions = {}
): Promise<GenerateResult> {
  // Determine which provider to use
  const provider = options.provider || ACTIVE_PROVIDER;
  const config = getActiveConfig();

  // Use provided options or fall back to config
  const model = options.model || config.model;
  const maxTokens = options.maxTokens || config.maxTokens;
  const temperature = options.temperature ?? config.temperature;

  try {
    switch (provider) {
      case "openai":
        return await generateWithOpenAI(messages, model, maxTokens, temperature);

      case "gemini":
        return await generateWithGemini(messages, model, maxTokens, temperature);

      case "claude":
        return await generateWithClaude(messages, model, maxTokens, temperature);

      default:
        return {
          success: false,
          error: `Unknown AI provider: ${provider}`,
          errorCode: "API_ERROR",
        };
    }
  } catch (error) {
    console.error(`[AI Adapter] Error with ${provider}:`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      errorCode: "API_ERROR",
    };
  }
}

// ==================== GENERATE WITH FALLBACK ====================

export interface GenerateWithFallbackResult extends GenerateResult {
  /** The provider that successfully generated the response */
  usedProvider?: AIProvider;
  /** List of providers that were tried and failed */
  failedProviders?: { provider: AIProvider; error: string }[];
}

/**
 * Generate text with automatic fallback to other providers
 *
 * If the primary provider fails with a recoverable error (quota, rate limit, API error),
 * the system will automatically try the next available provider.
 *
 * @example
 * ```typescript
 * const result = await generateTextWithFallback(messages, {
 *   preferredProvider: "openai", // Start with OpenAI
 *   enableFallback: true,        // Fall back to Gemini/Claude if OpenAI fails
 * });
 *
 * if (result.success) {
 *   console.log(`Response from ${result.usedProvider}:`, result.text);
 * }
 * ```
 */
export async function generateTextWithFallback(
  messages: AIMessage[],
  options: GenerateOptions & {
    /** The preferred provider to try first (defaults to ACTIVE_PROVIDER) */
    preferredProvider?: AIProvider;
    /** Enable automatic fallback to other providers (defaults to true) */
    enableFallback?: boolean;
  } = {}
): Promise<GenerateWithFallbackResult> {
  const { preferredProvider, enableFallback = true, ...generateOptions } = options;

  // Build the ordered list of providers to try
  const startProvider = preferredProvider || ACTIVE_PROVIDER;
  const providersToTry: AIProvider[] = [startProvider];

  if (enableFallback) {
    // Add other available providers in fallback order
    for (const provider of PROVIDER_FALLBACK_ORDER) {
      if (provider !== startProvider && isProviderAvailable(provider)) {
        providersToTry.push(provider);
      }
    }
  }

  const failedProviders: { provider: AIProvider; error: string }[] = [];

  for (const provider of providersToTry) {
    console.log(`[AI Fallback] Trying provider: ${provider}`);

    const result = await generateText(messages, {
      ...generateOptions,
      provider,
    });

    if (result.success) {
      // Success! Return with metadata about which provider was used
      if (failedProviders.length > 0) {
        console.log(`[AI Fallback] ✅ Success with ${provider} after ${failedProviders.length} failed attempt(s)`);
      }

      return {
        ...result,
        usedProvider: provider,
        failedProviders: failedProviders.length > 0 ? failedProviders : undefined,
      };
    }

    // Check if this error should trigger a fallback
    const shouldFallback =
      enableFallback &&
      result.errorCode &&
      FALLBACK_ERROR_CODES.includes(result.errorCode);

    failedProviders.push({
      provider,
      error: result.error || "Unknown error",
    });

    if (!shouldFallback) {
      // Non-recoverable error (e.g., NO_API_KEY, INVALID_INPUT) - don't try other providers
      console.log(`[AI Fallback] ❌ ${provider} failed with non-recoverable error: ${result.errorCode}`);
      return {
        ...result,
        failedProviders,
      };
    }

    console.log(`[AI Fallback] ⚠️ ${provider} failed (${result.errorCode}), trying next provider...`);
  }

  // All providers failed
  console.error(`[AI Fallback] ❌ All providers failed:`, failedProviders);

  return {
    success: false,
    error: `All AI providers failed. Tried: ${failedProviders.map(f => `${f.provider} (${f.error})`).join(", ")}`,
    errorCode: "API_ERROR",
    failedProviders,
  };
}

/**
 * Check if a provider is available (has API key configured)
 */
function isProviderAvailable(provider: AIProvider): boolean {
  switch (provider) {
    case "openai":
      return !!openai;
    case "gemini":
      return !!gemini;
    case "claude":
      return !!claude;
    default:
      return false;
  }
}

/**
 * Get list of all available (configured) providers
 */
export function getAvailableProviders(): AIProvider[] {
  return PROVIDER_FALLBACK_ORDER.filter(isProviderAvailable);
}

// ==================== OPENAI IMPLEMENTATION ====================

async function generateWithOpenAI(
  messages: AIMessage[],
  model: string,
  maxTokens: number,
  temperature: number
): Promise<GenerateResult> {
  if (!openai) {
    return {
      success: false,
      error: "OpenAI is not configured. Set OPENAI_API_KEY environment variable.",
      errorCode: "NO_API_KEY",
    };
  }

  try {
    const response = await openai.chat.completions.create({
      model,
      max_tokens: maxTokens,
      temperature,
      messages: messages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
    });

    const text = response.choices[0]?.message?.content?.trim();

    if (!text) {
      return {
        success: false,
        error: "OpenAI did not generate a response",
        errorCode: "API_ERROR",
      };
    }

    return {
      success: true,
      text,
    };
  } catch (error: unknown) {
    // Handle specific OpenAI errors
    const errorMessage = (error instanceof Error ? error.message : String(error)).toLowerCase();

    if (errorMessage.includes("quota") || errorMessage.includes("insufficient_quota")) {
      return {
        success: false,
        error: "OpenAI quota exceeded. Please check your billing.",
        errorCode: "QUOTA_EXCEEDED",
      };
    }

    if (errorMessage.includes("rate limit")) {
      return {
        success: false,
        error: "OpenAI rate limit exceeded. Please try again later.",
        errorCode: "RATE_LIMIT",
      };
    }

    if (errorMessage.includes("invalid_api_key")) {
      return {
        success: false,
        error: "Invalid OpenAI API key.",
        errorCode: "NO_API_KEY",
      };
    }

    throw error;
  }
}

// ==================== GEMINI IMPLEMENTATION ====================

async function generateWithGemini(
  messages: AIMessage[],
  model: string,
  maxTokens: number,
  temperature: number
): Promise<GenerateResult> {
  if (!gemini) {
    return {
      success: false,
      error: "Gemini is not configured. Set GOOGLE_AI_API_KEY environment variable.",
      errorCode: "NO_API_KEY",
    };
  }

  try {
    // Try with the requested model first, fallback to stable version if it fails
    let modelToUse = model;

    // List of models to try in order (fallback chain)
    // Gemini 2.0 models are experimental but available
    const modelFallbacks = [
      model,
      "gemini-2.0-flash-exp",
      "gemini-1.5-flash",
      "gemini-1.5-pro",
    ];

    let lastError: unknown = null;

    for (const tryModel of modelFallbacks) {
      try {
        const geminiModel = gemini.getGenerativeModel({
          model: tryModel,
          generationConfig: {
            maxOutputTokens: maxTokens,
            temperature,
          },
        });

        modelToUse = tryModel;

        // Convert messages to Gemini format
        // Gemini doesn't have a separate system role, so we prepend system message to first user message
        const systemMessage = messages.find((m) => m.role === "system");
        const userMessages = messages.filter((m) => m.role === "user");
        const assistantMessages = messages.filter((m) => m.role === "assistant");

        // Build conversation history for Gemini
        const history: Content[] = [];

        const toParts = (content: string): Part[] => [
          {
            text: content,
          },
        ];

        for (let i = 0; i < Math.max(userMessages.length, assistantMessages.length); i++) {
          if (userMessages[i]) {
            history.push({
              role: "user",
              parts: toParts(userMessages[i].content),
            });
          }
          if (assistantMessages[i]) {
            history.push({
              role: "model",
              parts: toParts(assistantMessages[i].content),
            });
          }
        }

        // Get the last user message and prepend system message if exists
        const lastUserMessage =
          userMessages.length > 0 ? userMessages[userMessages.length - 1].content : "";
        const finalPrompt = systemMessage
          ? `${systemMessage.content}\n\n${lastUserMessage}`
          : lastUserMessage;

        // Remove last user message from history as it will be sent as the current prompt
        if (history.length > 0 && history[history.length - 1].role === "user") {
          history.pop();
        }

        // Start chat with history
        const chat = geminiModel.startChat({
          history,
        });

        const result = await chat.sendMessage(finalPrompt);
        const text = result.response.text().trim();

        if (!text) {
          return {
            success: false,
            error: "Gemini did not generate a response",
            errorCode: "API_ERROR",
          };
        }

        return {
          success: true,
          text,
        };
      } catch (modelError: unknown) {
        lastError = modelError;
        const errorMsg = (modelError instanceof Error ? modelError.message : String(modelError)).toLowerCase();

        // If it's a 404 model not found, try next model in fallback chain
        if (errorMsg.includes("404") || errorMsg.includes("not found")) {
          console.warn(`⚠️ Gemini model "${tryModel}" not available, trying fallback...`);
          continue;
        }

        // For other errors, throw immediately (don't try fallback)
        throw modelError;
      }
    }

    // If we exhausted all fallbacks, throw the last error
    throw lastError || new Error("All Gemini model fallbacks failed");
  } catch (error: unknown) {
    // Handle specific Gemini errors
    const errorMessage = (error instanceof Error ? error.message : String(error)).toLowerCase();

    if (errorMessage.includes("quota") || errorMessage.includes("resource exhausted")) {
      return {
        success: false,
        error: "Gemini quota exceeded. Please check your billing at https://aistudio.google.com/",
        errorCode: "QUOTA_EXCEEDED",
      };
    }

    if (errorMessage.includes("rate limit")) {
      return {
        success: false,
        error: "Gemini rate limit exceeded. Please try again later.",
        errorCode: "RATE_LIMIT",
      };
    }

    if (errorMessage.includes("api key") || errorMessage.includes("invalid_argument")) {
      return {
        success: false,
        error: "Invalid Gemini API key. Get one at https://aistudio.google.com/app/apikey",
        errorCode: "NO_API_KEY",
      };
    }

    if (errorMessage.includes("404") || errorMessage.includes("not found")) {
      return {
        success: false,
        error: `Gemini model not available. All fallback models failed. Please check your API key has access to Gemini models. Visit https://aistudio.google.com/ to verify.`,
        errorCode: "API_ERROR",
      };
    }

    console.error("[Gemini] Unexpected error:", error);
    throw error;
  }
}

// ==================== CLAUDE IMPLEMENTATION ====================

async function generateWithClaude(
  messages: AIMessage[],
  model: string,
  maxTokens: number,
  temperature: number
): Promise<GenerateResult> {
  if (!claude) {
    return {
      success: false,
      error: "Claude is not configured. Set ANTHROPIC_API_KEY environment variable.",
      errorCode: "NO_API_KEY",
    };
  }

  try {
    // Claude requires system message to be separate from messages array
    const systemMessage = messages.find((m) => m.role === "system");
    const conversationMessages = messages
      .filter((m) => m.role !== "system")
      .map((msg) => ({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      }));

    const response = await claude.messages.create({
      model,
      max_tokens: maxTokens,
      temperature,
      system: systemMessage?.content,
      messages: conversationMessages,
    });

    const text = response.content[0]?.type === "text"
      ? response.content[0].text.trim()
      : "";

    if (!text) {
      return {
        success: false,
        error: "Claude did not generate a response",
        errorCode: "API_ERROR",
      };
    }

    return {
      success: true,
      text,
    };
  } catch (error: unknown) {
    // Handle specific Claude errors
    const errorMessage = (error instanceof Error ? error.message : String(error)).toLowerCase();
    const errorType = (error && typeof error === "object" && "type" in error) ? String(error.type) : "";

    if (errorMessage.includes("credit") || errorType === "insufficient_quota") {
      return {
        success: false,
        error: "Claude credits exhausted. Please check your billing.",
        errorCode: "QUOTA_EXCEEDED",
      };
    }

    if (errorMessage.includes("rate limit") || errorType === "rate_limit_error") {
      return {
        success: false,
        error: "Claude rate limit exceeded. Please try again later.",
        errorCode: "RATE_LIMIT",
      };
    }

    if (errorMessage.includes("api key") || errorType === "authentication_error") {
      return {
        success: false,
        error: "Invalid Claude API key.",
        errorCode: "NO_API_KEY",
      };
    }

    throw error;
  }
}
