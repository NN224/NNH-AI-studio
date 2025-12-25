// lib/ai/config.ts
import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import Anthropic from "@anthropic-ai/sdk";
import "dotenv/config";
// ==================== PROVIDER TYPES ====================

export type AIProvider = "openai" | "gemini" | "claude";

export interface AIProviderConfig {
  provider: AIProvider;
  model: string;
  maxTokens: number;
  temperature: number;
}

// ==================== ENVIRONMENT VARIABLES ====================

// Check for API keys
const hasOpenAI = !!process.env.OPENAI_API_KEY;
const hasGemini = !!process.env.GOOGLE_AI_API_KEY;
const hasClaude = !!process.env.ANTHROPIC_API_KEY;

if (!hasOpenAI && !hasGemini && !hasClaude) {
  console.warn(
    "⚠️ Warning: No AI provider API keys found. AI features will not work."
  );
  console.warn("   Set one of: OPENAI_API_KEY, GOOGLE_AI_API_KEY, or ANTHROPIC_API_KEY");
}

// ==================== ACTIVE PROVIDER ====================

// Determine active provider based on environment variable or fallback
const envProvider = process.env.AI_PROVIDER as AIProvider | undefined;
const validProviders: AIProvider[] = [];

if (hasOpenAI) validProviders.push("openai");
if (hasGemini) validProviders.push("gemini");
if (hasClaude) validProviders.push("claude");

// Select active provider
export const ACTIVE_PROVIDER: AIProvider =
  envProvider && validProviders.includes(envProvider)
    ? envProvider
    : validProviders[0] || "openai";

// ==================== CLIENT INITIALIZATION ====================

// OpenAI Client
export const openai = hasOpenAI
  ? new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })
  : null;

// Google Gemini Client
export const gemini = hasGemini
  ? new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!)
  : null;

// Anthropic Claude Client
export const claude = hasClaude
  ? new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    })
  : null;

// ==================== MODEL CONFIGURATIONS ====================

export const AI_MODELS = {
  openai: {
    default: "gpt-4o-mini",
    advanced: "gpt-4o",
    cheap: "gpt-3.5-turbo",
  },
  gemini: {
    default: "gemini-2.0-flash-exp",
    advanced: "gemini-2.0-flash-thinking-exp-01-21",
    fast: "gemini-2.0-flash-exp",
    stable: "gemini-1.5-flash",
    pro: "gemini-1.5-pro",
  },
  claude: {
    default: "claude-3-5-sonnet-20241022",
    advanced: "claude-3-5-sonnet-20241022",
    cheap: "claude-3-5-haiku-20241022",
  },
} as const;

// ==================== DEFAULT AI CONFIG ====================

export const AI_CONFIG: Record<AIProvider, AIProviderConfig> = {
  openai: {
    provider: "openai",
    model: AI_MODELS.openai.default,
    maxTokens: 500,
    temperature: 0.7,
  },
  gemini: {
    provider: "gemini",
    model: AI_MODELS.gemini.default,
    maxTokens: 500,
    temperature: 0.7,
  },
  claude: {
    provider: "claude",
    model: AI_MODELS.claude.default,
    maxTokens: 500,
    temperature: 0.7,
  },
};

// Get active config
export const getActiveConfig = (): AIProviderConfig => {
  return AI_CONFIG[ACTIVE_PROVIDER];
};

// Log active provider on startup
if (typeof window === "undefined") {
  console.log(`✅ Active AI Provider: ${ACTIVE_PROVIDER} (${getActiveConfig().model})`);
}
