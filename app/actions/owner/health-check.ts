"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import {
  profiles,
  locations,
  googleAccounts,
  reviews,
  knowledgeBase,
} from "@/lib/db/schema";
import { generateText } from "ai";
import { google, anthropic } from "@/lib/ai/config";
import { count, isNull, notInArray, sql } from "drizzle-orm";

const OWNER_EMAIL = "info@nnh.ae";

const REQUIRED_ENV_VARS = [
  "DATABASE_URL",
  "OPENAI_API_KEY",
  "GOOGLE_CLIENT_ID",
] as const;

export interface SystemHealthResult {
  status: "ok" | "error";
  dbConnected: boolean;
  dbLatency: number;
  missingVars: string[];
  checkedAt: string;
}

export interface IntegrationStatus {
  name: string;
  status: "online" | "offline" | "degraded";
  latency: number;
  errorMessage?: string;
}

export interface IntegrationsResult {
  status: "ok" | "error";
  integrations: IntegrationStatus[];
  checkedAt: string;
}

export interface DataIntegrityIssue {
  name: string;
  description: string;
  count: number;
  severity: "low" | "medium" | "high";
}

export interface DataIntegrityResult {
  status: "ok" | "warning" | "error";
  issues: DataIntegrityIssue[];
  totalIssues: number;
  checkedAt: string;
}

const checkSystemHealthSchema = z.object({});

export const checkSystemHealthAction = createSafeAction(
  checkSystemHealthSchema,
  async (_input, ctx): Promise<SystemHealthResult> => {
    const { db, user } = ctx;

    // Owner-only check
    if (user.email !== OWNER_EMAIL) {
      throw new Error("Unauthorized: Owner access required");
    }

    let dbConnected = false;
    let dbLatency = 0;
    const missingVars: string[] = [];

    // Check database connection
    try {
      const startTime = performance.now();
      await db.select().from(profiles).limit(1);
      dbLatency = Math.round(performance.now() - startTime);
      dbConnected = true;
    } catch {
      dbConnected = false;
      dbLatency = -1;
    }

    // Check environment variables
    for (const envVar of REQUIRED_ENV_VARS) {
      if (!process.env[envVar]) {
        missingVars.push(envVar);
      }
    }

    const status = dbConnected && missingVars.length === 0 ? "ok" : "error";

    return {
      status,
      dbConnected,
      dbLatency,
      missingVars,
      checkedAt: new Date().toISOString(),
    };
  }
);

// ============================================================================
// Check Integrations
// ============================================================================

const checkIntegrationsSchema = z.object({});

async function checkGoogleOAuth(): Promise<IntegrationStatus> {
  const name = "Google OAuth";
  const startTime = performance.now();

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return {
      name,
      status: "offline",
      latency: -1,
      errorMessage: "Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET",
    };
  }

  return {
    name,
    status: "online",
    latency: Math.round(performance.now() - startTime),
  };
}

async function checkGemini(): Promise<IntegrationStatus> {
  const name = "Gemini AI";
  const startTime = performance.now();

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return {
      name,
      status: "offline",
      latency: -1,
      errorMessage: "Missing GOOGLE_GENERATIVE_AI_API_KEY",
    };
  }

  try {
    await generateText({
      model: google("gemini-2.0-flash"),
      prompt: "Reply with OK",
      maxRetries: 1,
    });

    return {
      name,
      status: "online",
      latency: Math.round(performance.now() - startTime),
    };
  } catch (error) {
    return {
      name,
      status: "offline",
      latency: Math.round(performance.now() - startTime),
      errorMessage:
        error instanceof Error ? error.message : "Failed to connect to Gemini",
    };
  }
}

async function checkAnthropic(): Promise<IntegrationStatus> {
  const name = "Anthropic Claude";
  const startTime = performance.now();

  if (!process.env.ANTHROPIC_API_KEY) {
    return {
      name,
      status: "offline",
      latency: -1,
      errorMessage: "Missing ANTHROPIC_API_KEY",
    };
  }

  try {
    await generateText({
      model: anthropic("claude-haiku-4-5-20251001"),
      prompt: "Reply with OK",
      maxRetries: 1,
    });

    return {
      name,
      status: "online",
      latency: Math.round(performance.now() - startTime),
    };
  } catch (error) {
    return {
      name,
      status: "offline",
      latency: Math.round(performance.now() - startTime),
      errorMessage:
        error instanceof Error
          ? error.message
          : "Failed to connect to Anthropic",
    };
  }
}

