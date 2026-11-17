import { db } from "@/lib/db";
import { aiUsageLog } from "@/lib/db/schema";

// Pricing in USD per token
const CLAUDE_HAIKU_PRICING = {
  input: 0.1 / 1_000_000, // $0.10 per MTok
  output: 0.5 / 1_000_000, // $0.50 per MTok
};

const GEMINI_FLASH_PRICING = {
  input: 0.1 / 1_000_000, // $0.10 per MTok
  output: 0.4 / 1_000_000, // $0.40 per MTok
};

const MODEL_PRICING = {
  "claude-haiku-5-5": CLAUDE_HAIKU_PRICING,
  // Lite is billed below Flash; the Flash rate is a conservative placeholder
  // until confirmed at ai.google.dev/pricing.
  "gemini-3.5-flash-lite": GEMINI_FLASH_PRICING,
  "gemini-2.0-flash": GEMINI_FLASH_PRICING,
  // Legacy model name still present in older usage rows
  "gemini-2.0-flash-exp": GEMINI_FLASH_PRICING,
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
  cachedInputTokens,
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
    | "analyze"
    // One saved assistant report that called a model; counted by aiReportsPerMonth.
    | "report"
    // Not an AI call: marks a post published through the app so the monthly
    // post quota ignores posts synced from Google.
    | "post_publish";
  modelName: string;
  tokensInput: number;
  tokensOutput: number;
  cachedInputTokens?: number;
  metadata?: Record<string, unknown>;
}): Promise<{ totalTokens: number; totalCost: number }> {
  const pricing =
    MODEL_PRICING[modelName as keyof typeof MODEL_PRICING] ??
    MODEL_PRICING["claude-haiku-5-5"];

  const costInput = tokensInput * pricing.input;
  const costOutput = tokensOutput * pricing.output;
  const totalCost = costInput + costOutput;
  const totalTokens = tokensInput + tokensOutput;

  const mergedMetadata = {
    ...(metadata ?? {}),
    ...(cachedInputTokens !== undefined ? { cachedInputTokens } : {}),
  };

  await db.insert(aiUsageLog).values({
    userId,
    locationId: locationId ?? null,
    actionType,
    modelName,
    tokensInput,
    tokensOutput,
    tokensTotal: totalTokens,
    costUsd: totalCost.toFixed(6),
    metadata: Object.keys(mergedMetadata).length > 0 ? mergedMetadata : null,
  });

  return { totalTokens, totalCost };
}
