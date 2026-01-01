"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { googleAccounts, locations, reviews, profiles } from "@/lib/db/schema";
import { count, eq, sql, desc } from "drizzle-orm";
import { generateText, embed } from "ai";
import { google, anthropic } from "@/lib/ai/config";
import { inngest } from "@/lib/inngest/client";

const OWNER_EMAIL = "info@nnh.ae";

// ============================================================================
// Types
// ============================================================================

export interface DiagnosticTestResult {
  id: string;
  name: string;
  status: "pass" | "fail" | "warning" | "skipped";
  message: string;
  latency: number;
  details?: Record<string, unknown>;
  error?: string;
}

export interface DiagnosticSuiteResult {
  category: string;
  tests: DiagnosticTestResult[];
  summary: {
    total: number;
    passed: number;
    failed: number;
    warnings: number;
    skipped: number;
  };
  score: number;
  executedAt: string;
}

// ============================================================================
// Google Diagnostics
// ============================================================================

const runGoogleDiagnosticsSchema = z.object({});

export const runGoogleDiagnosticsAction = createSafeAction(
  runGoogleDiagnosticsSchema,
  async (_input, ctx): Promise<DiagnosticSuiteResult> => {
    const { db, user } = ctx;

    if (user.email !== OWNER_EMAIL) {
      throw new Error("Unauthorized: Owner access required");
    }

    const tests: DiagnosticTestResult[] = [];

    // Test 1: Check OAuth Configuration
    const oauthStart = performance.now();
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    tests.push({
      id: "oauth-config",
      name: "OAuth Configuration",
      status: clientId && clientSecret ? "pass" : "fail",
      message: clientId && clientSecret
        ? "Google OAuth credentials are configured"
        : `Missing: ${!clientId ? "GOOGLE_CLIENT_ID " : ""}${!clientSecret ? "GOOGLE_CLIENT_SECRET" : ""}`,
      latency: Math.round(performance.now() - oauthStart),
      details: {
        hasClientId: !!clientId,
        hasClientSecret: !!clientSecret,
      },
    });

    // Test 2: Check Connected Accounts
    const accountsStart = performance.now();
    try {
      const [accountsResult] = await db
        .select({ count: count() })
        .from(googleAccounts);

      const [connectedResult] = await db
        .select({ count: count() })
        .from(googleAccounts)
        .where(eq(googleAccounts.status, "connected"));

      const totalAccounts = accountsResult?.count ?? 0;
      const connectedAccounts = connectedResult?.count ?? 0;

      tests.push({
        id: "connected-accounts",
        name: "Connected Google Accounts",
        status: connectedAccounts > 0 ? "pass" : totalAccounts > 0 ? "warning" : "fail",
        message: connectedAccounts > 0
          ? `${connectedAccounts} of ${totalAccounts} accounts connected`
          : totalAccounts > 0
            ? "No accounts are currently connected"
            : "No Google accounts found in database",
        latency: Math.round(performance.now() - accountsStart),
        details: {
          totalAccounts,
          connectedAccounts,
          disconnectedAccounts: totalAccounts - connectedAccounts,
        },
      });
    } catch (error) {
      tests.push({
        id: "connected-accounts",
        name: "Connected Google Accounts",
        status: "fail",
        message: "Failed to query accounts",
        latency: Math.round(performance.now() - accountsStart),
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }

    // Test 3: Check Token Validity
    const tokenStart = performance.now();
    try {
      const accounts = await db
        .select({
          id: googleAccounts.id,
          email: googleAccounts.googleEmail,
          tokenExpiresAt: googleAccounts.tokenExpiresAt,
          status: googleAccounts.status,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.status, "connected"))
        .limit(5);

      const now = new Date();
      const validTokens = accounts.filter(
        (a) => a.tokenExpiresAt && new Date(a.tokenExpiresAt) > now
      );
      const expiredTokens = accounts.filter(
        (a) => a.tokenExpiresAt && new Date(a.tokenExpiresAt) <= now
      );

      tests.push({
        id: "token-validity",
        name: "OAuth Token Validity",
        status: expiredTokens.length === 0 ? "pass" : validTokens.length > 0 ? "warning" : "fail",
        message: expiredTokens.length === 0
          ? `All ${validTokens.length} tokens are valid`
          : `${expiredTokens.length} expired, ${validTokens.length} valid`,
        latency: Math.round(performance.now() - tokenStart),
        details: {
          validTokens: validTokens.length,
          expiredTokens: expiredTokens.length,
          expiredEmails: expiredTokens.map(a => a.email),
        },
      });
    } catch (error) {
      tests.push({
        id: "token-validity",
        name: "OAuth Token Validity",
        status: "fail",
        message: "Failed to check token validity",
        latency: Math.round(performance.now() - tokenStart),
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }

    // Test 4: Check Synced Locations
    const locationsStart = performance.now();
    try {
      const [locationsResult] = await db
        .select({ count: count() })
        .from(locations);

      const [recentSync] = await db
        .select({ lastSyncAt: locations.lastSyncAt })
        .from(locations)
        .orderBy(desc(locations.lastSyncAt))
        .limit(1);

      const totalLocations = locationsResult?.count ?? 0;
      const lastSync = recentSync?.lastSyncAt;
      const hoursSinceSync = lastSync
        ? Math.round((Date.now() - new Date(lastSync).getTime()) / (1000 * 60 * 60))
        : null;

      tests.push({
        id: "synced-locations",
        name: "Synced Locations",
        status: totalLocations > 0 ? (hoursSinceSync && hoursSinceSync < 24 ? "pass" : "warning") : "fail",
        message: totalLocations > 0
          ? `${totalLocations} locations synced${hoursSinceSync !== null ? `, last sync ${hoursSinceSync}h ago` : ""}`
          : "No locations synced from Google Business Profile",
        latency: Math.round(performance.now() - locationsStart),
        details: {
          totalLocations,
          lastSyncAt: lastSync?.toISOString(),
          hoursSinceSync,
        },
      });
    } catch (error) {
      tests.push({
        id: "synced-locations",
        name: "Synced Locations",
        status: "fail",
        message: "Failed to query locations",
        latency: Math.round(performance.now() - locationsStart),
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }

    // Test 5: Check Reviews Sync
    const reviewsStart = performance.now();
    try {
      const [reviewsResult] = await db
        .select({ count: count() })
        .from(reviews);

      const [recentReview] = await db
        .select({ createdAt: reviews.createdAt })
        .from(reviews)
        .orderBy(desc(reviews.createdAt))
        .limit(1);

      const totalReviews = reviewsResult?.count ?? 0;
      const latestReview = recentReview?.createdAt;

      tests.push({
        id: "synced-reviews",
        name: "Synced Reviews",
        status: totalReviews > 0 ? "pass" : "warning",
        message: totalReviews > 0
          ? `${totalReviews} reviews synced`
          : "No reviews synced yet",
        latency: Math.round(performance.now() - reviewsStart),
        details: {
          totalReviews,
          latestReviewAt: latestReview?.toISOString(),
        },
      });
    } catch (error) {
      tests.push({
        id: "synced-reviews",
        name: "Synced Reviews",
        status: "fail",
        message: "Failed to query reviews",
        latency: Math.round(performance.now() - reviewsStart),
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }

    // Calculate summary
    const summary = {
      total: tests.length,
      passed: tests.filter((t) => t.status === "pass").length,
      failed: tests.filter((t) => t.status === "fail").length,
      warnings: tests.filter((t) => t.status === "warning").length,
      skipped: tests.filter((t) => t.status === "skipped").length,
    };

    const score = Math.round((summary.passed / summary.total) * 100);

    return {
      category: "google",
      tests,
      summary,
      score,
      executedAt: new Date().toISOString(),
    };
  }
);

// ============================================================================
// AI Diagnostics
// ============================================================================

const runAIDiagnosticsSchema = z.object({});

export const runAIDiagnosticsAction = createSafeAction(
  runAIDiagnosticsSchema,
  async (_input, ctx): Promise<DiagnosticSuiteResult> => {
    const { user } = ctx;

    if (user.email !== OWNER_EMAIL) {
      throw new Error("Unauthorized: Owner access required");
    }

    const tests: DiagnosticTestResult[] = [];

    // Test 1: Gemini API Key
    const geminiKeyStart = performance.now();
    const geminiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

    tests.push({
      id: "gemini-api-key",
      name: "Gemini API Key",
      status: geminiKey ? "pass" : "fail",
      message: geminiKey
        ? "GOOGLE_GENERATIVE_AI_API_KEY is configured"
        : "Missing GOOGLE_GENERATIVE_AI_API_KEY",
      latency: Math.round(performance.now() - geminiKeyStart),
    });

    // Test 2: Gemini Text Generation
    if (geminiKey) {
      const geminiGenStart = performance.now();
      try {
        const result = await generateText({
          model: google("gemini-2.0-flash"),
          prompt: "Reply with exactly: OK",
        });

        const responseOk = result.text?.toLowerCase().includes("ok");

        tests.push({
          id: "gemini-text-generation",
          name: "Gemini Text Generation",
          status: responseOk ? "pass" : "warning",
          message: responseOk
            ? `Gemini responded correctly in ${Math.round(performance.now() - geminiGenStart)}ms`
            : `Unexpected response: ${result.text?.substring(0, 50)}`,
          latency: Math.round(performance.now() - geminiGenStart),
          details: {
            model: "gemini-2.0-flash",
            response: result.text?.substring(0, 100),
          },
        });
      } catch (error) {
        tests.push({
          id: "gemini-text-generation",
          name: "Gemini Text Generation",
          status: "fail",
          message: "Failed to generate text with Gemini",
          latency: Math.round(performance.now() - geminiGenStart),
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    } else {
      tests.push({
        id: "gemini-text-generation",
        name: "Gemini Text Generation",
        status: "skipped",
        message: "Skipped: API key not configured",
        latency: 0,
      });
    }

    // Test 3: Gemini Embeddings
    if (geminiKey) {
      const embeddingsStart = performance.now();
      try {
        const result = await embed({
          model: google.textEmbeddingModel("text-embedding-004"),
          value: "Test embedding generation",
        });

        const hasEmbedding = result.embedding && result.embedding.length > 0;

        tests.push({
          id: "gemini-embeddings",
          name: "Gemini Embeddings",
          status: hasEmbedding ? "pass" : "fail",
          message: hasEmbedding
            ? `Generated ${result.embedding.length}-dimension embedding in ${Math.round(performance.now() - embeddingsStart)}ms`
            : "Failed to generate embedding",
          latency: Math.round(performance.now() - embeddingsStart),
          details: {
            model: "text-embedding-004",
            dimensions: result.embedding?.length,
          },
        });
      } catch (error) {
        tests.push({
          id: "gemini-embeddings",
          name: "Gemini Embeddings",
          status: "fail",
          message: "Failed to generate embeddings",
          latency: Math.round(performance.now() - embeddingsStart),
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    } else {
      tests.push({
        id: "gemini-embeddings",
        name: "Gemini Embeddings",
        status: "skipped",
        message: "Skipped: API key not configured",
        latency: 0,
      });
    }

    // Test 4: Anthropic API Key
    const anthropicKeyStart = performance.now();
    const anthropicKey = process.env.ANTHROPIC_API_KEY;

    tests.push({
      id: "anthropic-api-key",
      name: "Anthropic API Key",
      status: anthropicKey ? "pass" : "fail",
      message: anthropicKey
        ? "ANTHROPIC_API_KEY is configured"
        : "Missing ANTHROPIC_API_KEY",
      latency: Math.round(performance.now() - anthropicKeyStart),
    });

    // Test 5: Claude Text Generation
    if (anthropicKey) {
      const claudeGenStart = performance.now();
      try {
        const result = await generateText({
          model: anthropic("claude-haiku-4-5-20251001"),
          prompt: "Reply with exactly: OK",
        });

        const responseOk = result.text?.toLowerCase().includes("ok");

        tests.push({
          id: "claude-text-generation",
          name: "Claude Text Generation",
          status: responseOk ? "pass" : "warning",
          message: responseOk
            ? `Claude responded correctly in ${Math.round(performance.now() - claudeGenStart)}ms`
            : `Unexpected response: ${result.text?.substring(0, 50)}`,
          latency: Math.round(performance.now() - claudeGenStart),
          details: {
            model: "claude-haiku-4-5-20251001",
            response: result.text?.substring(0, 100),
          },
        });
      } catch (error) {
        tests.push({
          id: "claude-text-generation",
          name: "Claude Text Generation",
          status: "fail",
          message: "Failed to generate text with Claude",
          latency: Math.round(performance.now() - claudeGenStart),
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    } else {
      tests.push({
        id: "claude-text-generation",
        name: "Claude Text Generation",
        status: "skipped",
        message: "Skipped: API key not configured",
        latency: 0,
      });
    }

    // Calculate summary
    const summary = {
      total: tests.length,
      passed: tests.filter((t) => t.status === "pass").length,
      failed: tests.filter((t) => t.status === "fail").length,
      warnings: tests.filter((t) => t.status === "warning").length,
      skipped: tests.filter((t) => t.status === "skipped").length,
    };

    const score = Math.round(
      (summary.passed / (summary.total - summary.skipped || 1)) * 100
    );

    return {
      category: "ai",
      tests,
      summary,
      score,
      executedAt: new Date().toISOString(),
    };
  }
);

// ============================================================================
// Database Diagnostics
// ============================================================================

const runDatabaseDiagnosticsSchema = z.object({});

export const runDatabaseDiagnosticsAction = createSafeAction(
  runDatabaseDiagnosticsSchema,
  async (_input, ctx): Promise<DiagnosticSuiteResult> => {
    const { db, user } = ctx;

    if (user.email !== OWNER_EMAIL) {
      throw new Error("Unauthorized: Owner access required");
    }

    const tests: DiagnosticTestResult[] = [];

    // Test 1: PostgreSQL Connection
    const pgConnStart = performance.now();
    try {
      const result = await db.execute(sql`SELECT 1 as test, NOW() as server_time`);
      const latency = Math.round(performance.now() - pgConnStart);

      tests.push({
        id: "postgres-connection",
        name: "PostgreSQL Connection",
        status: latency < 100 ? "pass" : latency < 500 ? "warning" : "fail",
        message: `Connected successfully in ${latency}ms`,
        latency,
        details: {
          serverTime: (result as unknown as { rows: { server_time: string }[] }).rows?.[0]?.server_time,
        },
      });
    } catch (error) {
      tests.push({
        id: "postgres-connection",
        name: "PostgreSQL Connection",
        status: "fail",
        message: "Failed to connect to PostgreSQL",
        latency: Math.round(performance.now() - pgConnStart),
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }

    // Test 2: PostgreSQL Query Performance
    const pgQueryStart = performance.now();
    try {
      const [profileCount] = await db.select({ count: count() }).from(profiles);
      const [locationCount] = await db.select({ count: count() }).from(locations);
      const [reviewCount] = await db.select({ count: count() }).from(reviews);
      const latency = Math.round(performance.now() - pgQueryStart);

      tests.push({
        id: "postgres-query-performance",
        name: "PostgreSQL Query Performance",
        status: latency < 200 ? "pass" : latency < 1000 ? "warning" : "fail",
        message: `3 count queries completed in ${latency}ms`,
        latency,
        details: {
          profiles: profileCount?.count ?? 0,
          locations: locationCount?.count ?? 0,
          reviews: reviewCount?.count ?? 0,
        },
      });
    } catch (error) {
      tests.push({
        id: "postgres-query-performance",
        name: "PostgreSQL Query Performance",
        status: "fail",
        message: "Query performance test failed",
        latency: Math.round(performance.now() - pgQueryStart),
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }

    // Test 3: Redis Configuration
    const redisConfigStart = performance.now();
    const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
    const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

    tests.push({
      id: "redis-config",
      name: "Redis Configuration",
      status: redisUrl && redisToken ? "pass" : "fail",
      message: redisUrl && redisToken
        ? "Upstash Redis credentials configured"
        : `Missing: ${!redisUrl ? "UPSTASH_REDIS_REST_URL " : ""}${!redisToken ? "UPSTASH_REDIS_REST_TOKEN" : ""}`,
      latency: Math.round(performance.now() - redisConfigStart),
    });

    // Test 4: Redis Connection (PING)
    if (redisUrl && redisToken) {
      const redisPingStart = performance.now();
      try {
        const response = await fetch(`${redisUrl}/ping`, {
          headers: { Authorization: `Bearer ${redisToken}` },
          signal: AbortSignal.timeout(5000),
        });

        const data = await response.json();
        const latency = Math.round(performance.now() - redisPingStart);

        tests.push({
          id: "redis-ping",
          name: "Redis PING",
          status: response.ok ? (latency < 200 ? "pass" : "warning") : "fail",
          message: response.ok
            ? `PONG received in ${latency}ms`
            : `Failed with status ${response.status}`,
          latency,
          details: { response: data },
        });
      } catch (error) {
        tests.push({
          id: "redis-ping",
          name: "Redis PING",
          status: "fail",
          message: "Failed to ping Redis",
          latency: Math.round(performance.now() - redisPingStart),
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    } else {
      tests.push({
        id: "redis-ping",
        name: "Redis PING",
        status: "skipped",
        message: "Skipped: Redis not configured",
        latency: 0,
      });
    }

    // Test 5: Redis SET/GET
    if (redisUrl && redisToken) {
      const redisSetGetStart = performance.now();
      const testKey = `diagnostic:test:${Date.now()}`;
      const testValue = "diagnostic-test-value";

      try {
        // SET
        const setResponse = await fetch(`${redisUrl}/set/${testKey}/${testValue}?EX=60`, {
          headers: { Authorization: `Bearer ${redisToken}` },
          signal: AbortSignal.timeout(5000),
        });

        // GET
        const getResponse = await fetch(`${redisUrl}/get/${testKey}`, {
          headers: { Authorization: `Bearer ${redisToken}` },
          signal: AbortSignal.timeout(5000),
        });

        const getData = await getResponse.json();
        const latency = Math.round(performance.now() - redisSetGetStart);
        const valueMatches = getData.result === testValue;

        // DELETE
        await fetch(`${redisUrl}/del/${testKey}`, {
          headers: { Authorization: `Bearer ${redisToken}` },
        });

        tests.push({
          id: "redis-set-get",
          name: "Redis SET/GET",
          status: valueMatches ? "pass" : "fail",
          message: valueMatches
            ? `SET/GET completed in ${latency}ms`
            : "Value mismatch after GET",
          latency,
          details: {
            setValue: testValue,
            getValue: getData.result,
          },
        });
      } catch (error) {
        tests.push({
          id: "redis-set-get",
          name: "Redis SET/GET",
          status: "fail",
          message: "SET/GET test failed",
          latency: Math.round(performance.now() - redisSetGetStart),
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    } else {
      tests.push({
        id: "redis-set-get",
        name: "Redis SET/GET",
        status: "skipped",
        message: "Skipped: Redis not configured",
        latency: 0,
      });
    }

    // Calculate summary
    const summary = {
      total: tests.length,
      passed: tests.filter((t) => t.status === "pass").length,
      failed: tests.filter((t) => t.status === "fail").length,
      warnings: tests.filter((t) => t.status === "warning").length,
      skipped: tests.filter((t) => t.status === "skipped").length,
    };

    const score = Math.round(
      (summary.passed / (summary.total - summary.skipped || 1)) * 100
    );

    return {
      category: "database",
      tests,
      summary,
      score,
      executedAt: new Date().toISOString(),
    };
  }
);

// ============================================================================
// Sync Diagnostics
// ============================================================================

const runSyncDiagnosticsSchema = z.object({});

export const runSyncDiagnosticsAction = createSafeAction(
  runSyncDiagnosticsSchema,
  async (_input, ctx): Promise<DiagnosticSuiteResult> => {
    const { db, user } = ctx;

    if (user.email !== OWNER_EMAIL) {
      throw new Error("Unauthorized: Owner access required");
    }

    const tests: DiagnosticTestResult[] = [];

    // Test 1: Inngest Configuration
    const inngestConfigStart = performance.now();
    const signingKey = process.env.INNGEST_SIGNING_KEY;
    const eventKey = process.env.INNGEST_EVENT_KEY;

    tests.push({
      id: "inngest-config",
      name: "Inngest Configuration",
      status: signingKey && eventKey ? "pass" : "fail",
      message: signingKey && eventKey
        ? "Inngest keys are configured"
        : `Missing: ${!signingKey ? "INNGEST_SIGNING_KEY " : ""}${!eventKey ? "INNGEST_EVENT_KEY" : ""}`,
      latency: Math.round(performance.now() - inngestConfigStart),
    });

    // Test 2: Inngest Health Check
    const inngestHealthStart = performance.now();
    try {
      const response = await fetch("https://api.inngest.com/health", {
        signal: AbortSignal.timeout(5000),
      });

      const latency = Math.round(performance.now() - inngestHealthStart);

      tests.push({
        id: "inngest-health",
        name: "Inngest API Health",
        status: response.ok ? "pass" : "warning",
        message: response.ok
          ? `Inngest API is healthy (${latency}ms)`
          : `Inngest API returned ${response.status}`,
        latency,
      });
    } catch (error) {
      tests.push({
        id: "inngest-health",
        name: "Inngest API Health",
        status: "warning",
        message: "Could not reach Inngest API (may be normal in dev)",
        latency: Math.round(performance.now() - inngestHealthStart),
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }

    // Test 3: Inngest Client Ready
    const inngestClientStart = performance.now();
    tests.push({
      id: "inngest-client",
      name: "Inngest Client Ready",
      status: signingKey && eventKey ? "pass" : "warning",
      message: signingKey && eventKey
        ? "Inngest client is configured and ready to send events"
        : "Inngest client available but missing keys",
      latency: Math.round(performance.now() - inngestClientStart),
      details: {
        clientId: "nnh-ai-studio",
        availableEvents: [
          "app/cron.sync_all",
          "app/sync.all",
          "app/sync.account_locations",
          "app/sync.location_reviews",
          "app/sync.location_media",
        ],
      },
    });

    // Test 4: Check Recent Sync Activity
    const syncActivityStart = performance.now();
    try {
      const recentLocations = await db
        .select({
          id: locations.id,
          name: locations.locationName,
          lastSyncAt: locations.lastSyncAt,
        })
        .from(locations)
        .orderBy(desc(locations.lastSyncAt))
        .limit(5);

      const now = Date.now();
      const recentlySynced = recentLocations.filter(
        (l) => l.lastSyncAt && now - new Date(l.lastSyncAt).getTime() < 24 * 60 * 60 * 1000
      );

      tests.push({
        id: "recent-sync-activity",
        name: "Recent Sync Activity",
        status: recentlySynced.length > 0 ? "pass" : recentLocations.length > 0 ? "warning" : "fail",
        message: recentlySynced.length > 0
          ? `${recentlySynced.length} locations synced in last 24h`
          : recentLocations.length > 0
            ? "No locations synced in last 24h"
            : "No sync activity found",
        latency: Math.round(performance.now() - syncActivityStart),
        details: {
          totalChecked: recentLocations.length,
          recentlySynced: recentlySynced.length,
          lastSync: recentLocations[0]?.lastSyncAt?.toISOString(),
        },
      });
    } catch (error) {
      tests.push({
        id: "recent-sync-activity",
        name: "Recent Sync Activity",
        status: "fail",
        message: "Failed to check sync activity",
        latency: Math.round(performance.now() - syncActivityStart),
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }

    // Test 5: Supabase Storage
    const storageStart = performance.now();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && supabaseKey) {
      try {
        const response = await fetch(`${supabaseUrl}/storage/v1/bucket`, {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
          },
          signal: AbortSignal.timeout(5000),
        });

        const latency = Math.round(performance.now() - storageStart);

        tests.push({
          id: "supabase-storage",
          name: "Supabase Storage",
          status: response.ok ? "pass" : "warning",
          message: response.ok
            ? `Storage API accessible (${latency}ms)`
            : `Storage API returned ${response.status}`,
          latency,
        });
      } catch (error) {
        tests.push({
          id: "supabase-storage",
          name: "Supabase Storage",
          status: "fail",
          message: "Failed to access Supabase Storage",
          latency: Math.round(performance.now() - storageStart),
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    } else {
      tests.push({
        id: "supabase-storage",
        name: "Supabase Storage",
        status: "skipped",
        message: "Skipped: Supabase not configured",
        latency: 0,
      });
    }

    // Calculate summary
    const summary = {
      total: tests.length,
      passed: tests.filter((t) => t.status === "pass").length,
      failed: tests.filter((t) => t.status === "fail").length,
      warnings: tests.filter((t) => t.status === "warning").length,
      skipped: tests.filter((t) => t.status === "skipped").length,
    };

    const score = Math.round(
      (summary.passed / (summary.total - summary.skipped || 1)) * 100
    );

    return {
      category: "sync",
      tests,
      summary,
      score,
      executedAt: new Date().toISOString(),
    };
  }
);
