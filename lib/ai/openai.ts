// lib/ai/openai.ts
// Re-export AI utilities for convenient imports
// Now supports OpenAI, Google Gemini, and Anthropic Claude

export {
  openai,
  gemini,
  claude,
  ACTIVE_PROVIDER,
  AI_CONFIG,
  AI_MODELS,
  getActiveConfig,
  type AIProvider,
  type AIProviderConfig,
} from "./config";

export { generateText, type AIMessage, type GenerateOptions, type GenerateResult } from "./adapter";

export { generateReviewReply } from "./generate-reply";