async function checkInngest(): Promise<IntegrationStatus> {
  const name = "Inngest";
  const startTime = performance.now();

  const signingKey = process.env.INNGEST_SIGNING_KEY;
  const eventKey = process.env.INNGEST_EVENT_KEY;

  const missingKeys: string[] = [];
  if (!signingKey) missingKeys.push("INNGEST_SIGNING_KEY");
  if (!eventKey) missingKeys.push("INNGEST_EVENT_KEY");

  if (missingKeys.length > 0) {
    return {
      name,
      status: "offline",
      latency: -1,
      errorMessage: `Missing ${missingKeys.join(", ")}`,
    };
  }

  return {
    name,
    status: "online",
    latency: Math.round(performance.now() - startTime),
  };
}

export const checkIntegrationsAction = createSafeAction(
  checkIntegrationsSchema,
  async (_input, ctx): Promise<IntegrationsResult> => {
    const { user } = ctx;

    // Owner-only check
    if (user.email !== OWNER_EMAIL) {
      throw new Error("Unauthorized: Owner access required");
    }

    // Run all integration checks in parallel
    const integrations = await Promise.all([
      checkGoogleOAuth(),
      checkGemini(),
      checkAnthropic(),
      checkInngest(),
    ]);

    const allOnline = integrations.every((i) => i.status === "online");

    return {
      status: allOnline ? "ok" : "error",
      integrations,
      checkedAt: new Date().toISOString(),
    };
  }
);

// ============================================================================
// Check Data Integrity
// ============================================================================

const checkDataIntegritySchema = z.object({});

export const checkDataIntegrityAction = createSafeAction(
  checkDataIntegritySchema,
  async (_input, ctx): Promise<DataIntegrityResult> => {
    const { db, user } = ctx;

    // Owner-only check
    if (user.email !== OWNER_EMAIL) {
      throw new Error("Unauthorized: Owner access required");
    }

    const issues: DataIntegrityIssue[] = [];

    // 1. Count orphaned locations (accountId references non-existent google_accounts)
    const validAccountIds = db
      .select({ id: googleAccounts.id })
      .from(googleAccounts);

    const [orphanedLocationsResult] = await db
      .select({ count: count() })
      .from(locations)
      .where(notInArray(locations.accountId, validAccountIds));

    const orphanedLocationsCount = orphanedLocationsResult?.count ?? 0;
    if (orphanedLocationsCount > 0) {
      issues.push({
        name: "Orphaned Locations",
        description:
          "Locations with accountId referencing non-existent Google accounts",
        count: orphanedLocationsCount,
        severity: "high",
      });
    }

    // 2. Count reviews without embeddings
    const [reviewsWithoutEmbeddingsResult] = await db
      .select({ count: count() })
      .from(reviews)
      .where(isNull(reviews.embedding));

    const reviewsWithoutEmbeddings = reviewsWithoutEmbeddingsResult?.count ?? 0;
    if (reviewsWithoutEmbeddings > 0) {
      issues.push({
        name: "Reviews Missing Embeddings",
        description: "Reviews that have not been processed for semantic search",
        count: reviewsWithoutEmbeddings,
        severity: "medium",
      });
    }

    // 3. Count knowledge base entries without embeddings
    const [kbWithoutEmbeddingsResult] = await db
      .select({ count: count() })
      .from(knowledgeBase)
      .where(isNull(knowledgeBase.embedding));

    const kbWithoutEmbeddings = kbWithoutEmbeddingsResult?.count ?? 0;
    if (kbWithoutEmbeddings > 0) {
      issues.push({
        name: "Knowledge Base Missing Embeddings",
        description:
          "Knowledge base entries that have not been processed for semantic search",
        count: kbWithoutEmbeddings,
        severity: "medium",
      });
    }

    // Determine overall status
    const totalIssues = issues.reduce((sum, issue) => sum + issue.count, 0);
    const hasHighSeverity = issues.some((i) => i.severity === "high");
    const status: DataIntegrityResult["status"] =
      totalIssues === 0 ? "ok" : hasHighSeverity ? "error" : "warning";

    return {
      status,
      issues,
      totalIssues,
      checkedAt: new Date().toISOString(),
    };
  }
);
