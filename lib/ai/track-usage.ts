import { db } from "@/lib/db";
import { aiUsageLog } from "@/lib/db/schema";

// Gemini Pricing (as of Jan 2026)
const GEMINI_PRICING = {
  "gemini-2.0-flash-exp": {
    input: 0.0001 / 1000, // $0.0001 per 1K tokens
    output: 0.0004 / 1000, // $0.0004 per 1K tokens
  },
  "gemini-embedding-001": {
    input: 0.00001 / 1000, // $0.00001 per 1K tokens
    output: 0,
  },
  "gemini-1.5-flash": {
    input: 0.000075 / 1000, // $0.000075 per 1K tokens
    output: 0.0003 / 1000, // $0.0003 per 1K tokens
  },
  "gemini-1.5-pro": {
    input: 0.0025 / 1000, // $0.0025 per 1K tokens
    output: 0.0075 / 1000, // $0.0075 per 1K tokens
  },
};

export async function trackAIUsage({
  userId,
  locationId,
  actionType,
  modelName,
  tokensInput,
  tokensOutput,
  metadata,
}: {
  userId: string;
  locationId?: string;
  actionType:
    | "chat"
    | "reply"
    | "post"
    | "embedding"
    | "daily_brief"
    | "analyze";
  modelName: string;
  tokensInput: number;
  tokensOutput: number;
  metadata?: Record<string, unknown>;
}): Promise<{ totalTokens: number; totalCost: number }> {
  const pricing =
    GEMINI_PRICING[modelName as keyof typeof GEMINI_PRICING] ??
    GEMINI_PRICING["gemini-2.0-flash-exp"];

  const costInput = tokensInput * pricing.input;
  const costOutput = tokensOutput * pricing.output;
  const totalCost = costInput + costOutput;
  const totalTokens = tokensInput + tokensOutput;

  await db.insert(aiUsageLog).values({
    userId,
    locationId: locationId ?? null,
    actionType,
    modelName,
    tokensInput,
    tokensOutput,
    tokensTotal: totalTokens,
    costUsd: totalCost.toFixed(6),
    metadata,
  });

  return { totalTokens, totalCost };
}
