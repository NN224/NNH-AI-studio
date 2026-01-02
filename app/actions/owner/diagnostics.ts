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

    // Test 1: OAuth Environment Variables
    const oauthStart = performance.now();
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const oauthConfigured = !!(clientId && clientSecret);

    const missingOAuthVars: string[] = [];
    if (!clientId) missingOAuthVars.push("GOOGLE_CLIENT_ID");
    if (!clientSecret) missingOAuthVars.push("GOOGLE_CLIENT_SECRET");

    tests.push({
      id: "oauth-env-vars",
      name: "OAuth Environment Variables",
      status: oauthConfigured ? "pass" : "fail",
      message: oauthConfigured
        ? "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set"
        : `Missing: ${missingOAuthVars.join(", ")}`,
      latency: Math.round(performance.now() - oauthStart),
      error: !oauthConfigured
        ? `[Missing Google OAuth Configuration]\n` +
          missingOAuthVars.map(v => `  Variable: ${v}\n  Fix: Add ${v}=your_value to .env.local`).join("\n") +
          `\n  Get values from: https://console.cloud.google.com/apis/credentials`
        : undefined,
    });

    // Test 2: Google OAuth Endpoint Reachable
    const oauthEndpointStart = performance.now();
    const oauthEndpointUrl = "https://accounts.google.com/.well-known/openid-configuration";
    try {
      const response = await fetch(oauthEndpointUrl, {
        signal: AbortSignal.timeout(5000),
      });
      const latency = Math.round(performance.now() - oauthEndpointStart);

      tests.push({
        id: "oauth-endpoint",
        name: "Google OAuth Endpoint",
        status: response.ok ? "pass" : "fail",
        message: response.ok
          ? `Google OAuth endpoint reachable (${latency}ms)`
          : `Google OAuth endpoint returned ${response.status}`,
        latency,
        error: !response.ok
          ? `[Google OAuth Endpoint Error]\n` +
            `  URL: ${oauthEndpointUrl}\n` +
            `  Status: HTTP ${response.status}\n` +
            `  Fix: Check your internet connection or firewall settings`
          : undefined,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Network error";
      tests.push({
        id: "oauth-endpoint",
        name: "Google OAuth Endpoint",
        status: "fail",
        message: "Cannot reach Google OAuth endpoint",
        latency: Math.round(performance.now() - oauthEndpointStart),
        error: `[Google OAuth Endpoint Unreachable]\n` +
          `  URL: ${oauthEndpointUrl}\n` +
          `  Error: ${errorMsg}\n` +
          `  Possible causes:\n` +
          `    - No internet connection\n` +
          `    - Firewall blocking Google\n` +
          `  Fix: Check network connectivity`,
      });
    }

    // Test 3: Google Business Profile API Endpoint
    const gbpStart = performance.now();
    const gbpApiUrl = "https://mybusinessbusinessinformation.googleapis.com/$discovery/rest?version=v1";
    try {
      // Just check if the API endpoint is reachable (will return 401 without auth, but that's ok)
      const response = await fetch(gbpApiUrl, {
        signal: AbortSignal.timeout(5000),
      });
      const latency = Math.round(performance.now() - gbpStart);

      tests.push({
        id: "gbp-api-endpoint",
        name: "GBP API Endpoint",
        status: response.ok ? "pass" : "warning",
        message: response.ok
          ? `Google Business Profile API reachable (${latency}ms)`
          : `GBP API returned ${response.status} (may need auth)`,
        latency,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Network error";
      tests.push({
        id: "gbp-api-endpoint",
        name: "GBP API Endpoint",
        status: "fail",
        message: "Cannot reach Google Business Profile API",
        latency: Math.round(performance.now() - gbpStart),
        error: `[Google Business Profile API Unreachable]\n` +
          `  URL: ${gbpApiUrl}\n` +
          `  Error: ${errorMsg}\n` +
          `  Possible causes:\n` +
          `    - No internet connection\n` +
          `    - API endpoint changed\n` +
          `  Fix: Check https://developers.google.com/my-business for API updates`,
      });
    }

    // Test 4: Database Tables Accessible
    const dbStart = performance.now();
    try {
      const [accountCount] = await db.select({ count: count() }).from(googleAccounts);
      const [locationCount] = await db.select({ count: count() }).from(locations);
      const [reviewCount] = await db.select({ count: count() }).from(reviews);
      const latency = Math.round(performance.now() - dbStart);

      tests.push({
        id: "db-tables",
        name: "Google Data Tables",
        status: "pass",
        message: `Tables accessible (${latency}ms)`,
        latency,
        details: {
          googleAccounts: accountCount?.count ?? 0,
          locations: locationCount?.count ?? 0,
          reviews: reviewCount?.count ?? 0,
        },
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Database error";
      tests.push({
        id: "db-tables",
        name: "Google Data Tables",
        status: "fail",
        message: "Failed to query Google-related tables",
        latency: Math.round(performance.now() - dbStart),
        error: `[Database Query Error]\n` +
          `  Tables: google_accounts, locations, reviews\n` +
          `  Error: ${errorMsg}\n` +
          `  Possible causes:\n` +
          `    - Database connection failed\n` +
          `    - Tables don't exist (run migrations)\n` +
          `  Fix: Run 'npx drizzle-kit push' to sync schema`,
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

    const score = Math.round((summary.passed / (summary.total - summary.skipped || 1)) * 100);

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
      error: !geminiKey
        ? `[Missing Gemini API Key]\n` +
          `  Variable: GOOGLE_GENERATIVE_AI_API_KEY\n` +
          `  Fix: Add GOOGLE_GENERATIVE_AI_API_KEY=your_api_key to .env.local\n` +
          `  Get key from: https://aistudio.google.com/apikey`
        : undefined,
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
        const errorMsg = error instanceof Error ? error.message : "Unknown error";
        tests.push({
          id: "gemini-text-generation",
          name: "Gemini Text Generation",
          status: "fail",
          message: "Failed to generate text with Gemini",
          latency: Math.round(performance.now() - geminiGenStart),
          error: `[Gemini Text Generation Failed]\n` +
            `  Model: gemini-2.0-flash\n` +
            `  Error: ${errorMsg}\n` +
            `  Possible causes:\n` +
            `    - Invalid or expired API key\n` +
            `    - API quota exceeded\n` +
            `    - Model name changed\n` +
            `  Fix: Check API key at https://aistudio.google.com/apikey`,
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
          error: !hasEmbedding
            ? `[Gemini Embeddings Failed]\n` +
              `  Model: text-embedding-004\n` +
              `  Error: Empty embedding returned\n` +
              `  Fix: Check if embedding model is available`
            : undefined,
        });
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : "Unknown error";
        tests.push({
          id: "gemini-embeddings",
          name: "Gemini Embeddings",
          status: "fail",
          message: "Failed to generate embeddings",
          latency: Math.round(performance.now() - embeddingsStart),
          error: `[Gemini Embeddings Failed]\n` +
            `  Model: text-embedding-004\n` +
            `  Error: ${errorMsg}\n` +
            `  Possible causes:\n` +
            `    - Invalid API key\n` +
            `    - Embedding model not available\n` +
            `  Fix: Check https://ai.google.dev/gemini-api/docs/embeddings`,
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
      error: !anthropicKey
        ? `[Missing Anthropic API Key]\n` +
          `  Variable: ANTHROPIC_API_KEY\n` +
          `  Fix: Add ANTHROPIC_API_KEY=your_api_key to .env.local\n` +
          `  Get key from: https://console.anthropic.com/settings/keys`
        : undefined,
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
        const errorMsg = error instanceof Error ? error.message : "Unknown error";
        tests.push({
          id: "claude-text-generation",
          name: "Claude Text Generation",
          status: "fail",
          message: "Failed to generate text with Claude",
          latency: Math.round(performance.now() - claudeGenStart),
          error: `[Claude Text Generation Failed]\n` +
            `  Model: claude-haiku-4-5-20251001\n` +
            `  Error: ${errorMsg}\n` +
            `  Possible causes:\n` +
            `    - Invalid or expired API key\n` +
            `    - API quota exceeded\n` +
            `    - Model name changed\n` +
            `  Fix: Check API key at https://console.anthropic.com`,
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
        error: latency >= 500
          ? `[PostgreSQL Slow Connection]\n` +
            `  Latency: ${latency}ms (should be < 500ms)\n` +
            `  Possible causes:\n` +
            `    - Database server overloaded\n` +
            `    - Network latency issues\n` +
            `  Fix: Check Supabase dashboard for performance`
          : undefined,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      tests.push({
        id: "postgres-connection",
        name: "PostgreSQL Connection",
        status: "fail",
        message: "Failed to connect to PostgreSQL",
        latency: Math.round(performance.now() - pgConnStart),
        error: `[PostgreSQL Connection Failed]\n` +
          `  Error: ${errorMsg}\n` +
          `  Possible causes:\n` +
          `    - DATABASE_URL is incorrect\n` +
          `    - Database server is down\n` +
          `    - Network/firewall blocking\n` +
          `  Fix: Check DATABASE_URL in .env.local and Supabase dashboard`,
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
        error: latency >= 1000
          ? `[PostgreSQL Slow Queries]\n` +
            `  Latency: ${latency}ms (should be < 1000ms)\n` +
            `  Possible causes:\n` +
            `    - Missing database indexes\n` +
            `    - Large tables without optimization\n` +
            `  Fix: Check query performance in Supabase dashboard`
          : undefined,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      tests.push({
        id: "postgres-query-performance",
        name: "PostgreSQL Query Performance",
        status: "fail",
        message: "Query performance test failed",
        latency: Math.round(performance.now() - pgQueryStart),
        error: `[PostgreSQL Query Failed]\n` +
          `  Error: ${errorMsg}\n` +
          `  Possible causes:\n` +
          `    - Tables don't exist\n` +
          `    - Connection dropped\n` +
          `  Fix: Run 'npx drizzle-kit push' to sync schema`,
      });
    }

    // Test 3: Redis Configuration
    const redisConfigStart = performance.now();
    const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
    const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

    const missingRedisVars: string[] = [];
    if (!redisUrl) missingRedisVars.push("UPSTASH_REDIS_REST_URL");
    if (!redisToken) missingRedisVars.push("UPSTASH_REDIS_REST_TOKEN");

    tests.push({
      id: "redis-config",
      name: "Redis Configuration",
      status: redisUrl && redisToken ? "pass" : "fail",
      message: redisUrl && redisToken
        ? "Upstash Redis credentials configured"
        : `Missing: ${missingRedisVars.join(", ")}`,
      latency: Math.round(performance.now() - redisConfigStart),
      error: missingRedisVars.length > 0
        ? `[Missing Redis Configuration]\n` +
          missingRedisVars.map(v => `  Variable: ${v}\n  Fix: Add ${v}=your_value to .env.local`).join("\n") +
          `\n  Get values from: https://console.upstash.com → Your Database → REST API`
        : undefined,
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
          error: !response.ok
            ? `[Redis PING Failed]\n` +
              `  URL: ${redisUrl}/ping\n` +
              `  Status: HTTP ${response.status}\n` +
              `  Possible causes:\n` +
              `    - Invalid UPSTASH_REDIS_REST_TOKEN\n` +
              `    - Redis database disabled\n` +
              `  Fix: Check https://console.upstash.com`
            : latency >= 200
              ? `[Redis Slow Response]\n` +
                `  Latency: ${latency}ms (should be < 200ms)\n` +
                `  Possible causes:\n` +
                `    - High Redis load\n` +
                `    - Network latency\n` +
                `  Fix: Check Upstash dashboard for usage`
              : undefined,
        });
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : "Unknown error";
        tests.push({
          id: "redis-ping",
          name: "Redis PING",
          status: "fail",
          message: "Failed to ping Redis",
          latency: Math.round(performance.now() - redisPingStart),
          error: `[Redis PING Failed]\n` +
            `  URL: ${redisUrl}/ping\n` +
            `  Error: ${errorMsg}\n` +
            `  Possible causes:\n` +
            `    - Invalid Redis URL\n` +
            `    - Network issue\n` +
            `  Fix: Check UPSTASH_REDIS_REST_URL format`,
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
          error: !valueMatches
            ? `[Redis SET/GET Mismatch]\n` +
              `  Set value: ${testValue}\n` +
              `  Got value: ${getData.result}\n` +
              `  Possible causes:\n` +
              `    - Redis data corruption\n` +
              `    - Encoding issue\n` +
              `  Fix: Check Redis data in Upstash dashboard`
            : undefined,
        });
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : "Unknown error";
        tests.push({
          id: "redis-set-get",
          name: "Redis SET/GET",
          status: "fail",
          message: "SET/GET test failed",
          latency: Math.round(performance.now() - redisSetGetStart),
          error: `[Redis SET/GET Failed]\n` +
            `  Error: ${errorMsg}\n` +
            `  Possible causes:\n` +
            `    - Redis connection dropped\n` +
            `    - Invalid credentials\n` +
            `  Fix: Check https://console.upstash.com`,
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

    const missingInngestVars: string[] = [];
    if (!signingKey) missingInngestVars.push("INNGEST_SIGNING_KEY");
    if (!eventKey) missingInngestVars.push("INNGEST_EVENT_KEY");

    tests.push({
      id: "inngest-config",
      name: "Inngest Configuration",
      status: signingKey && eventKey ? "pass" : "fail",
      message: signingKey && eventKey
        ? "Inngest keys are configured"
        : `Missing: ${missingInngestVars.join(", ")}`,
      latency: Math.round(performance.now() - inngestConfigStart),
      error: missingInngestVars.length > 0
        ? `[Missing Inngest Configuration]\n` +
          missingInngestVars.map(v => `  Variable: ${v}\n  Fix: Add ${v}=your_value to .env.local`).join("\n") +
          `\n  Get values from: https://app.inngest.com → Your App → Manage → Keys`
        : undefined,
    });

    // Test 2: Inngest Health Check
    const inngestHealthStart = performance.now();
    const inngestHealthUrl = "https://api.inngest.com/health";
    try {
      const response = await fetch(inngestHealthUrl, {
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
        error: !response.ok
          ? `[Inngest API Issue]\n` +
            `  URL: ${inngestHealthUrl}\n` +
            `  Status: HTTP ${response.status}\n` +
            `  Note: This may be temporary\n` +
            `  Check: https://status.inngest.com`
          : undefined,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      tests.push({
        id: "inngest-health",
        name: "Inngest API Health",
        status: "warning",
        message: "Could not reach Inngest API (may be normal in dev)",
        latency: Math.round(performance.now() - inngestHealthStart),
        error: `[Inngest API Unreachable]\n` +
          `  URL: ${inngestHealthUrl}\n` +
          `  Error: ${errorMsg}\n` +
          `  Note: In dev mode, this is normal if using local dev server\n` +
          `  Check: https://status.inngest.com`,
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
      error: !(signingKey && eventKey)
        ? `[Inngest Client Not Ready]\n` +
          `  Missing keys - events cannot be sent\n` +
          `  Fix: Configure INNGEST_SIGNING_KEY and INNGEST_EVENT_KEY in .env.local`
        : undefined,
    });

    // Test 4: Supabase Storage
    const storageStart = performance.now();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && supabaseKey) {
      const storageUrl = `${supabaseUrl}/storage/v1/bucket`;
      try {
        const response = await fetch(storageUrl, {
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
          error: !response.ok
            ? `[Supabase Storage Issue]\n` +
              `  URL: ${storageUrl}\n` +
              `  Status: HTTP ${response.status}\n` +
              `  Possible causes:\n` +
              `    - Invalid SUPABASE_SERVICE_ROLE_KEY\n` +
              `    - Storage not enabled in project\n` +
              `  Fix: Check https://supabase.com/dashboard → Storage`
            : undefined,
        });
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : "Unknown error";
        tests.push({
          id: "supabase-storage",
          name: "Supabase Storage",
          status: "fail",
          message: "Failed to access Supabase Storage",
          latency: Math.round(performance.now() - storageStart),
          error: `[Supabase Storage Failed]\n` +
            `  URL: ${supabaseUrl}/storage/v1/bucket\n` +
            `  Error: ${errorMsg}\n` +
            `  Possible causes:\n` +
            `    - Invalid Supabase URL\n` +
            `    - Network issue\n` +
            `  Fix: Check NEXT_PUBLIC_SUPABASE_URL in .env.local`,
        });
      }
    } else {
      const missingSupabaseVars: string[] = [];
      if (!supabaseUrl) missingSupabaseVars.push("NEXT_PUBLIC_SUPABASE_URL");
      if (!supabaseKey) missingSupabaseVars.push("SUPABASE_SERVICE_ROLE_KEY");

      tests.push({
        id: "supabase-storage",
        name: "Supabase Storage",
        status: "skipped",
        message: "Skipped: Supabase not configured",
        latency: 0,
        error: `[Missing Supabase Configuration]\n` +
          missingSupabaseVars.map(v => `  Variable: ${v}`).join("\n") +
          `\n  Fix: Add these variables to .env.local\n` +
          `  Get values from: https://supabase.com/dashboard → Project Settings → API`,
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
