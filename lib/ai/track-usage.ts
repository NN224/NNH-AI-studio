import { db } from "@/lib/db";
import { aiUsageLog } from "@/lib/db/schema";
import { eq, and, gte, sql } from "drizzle-orm";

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

// Get user's cost this month
export async function getUserMonthlyCost(userId: string): Promise<number> {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const result = await db
    .select({ total: sql<string>`SUM(${aiUsageLog.costUsd})::text` })
    .from(aiUsageLog)
    .where(
      and(
        eq(aiUsageLog.userId, userId),
        gte(aiUsageLog.createdAt, startOfMonth),
      ),
    );

  return parseFloat(result[0]?.total || "0");
}

// Get user's usage this month (for limits)
export async function getAIUsageThisMonth(
  userId: string,
): Promise<{ tokens: number; cost: number }> {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const result = await db
    .select({
      totalTokens: sql<number>`SUM(${aiUsageLog.tokensTotal})`,
      totalCost: sql<string>`SUM(${aiUsageLog.costUsd})::text`,
    })
    .from(aiUsageLog)
    .where(
      and(
        eq(aiUsageLog.userId, userId),
        gte(aiUsageLog.createdAt, startOfMonth),
      ),
    );

  return {
    tokens: result[0]?.totalTokens || 0,
    cost: parseFloat(result[0]?.totalCost || "0"),
  };
}

// Get usage by location for billing breakdown
export async function getLocationUsageThisMonth(
  locationId: string,
): Promise<{ tokens: number; cost: number }> {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const result = await db
    .select({
      totalTokens: sql<number>`SUM(${aiUsageLog.tokensTotal})`,
      totalCost: sql<string>`SUM(${aiUsageLog.costUsd})::text`,
    })
    .from(aiUsageLog)
    .where(
      and(
        eq(aiUsageLog.locationId, locationId),
        gte(aiUsageLog.createdAt, startOfMonth),
      ),
    );

  return {
    tokens: result[0]?.totalTokens || 0,
    cost: parseFloat(result[0]?.totalCost || "0"),
  };
}

// Get daily usage for the last 30 days
export async function getDailyUsageLast30Days(userId: string): Promise<
  Array<{
    date: string;
    tokens: number;
    cost: number;
    requests: number;
  }>
> {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  thirtyDaysAgo.setHours(0, 0, 0, 0);

  const result = await db
    .select({
      date: sql<string>`DATE(${aiUsageLog.createdAt})`,
      tokens: sql<number>`SUM(${aiUsageLog.tokensTotal})`,
      cost: sql<string>`SUM(${aiUsageLog.costUsd})::text`,
      requests: sql<number>`COUNT(*)`,
    })
    .from(aiUsageLog)
    .where(
      and(
        eq(aiUsageLog.userId, userId),
        gte(aiUsageLog.createdAt, thirtyDaysAgo),
      ),
    )
    .groupBy(sql`DATE(${aiUsageLog.createdAt})`)
    .orderBy(sql`DATE(${aiUsageLog.createdAt})`);

  return result.map((row) => ({
    date: row.date,
    tokens: row.tokens,
    cost: parseFloat(row.cost),
    requests: row.requests,
  }));
}

// Get usage by action type for analytics
export async function getUsageByActionType(
  userId: string,
  days: number = 30,
): Promise<
  Array<{
    actionType: string;
    tokens: number;
    cost: number;
    requests: number;
  }>
> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  const result = await db
    .select({
      actionType: aiUsageLog.actionType,
      tokens: sql<number>`SUM(${aiUsageLog.tokensTotal})`,
      cost: sql<string>`SUM(${aiUsageLog.costUsd})::text`,
      requests: sql<number>`COUNT(*)`,
    })
    .from(aiUsageLog)
    .where(
      and(eq(aiUsageLog.userId, userId), gte(aiUsageLog.createdAt, startDate)),
    )
    .groupBy(aiUsageLog.actionType)
    .orderBy(sql`COUNT(*) DESC`);

  return result.map((row) => ({
    actionType: row.actionType,
    tokens: row.tokens,
    cost: parseFloat(row.cost),
    requests: row.requests,
  }));
}
