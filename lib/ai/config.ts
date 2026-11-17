// lib/ai/config.ts
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import {
  createAnthropic,
  type AnthropicLanguageModelOptions,
} from "@ai-sdk/anthropic";

// 1. Model IDs
// Primary text model: Claude Haiku 5.5 (cheapest current Claude model)
export const CLAUDE_MODEL_ID = "claude-haiku-5-5";
// Text fallback: Gemini 2.0 Flash
// gemini-2.0-flash was retired by Google (404 since Oct 2026); lite is the cheapest current tier.
export const GEMINI_MODEL_ID = "gemini-3.5-flash-lite";
// Embeddings: Gemini only (Anthropic has no embeddings API)
export const EMBEDDING_MODEL_ID = "gemini-embedding-001";

// 2. Initialize Providers
// Make sure to add API keys in .env file
export const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

// Organization-level keys (not scoped to a workspace) must name the workspace
// on every request, otherwise the API answers 400. Workspace-scoped keys
// ignore the header, so sending it when set is always safe.
const anthropicWorkspaceId = process.env.ANTHROPIC_WORKSPACE_ID?.trim() ?? "";

/**
 * @ai-sdk/anthropic drops `thinking: { type: "disabled" }` instead of sending
 * it, and Haiku 5.5 thinks adaptively by default. Thinking then consumes the
 * whole max_tokens budget and the reply text comes back empty (seen on Arabic
 * posts). Sending the disabled flag ourselves keeps every call's tokens for
 * the answer. Calls that explicitly request thinking are left untouched.
 */
export function withThinkingDisabled(body: string): string {
  try {
    const parsed = JSON.parse(body) as Record<string, unknown>;
    if (parsed.thinking !== undefined) return body;
    return JSON.stringify({ ...parsed, thinking: { type: "disabled" } });
  } catch {
    return body;
  }
}

const anthropicFetch: typeof fetch = (input, init) => {
  const body = init?.body;
  return fetch(
    input,
    typeof body === "string"
      ? { ...init, body: withThinkingDisabled(body) }
      : init,
  );
};

export const anthropic = createAnthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  fetch: anthropicFetch,
  ...(anthropicWorkspaceId !== ""
    ? { headers: { "anthropic-workspace-id": anthropicWorkspaceId } }
    : {}),
});

export function hasAnthropicKey(): boolean {
  const key = process.env.ANTHROPIC_API_KEY;
  return typeof key === "string" && key.trim() !== "";
}

export function hasGoogleKey(): boolean {
  const key = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  return typeof key === "string" && key.trim() !== "";
}

// 3. Define The AI Stack
export const AI_CONFIG = {
  // Primary Brain: Claude Haiku 5.5
  chatModel: anthropic(CLAUDE_MODEL_ID),
  fastModel: anthropic(CLAUDE_MODEL_ID),

  // Fallback when the Claude call fails: Gemini 2.0 Flash
  fallbackModel: google(GEMINI_MODEL_ID),

  // Memory Core: Gemini Embedding 001
  // 768 dimensions for semantic search; use providerOptions in embed() for outputDimensionality
  embeddingModel: google.embedding(EMBEDDING_MODEL_ID),

  // Haiku 5.5 supports adaptive thinking; for this app's short, structured
  // outputs we turn it off and run at the lowest effort to minimise cost.
  providerOptions: {
    anthropic: {
      // Classification and short replies: no thinking tokens, lowest effort.
      // Haiku 5.5 rejects `temperature` ("deprecated for this model"), so no
      // call may pass it; the request fails and falls back to templates.
      // The SDK does not send this flag; `anthropicFetch` above adds it.
      thinking: { type: "disabled" },
      effort: "low",
    } satisfies AnthropicLanguageModelOptions,
  },

  maxOutputTokens: {
    reply: 600,
    analysis: 800,
    chat: 1500,
    brief: 1500,
    // Assistant reports: up to ten themes with quotes plus suggestions, Arabic included.
    report: 4000,
  } as const,

  // Settings
  maxRetries: 3,
  timeout: 45000, // 45 seconds
  // One model attempt of an assistant report: it reads up to 300 reviews.
  reportTimeoutMs: 90000,
};
