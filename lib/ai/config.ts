// lib/ai/config.ts
import OpenAI from "openai";

if (!process.env.OPENAI_API_KEY) {
  console.warn(
    "Warning: OPENAI_API_KEY is not set. AI features will not work."
  );
}

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const AI_CONFIG = {
  model: "gpt-4o-mini" as const,
  maxTokens: 500,
  temperature: 0.7,
} as const;
