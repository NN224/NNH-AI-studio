// lib/ai/config.ts
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createAnthropic } from "@ai-sdk/anthropic";

// 1. Initialize Providers
// Make sure to add API keys in .env file
export const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

export const anthropic = createAnthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// 2. Define The AI Stack (2025 Edition)
export const AI_CONFIG = {
  // Primary Brain: Gemini 2.0 Flash
  // Ultra-fast with excellent context analysis
  chatModel: google("gemini-2.0-flash"),

  // Fast/Human Touch: Claude Haiku 4.5
  // For tasks requiring distinctive language styling
  fastModel: anthropic("claude-haiku-4-5-20251001"),

  // Memory Core: Gemini Embedding 001 (text-embedding-004 deprecated for v1beta)
  // 768 dimensions for semantic search; use providerOptions in embed() for outputDimensionality
  embeddingModel: google.embeddingModel("gemini-embedding-001"),

  // Settings
  maxRetries: 3,
  timeout: 45000, // 45 seconds
};
