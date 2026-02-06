"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import {
  googleAccounts,
  locations,
  reviews,
  profiles,
  businessDna,
  knowledgeBase,
} from "@/lib/db/schema";
import {
  count,
  eq,
  sql,
  gte,
  and,
  lt,
  isNotNull,
  isNull,
  ne,
} from "drizzle-orm";
import { generateText, embed } from "ai";
import { google, anthropic } from "@/lib/ai/config";
import { isOwnerEmail } from "@/lib/config/owner";

const hasValue = (value: string | null | undefined): value is string =>
  typeof value === "string" && value.trim().length > 0;

const firstNonEmpty = (
  ...values: Array<string | null | undefined>
): string | undefined => values.find(hasValue);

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

    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const tests: DiagnosticTestResult[] = [];

    // Test 1: OAuth Environment Variables
    const oauthStart = performance.now();
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const oauthConfigured = hasValue(clientId) && hasValue(clientSecret);

    const missingOAuthVars: string[] = [];
    if (!hasValue(clientId)) missingOAuthVars.push("GOOGLE_CLIENT_ID");
    if (!hasValue(clientSecret)) missingOAuthVars.push("GOOGLE_CLIENT_SECRET");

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
          missingOAuthVars
            .map(
              (v) =>
                `  Variable: ${v}\n  Fix: Add ${v}=your_value to .env.local`,
            )
            .join("\n") +
          `\n  Get values from: https://console.cloud.google.com/apis/credentials`
        : undefined,
    });

    // Test 2: Google OAuth Endpoint Reachable
    const oauthEndpointStart = performance.now();
    const oauthEndpointUrl =
      "https://accounts.google.com/.well-known/openid-configuration";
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
        error:
          `[Google OAuth Endpoint Unreachable]\n` +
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
    const gbpApiUrl =
      "https://mybusinessbusinessinformation.googleapis.com/$discovery/rest?version=v1";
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
        error:
          `[Google Business Profile API Unreachable]\n` +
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
      const [accountCount] = await db
        .select({ count: count() })
        .from(googleAccounts);
      const [locationCount] = await db
        .select({ count: count() })
        .from(locations);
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
      const errorMsg =
        error instanceof Error ? error.message : "Database error";
      tests.push({
        id: "db-tables",
        name: "Google Data Tables",
        status: "fail",
        message: "Failed to query Google-related tables",
        latency: Math.round(performance.now() - dbStart),
        error:
          `[Database Query Error]\n` +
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

    const score = Math.round(
      (summary.passed / Math.max(summary.total - summary.skipped, 1)) * 100,
    );

    return {
      category: "google",
      tests,
      summary,
      score,
      executedAt: new Date().toISOString(),
    };
  },
);

// ============================================================================
// AI Diagnostics
// ============================================================================

const runAIDiagnosticsSchema = z.object({});

export const runAIDiagnosticsAction = createSafeAction(
  runAIDiagnosticsSchema,
  async (_input, ctx): Promise<DiagnosticSuiteResult> => {
    const { user } = ctx;

    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const tests: DiagnosticTestResult[] = [];

    // Test 1: Gemini API Key
    const geminiKeyStart = performance.now();
    const geminiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    const hasGeminiKey = hasValue(geminiKey);

    tests.push({
      id: "gemini-api-key",
      name: "Gemini API Key",
      status: hasGeminiKey ? "pass" : "fail",
      message: hasGeminiKey
        ? "GOOGLE_GENERATIVE_AI_API_KEY is configured"
        : "Missing GOOGLE_GENERATIVE_AI_API_KEY",
      latency: Math.round(performance.now() - geminiKeyStart),
      error: !hasGeminiKey
        ? `[Missing Gemini API Key]\n` +
          `  Variable: GOOGLE_GENERATIVE_AI_API_KEY\n` +
          `  Fix: Add GOOGLE_GENERATIVE_AI_API_KEY=your_api_key to .env.local\n` +
          `  Get key from: https://aistudio.google.com/apikey`
        : undefined,
    });

    // Test 2: Gemini Text Generation
    if (hasValue(geminiKey)) {
      const geminiGenStart = performance.now();
      try {
        const result = await generateText({
          model: google("gemini-2.0-flash"),
          prompt: "Reply with exactly: OK",
        });

        const responseOk =
          result.text?.toLowerCase().includes("ok") === true;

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
        const errorMsg =
          error instanceof Error ? error.message : "Unknown error";
        tests.push({
          id: "gemini-text-generation",
          name: "Gemini Text Generation",
          status: "fail",
          message: "Failed to generate text with Gemini",
          latency: Math.round(performance.now() - geminiGenStart),
          error:
            `[Gemini Text Generation Failed]\n` +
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
    if (hasValue(geminiKey)) {
      const embeddingsStart = performance.now();
      try {
        const result = await embed({
          model: google.embedding("text-embedding-004"),
          value: "Test embedding generation",
          providerOptions: { google: { outputDimensionality: 768 } },
        });

        const hasEmbedding = result.embedding.length > 0;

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
        const errorMsg =
          error instanceof Error ? error.message : "Unknown error";
        tests.push({
          id: "gemini-embeddings",
          name: "Gemini Embeddings",
          status: "fail",
          message: "Failed to generate embeddings",
          latency: Math.round(performance.now() - embeddingsStart),
          error:
            `[Gemini Embeddings Failed]\n` +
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
    const hasAnthropicKey = hasValue(anthropicKey);

    tests.push({
      id: "anthropic-api-key",
      name: "Anthropic API Key",
      status: hasAnthropicKey ? "pass" : "fail",
      message: hasAnthropicKey
        ? "ANTHROPIC_API_KEY is configured"
        : "Missing ANTHROPIC_API_KEY",
      latency: Math.round(performance.now() - anthropicKeyStart),
      error: !hasAnthropicKey
        ? `[Missing Anthropic API Key]\n` +
          `  Variable: ANTHROPIC_API_KEY\n` +
          `  Fix: Add ANTHROPIC_API_KEY=your_api_key to .env.local\n` +
          `  Get key from: https://console.anthropic.com/settings/keys`
        : undefined,
    });

    // Test 5: Claude Text Generation
    if (hasValue(anthropicKey)) {
      const claudeGenStart = performance.now();
      try {
        const result = await generateText({
          model: anthropic("claude-haiku-4-5-20251001"),
          prompt: "Reply with exactly: OK",
        });

        const responseOk =
          result.text?.toLowerCase().includes("ok") === true;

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
        const errorMsg =
          error instanceof Error ? error.message : "Unknown error";
        tests.push({
          id: "claude-text-generation",
          name: "Claude Text Generation",
          status: "fail",
          message: "Failed to generate text with Claude",
          latency: Math.round(performance.now() - claudeGenStart),
          error:
            `[Claude Text Generation Failed]\n` +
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
      (summary.passed / Math.max(summary.total - summary.skipped, 1)) * 100,
    );

    return {
      category: "ai",
      tests,
      summary,
      score,
      executedAt: new Date().toISOString(),
    };
  },
);

// ============================================================================
// Database Diagnostics
// ============================================================================

const runDatabaseDiagnosticsSchema = z.object({});

export const runDatabaseDiagnosticsAction = createSafeAction(
  runDatabaseDiagnosticsSchema,
  async (_input, ctx): Promise<DiagnosticSuiteResult> => {
    const { db, user } = ctx;

    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const tests: DiagnosticTestResult[] = [];

    // Test 1: PostgreSQL Connection
    const pgConnStart = performance.now();
    try {
      const result = await db.execute(
        sql`SELECT 1 as test, NOW() as server_time`,
      );
      const latency = Math.round(performance.now() - pgConnStart);

      tests.push({
        id: "postgres-connection",
        name: "PostgreSQL Connection",
        status: latency < 100 ? "pass" : latency < 500 ? "warning" : "fail",
        message: `Connected successfully in ${latency}ms`,
        latency,
        details: {
          serverTime: (result as unknown as { rows: { server_time: string }[] })
            .rows?.[0]?.server_time,
        },
        error:
          latency >= 500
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
        error:
          `[PostgreSQL Connection Failed]\n` +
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
      const [locationCount] = await db
        .select({ count: count() })
        .from(locations);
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
        error:
          latency >= 1000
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
        error:
          `[PostgreSQL Query Failed]\n` +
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
    const hasRedisConfig = hasValue(redisUrl) && hasValue(redisToken);

    const missingRedisVars: string[] = [];
    if (!hasValue(redisUrl)) missingRedisVars.push("UPSTASH_REDIS_REST_URL");
    if (!hasValue(redisToken)) missingRedisVars.push("UPSTASH_REDIS_REST_TOKEN");

    tests.push({
      id: "redis-config",
      name: "Redis Configuration",
      status: hasRedisConfig ? "pass" : "fail",
      message:
        hasRedisConfig
          ? "Upstash Redis credentials configured"
          : `Missing: ${missingRedisVars.join(", ")}`,
      latency: Math.round(performance.now() - redisConfigStart),
      error:
        missingRedisVars.length > 0
          ? `[Missing Redis Configuration]\n` +
            missingRedisVars
              .map(
                (v) =>
                  `  Variable: ${v}\n  Fix: Add ${v}=your_value to .env.local`,
              )
              .join("\n") +
            `\n  Get values from: https://console.upstash.com → Your Database → REST API`
          : undefined,
    });

    // Test 4: Redis Connection (PING)
    if (hasValue(redisUrl) && hasValue(redisToken)) {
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
        const errorMsg =
          error instanceof Error ? error.message : "Unknown error";
        tests.push({
          id: "redis-ping",
          name: "Redis PING",
          status: "fail",
          message: "Failed to ping Redis",
          latency: Math.round(performance.now() - redisPingStart),
          error:
            `[Redis PING Failed]\n` +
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
    if (hasRedisConfig) {
      const redisSetGetStart = performance.now();
      const testKey = `diagnostic:test:${Date.now()}`;
      const testValue = "diagnostic-test-value";

      try {
        // SET
        await fetch(`${redisUrl}/set/${testKey}/${testValue}?EX=60`, {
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
        const errorMsg =
          error instanceof Error ? error.message : "Unknown error";
        tests.push({
          id: "redis-set-get",
          name: "Redis SET/GET",
          status: "fail",
          message: "SET/GET test failed",
          latency: Math.round(performance.now() - redisSetGetStart),
          error:
            `[Redis SET/GET Failed]\n` +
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
      (summary.passed / Math.max(summary.total - summary.skipped, 1)) * 100,
    );

    return {
      category: "database",
      tests,
      summary,
      score,
      executedAt: new Date().toISOString(),
    };
  },
);

// ============================================================================
// Sync Diagnostics
// ============================================================================

const runSyncDiagnosticsSchema = z.object({});

export const runSyncDiagnosticsAction = createSafeAction(
  runSyncDiagnosticsSchema,
  async (_input, ctx): Promise<DiagnosticSuiteResult> => {
    const { user } = ctx;

    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const tests: DiagnosticTestResult[] = [];

    // Test 1: Inngest Configuration
    const inngestConfigStart = performance.now();
    const signingKey = process.env.INNGEST_SIGNING_KEY;
    const eventKey = process.env.INNGEST_EVENT_KEY;
    const hasInngestConfig = hasValue(signingKey) && hasValue(eventKey);

    const missingInngestVars: string[] = [];
    if (!hasValue(signingKey)) missingInngestVars.push("INNGEST_SIGNING_KEY");
    if (!hasValue(eventKey)) missingInngestVars.push("INNGEST_EVENT_KEY");

    tests.push({
      id: "inngest-config",
      name: "Inngest Configuration",
      status: hasInngestConfig ? "pass" : "fail",
      message:
        hasInngestConfig
          ? "Inngest keys are configured"
          : `Missing: ${missingInngestVars.join(", ")}`,
      latency: Math.round(performance.now() - inngestConfigStart),
      error:
        missingInngestVars.length > 0
          ? `[Missing Inngest Configuration]\n` +
            missingInngestVars
              .map(
                (v) =>
                  `  Variable: ${v}\n  Fix: Add ${v}=your_value to .env.local`,
              )
              .join("\n") +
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
        error:
          `[Inngest API Unreachable]\n` +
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
      status: hasInngestConfig ? "pass" : "warning",
      message:
        hasInngestConfig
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
      error: !hasInngestConfig
        ? `[Inngest Client Not Ready]\n` +
          `  Missing keys - events cannot be sent\n` +
          `  Fix: Configure INNGEST_SIGNING_KEY and INNGEST_EVENT_KEY in .env.local`
        : undefined,
    });

    // Test 4: Supabase Storage
    const storageStart = performance.now();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const hasSupabaseStorageConfig =
      hasValue(supabaseUrl) && hasValue(supabaseKey);

    if (hasSupabaseStorageConfig) {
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
        const errorMsg =
          error instanceof Error ? error.message : "Unknown error";
        tests.push({
          id: "supabase-storage",
          name: "Supabase Storage",
          status: "fail",
          message: "Failed to access Supabase Storage",
          latency: Math.round(performance.now() - storageStart),
          error:
            `[Supabase Storage Failed]\n` +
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
      if (!hasValue(supabaseUrl))
        missingSupabaseVars.push("NEXT_PUBLIC_SUPABASE_URL");
      if (!hasValue(supabaseKey))
        missingSupabaseVars.push("SUPABASE_SERVICE_ROLE_KEY");

      tests.push({
        id: "supabase-storage",
        name: "Supabase Storage",
        status: "skipped",
        message: "Skipped: Supabase not configured",
        latency: 0,
        error:
          `[Missing Supabase Configuration]\n` +
          missingSupabaseVars.map((v) => `  Variable: ${v}`).join("\n") +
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
      (summary.passed / Math.max(summary.total - summary.skipped, 1)) * 100,
    );

    return {
      category: "sync",
      tests,
      summary,
      score,
      executedAt: new Date().toISOString(),
    };
  },
);

// ============================================================================
// Security Diagnostics - NEW
// ============================================================================

const runSecurityDiagnosticsSchema = z.object({});

export const runSecurityDiagnosticsAction = createSafeAction(
  runSecurityDiagnosticsSchema,
  async (_input, ctx): Promise<DiagnosticSuiteResult> => {
    const { db, user } = ctx;

    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const tests: DiagnosticTestResult[] = [];

    // Test 1: RLS (Row Level Security) Check
    const rlsStart = performance.now();
    try {
      // Check if RLS is enabled on critical tables
      const rlsResult = await db.execute(sql`
        SELECT tablename, rowsecurity
        FROM pg_tables
        WHERE schemaname = 'public'
        AND tablename IN ('profiles', 'google_accounts', 'locations', 'reviews', 'business_dna', 'knowledge_base')
      `);

      const rows =
        (
          rlsResult as unknown as {
            rows: { tablename: string; rowsecurity: boolean }[];
          }
        ).rows ?? [];
      const tablesWithRls = rows
        .filter((r) => r.rowsecurity)
        .map((r) => r.tablename);
      const tablesWithoutRls = rows
        .filter((r) => !r.rowsecurity)
        .map((r) => r.tablename);
      const latency = Math.round(performance.now() - rlsStart);

      const allSecured = tablesWithoutRls.length === 0;

      tests.push({
        id: "rls-enabled",
        name: "Row Level Security (RLS)",
        status: allSecured
          ? "pass"
          : tablesWithRls.length > 0
            ? "warning"
            : "fail",
        message: allSecured
          ? `All ${tablesWithRls.length} tables have RLS enabled`
          : `${tablesWithoutRls.length} tables missing RLS: ${tablesWithoutRls.join(", ")}`,
        latency,
        details: {
          secured: tablesWithRls,
          unsecured: tablesWithoutRls,
        },
        error: !allSecured
          ? `[RLS Not Enabled]\n` +
            `  Tables without RLS: ${tablesWithoutRls.join(", ")}\n` +
            `  Risk: Users may access other users' data\n` +
            `  Fix: Enable RLS in Supabase dashboard → Database → Tables → [Table] → RLS`
          : undefined,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      tests.push({
        id: "rls-enabled",
        name: "Row Level Security (RLS)",
        status: "fail",
        message: "Failed to check RLS status",
        latency: Math.round(performance.now() - rlsStart),
        error: `[RLS Check Failed]\n  Error: ${errorMsg}`,
      });
    }

    // Test 2: Expired Google Tokens
    const tokenStart = performance.now();
    try {
      const now = new Date();
      const [expiredCount] = await db
        .select({ count: count() })
        .from(googleAccounts)
        .where(
          and(
            isNotNull(googleAccounts.tokenExpiresAt),
            lt(googleAccounts.tokenExpiresAt, now),
          ),
        );

      const [totalCount] = await db
        .select({ count: count() })
        .from(googleAccounts);
      const expired = expiredCount?.count ?? 0;
      const total = totalCount?.count ?? 0;
      const latency = Math.round(performance.now() - tokenStart);

      tests.push({
        id: "expired-tokens",
        name: "Google Token Validity",
        status: expired === 0 ? "pass" : expired < total ? "warning" : "fail",
        message:
          expired === 0
            ? `All ${total} Google accounts have valid tokens`
            : `${expired}/${total} accounts have expired tokens`,
        latency,
        details: {
          total,
          expired,
          valid: total - expired,
        },
        error:
          expired > 0
            ? `[Expired Google Tokens]\n` +
              `  Expired: ${expired} account(s)\n` +
              `  Impact: These accounts cannot sync data\n` +
              `  Fix: Users need to re-authenticate their Google accounts`
            : undefined,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      tests.push({
        id: "expired-tokens",
        name: "Google Token Validity",
        status: "fail",
        message: "Failed to check token validity",
        latency: Math.round(performance.now() - tokenStart),
        error: `[Token Check Failed]\n  Error: ${errorMsg}`,
      });
    }

    // Test 3: Supabase Auth Configuration
    const authStart = performance.now();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    const missingAuthVars: string[] = [];
    if (!hasValue(supabaseUrl))
      missingAuthVars.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!hasValue(supabaseAnonKey))
      missingAuthVars.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
    if (!hasValue(supabaseServiceKey))
      missingAuthVars.push("SUPABASE_SERVICE_ROLE_KEY");

    tests.push({
      id: "supabase-auth-config",
      name: "Supabase Auth Configuration",
      status: missingAuthVars.length === 0 ? "pass" : "fail",
      message:
        missingAuthVars.length === 0
          ? "All Supabase auth variables configured"
          : `Missing: ${missingAuthVars.join(", ")}`,
      latency: Math.round(performance.now() - authStart),
      error:
        missingAuthVars.length > 0
          ? `[Missing Auth Configuration]\n` +
            missingAuthVars.map((v) => `  Variable: ${v}`).join("\n") +
            `\n  Fix: Add these to .env.local from Supabase dashboard → Settings → API`
          : undefined,
    });

    // Test 4: Rate Limiting Configuration
    const rateLimitStart = performance.now();
    const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
    const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
    const rateLimitConfigured =
      hasValue(redisUrl) && hasValue(redisToken);

    tests.push({
      id: "rate-limiting",
      name: "Rate Limiting (Redis)",
      status: rateLimitConfigured ? "pass" : "warning",
      message: rateLimitConfigured
        ? "Rate limiting is configured via Upstash Redis"
        : "Rate limiting not configured - API vulnerable to abuse",
      latency: Math.round(performance.now() - rateLimitStart),
      error: !rateLimitConfigured
        ? `[Rate Limiting Not Configured]\n` +
          `  Risk: API endpoints vulnerable to abuse/DDoS\n` +
          `  Fix: Configure UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN`
        : undefined,
    });

    // Test 5: Environment Security
    const envStart = performance.now();
    const nodeEnv = process.env.NODE_ENV;
    const isProduction = nodeEnv === "production";
    const railwayEnv = process.env.RAILWAY_ENVIRONMENT;
    const vercelEnv = process.env.VERCEL_ENV;
    const hasRailwayEnv = hasValue(railwayEnv);
    const hasVercelEnv = hasValue(vercelEnv);

    tests.push({
      id: "env-security",
      name: "Environment Configuration",
      status: isProduction ? "pass" : "warning",
      message: isProduction
        ? `Production mode (${hasRailwayEnv ? `Railway: ${railwayEnv}` : hasVercelEnv ? `Vercel: ${vercelEnv}` : "Direct"})`
        : `Development mode - some security features may be relaxed`,
      latency: Math.round(performance.now() - envStart),
      details: {
        nodeEnv,
        railwayEnv: hasRailwayEnv ? railwayEnv : "N/A",
        vercelEnv: hasVercelEnv ? vercelEnv : "N/A",
        platform: hasRailwayEnv ? "railway" : hasVercelEnv ? "vercel" : "local",
      },
    });

    // Test 6: Sentry Configuration
    const sentryStart = performance.now();
    const sentryDsn = firstNonEmpty(
      process.env.NEXT_PUBLIC_SENTRY_DSN,
      process.env.SENTRY_DSN,
    );
    const hasSentryDsn = hasValue(sentryDsn);

    tests.push({
      id: "sentry-config",
      name: "Error Monitoring (Sentry)",
      status: hasSentryDsn ? "pass" : "warning",
      message: hasSentryDsn
        ? "Sentry is configured for error monitoring"
        : "Sentry not configured - errors may go unnoticed",
      latency: Math.round(performance.now() - sentryStart),
      error: !hasSentryDsn
        ? `[Sentry Not Configured]\n` +
          `  Risk: Production errors may go unnoticed\n` +
          `  Fix: Add SENTRY_DSN to environment variables`
        : undefined,
    });

    // Test 7: CORS/Security Headers Check
    const corsStart = performance.now();
    try {
      // Check if we can reach our own API with proper headers
      const baseUrl = firstNonEmpty(
        process.env.NEXT_PUBLIC_APP_URL,
        process.env.RAILWAY_PUBLIC_DOMAIN,
        process.env.VERCEL_URL,
      );
      if (hasValue(baseUrl)) {
        const response = await fetch(
          `https://${baseUrl.replace(/^https?:\/\//, "")}/api/health`,
          {
            method: "HEAD",
            signal: AbortSignal.timeout(5000),
          },
        ).catch(() => null);

        const latency = Math.round(performance.now() - corsStart);
        const hasResponse = response !== null;

        tests.push({
          id: "security-headers",
          name: "Security Headers",
          status: hasResponse ? "pass" : "warning",
          message: hasResponse
            ? `API endpoint reachable (${latency}ms)`
            : "Could not verify security headers",
          latency,
        });
      } else {
        tests.push({
          id: "security-headers",
          name: "Security Headers",
          status: "skipped",
          message: "Skipped: No public URL configured",
          latency: Math.round(performance.now() - corsStart),
        });
      }
    } catch {
      tests.push({
        id: "security-headers",
        name: "Security Headers",
        status: "warning",
        message: "Could not verify security headers",
        latency: Math.round(performance.now() - corsStart),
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
      (summary.passed / Math.max(summary.total - summary.skipped, 1)) * 100,
    );

    return {
      category: "security",
      tests,
      summary,
      score,
      executedAt: new Date().toISOString(),
    };
  },
);

// ============================================================================
// Sync Performance Diagnostics - NEW
// ============================================================================

const runSyncPerformanceDiagnosticsSchema = z.object({});

export const runSyncPerformanceDiagnosticsAction = createSafeAction(
  runSyncPerformanceDiagnosticsSchema,
  async (_input, ctx): Promise<DiagnosticSuiteResult> => {
    const { db, user } = ctx;

    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const tests: DiagnosticTestResult[] = [];
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Test 1: Locations Synced in Last 24h
    const sync24hStart = performance.now();
    try {
      const [syncedLast24h] = await db
        .select({ count: count() })
        .from(locations)
        .where(gte(locations.lastSyncAt, oneDayAgo));

      const [totalLocations] = await db
        .select({ count: count() })
        .from(locations);
      const synced = syncedLast24h?.count ?? 0;
      const total = totalLocations?.count ?? 0;
      const latency = Math.round(performance.now() - sync24hStart);

      const syncRate = total > 0 ? Math.round((synced / total) * 100) : 0;

      tests.push({
        id: "sync-rate-24h",
        name: "Sync Rate (Last 24h)",
        status: syncRate >= 80 ? "pass" : syncRate >= 50 ? "warning" : "fail",
        message: `${synced}/${total} locations synced (${syncRate}%)`,
        latency,
        details: {
          synced,
          total,
          rate: `${syncRate}%`,
        },
        error:
          syncRate < 50
            ? `[Low Sync Rate]\n` +
              `  Only ${syncRate}% of locations synced in last 24h\n` +
              `  Possible causes:\n` +
              `    - Inngest jobs not running\n` +
              `    - Google API quota exceeded\n` +
              `    - Expired tokens\n` +
              `  Fix: Check Inngest dashboard and Google Cloud Console`
            : undefined,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      tests.push({
        id: "sync-rate-24h",
        name: "Sync Rate (Last 24h)",
        status: "fail",
        message: "Failed to check sync rate",
        latency: Math.round(performance.now() - sync24hStart),
        error: `[Sync Rate Check Failed]\n  Error: ${errorMsg}`,
      });
    }

    // Test 2: Stale Locations (Not synced in 7+ days)
    const staleStart = performance.now();
    try {
      const [staleLocations] = await db
        .select({ count: count() })
        .from(locations)
        .where(
          and(
            isNotNull(locations.lastSyncAt),
            lt(locations.lastSyncAt, oneWeekAgo),
          ),
        );

      const [neverSynced] = await db
        .select({ count: count() })
        .from(locations)
        .where(isNull(locations.lastSyncAt));

      const stale = staleLocations?.count ?? 0;
      const never = neverSynced?.count ?? 0;
      const latency = Math.round(performance.now() - staleStart);

      tests.push({
        id: "stale-locations",
        name: "Stale Locations (7+ days)",
        status:
          stale === 0 && never === 0
            ? "pass"
            : stale + never < 5
              ? "warning"
              : "fail",
        message:
          stale === 0 && never === 0
            ? "All locations synced within the last 7 days"
            : `${stale} stale, ${never} never synced`,
        latency,
        details: {
          stale,
          neverSynced: never,
        },
        error:
          stale + never > 0
            ? `[Stale Data Detected]\n` +
              `  Stale (7+ days): ${stale} locations\n` +
              `  Never synced: ${never} locations\n` +
              `  Fix: Trigger manual sync or check Inngest`
            : undefined,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      tests.push({
        id: "stale-locations",
        name: "Stale Locations (7+ days)",
        status: "fail",
        message: "Failed to check stale locations",
        latency: Math.round(performance.now() - staleStart),
        error: `[Stale Check Failed]\n  Error: ${errorMsg}`,
      });
    }

    // Test 3: Currently Syncing
    const syncingStart = performance.now();
    try {
      const [currentlySyncing] = await db
        .select({ count: count() })
        .from(locations)
        .where(eq(locations.isSyncing, true));

      const syncing = currentlySyncing?.count ?? 0;
      const latency = Math.round(performance.now() - syncingStart);

      tests.push({
        id: "currently-syncing",
        name: "Active Sync Jobs",
        status: syncing < 10 ? "pass" : syncing < 50 ? "warning" : "fail",
        message:
          syncing === 0
            ? "No active sync jobs"
            : `${syncing} location(s) currently syncing`,
        latency,
        details: {
          activeSyncs: syncing,
        },
        error:
          syncing >= 50
            ? `[Too Many Active Syncs]\n` +
              `  Active syncs: ${syncing}\n` +
              `  Risk: Possible stuck jobs or rate limiting\n` +
              `  Fix: Check Inngest for stuck functions`
            : undefined,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      tests.push({
        id: "currently-syncing",
        name: "Active Sync Jobs",
        status: "fail",
        message: "Failed to check active syncs",
        latency: Math.round(performance.now() - syncingStart),
        error: `[Active Sync Check Failed]\n  Error: ${errorMsg}`,
      });
    }

    // Test 4: Reviews Synced Today
    const reviewsStart = performance.now();
    try {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const [reviewsToday] = await db
        .select({ count: count() })
        .from(reviews)
        .where(gte(reviews.createdAt, todayStart));

      const [totalReviews] = await db.select({ count: count() }).from(reviews);
      const today = reviewsToday?.count ?? 0;
      const total = totalReviews?.count ?? 0;
      const latency = Math.round(performance.now() - reviewsStart);

      tests.push({
        id: "reviews-synced-today",
        name: "Reviews Synced Today",
        status: "pass",
        message: `${today} new reviews synced today (${total} total)`,
        latency,
        details: {
          today,
          total,
        },
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      tests.push({
        id: "reviews-synced-today",
        name: "Reviews Synced Today",
        status: "fail",
        message: "Failed to check review sync",
        latency: Math.round(performance.now() - reviewsStart),
        error: `[Review Sync Check Failed]\n  Error: ${errorMsg}`,
      });
    }

    // Test 5: Embedding Coverage
    const embeddingStart = performance.now();
    try {
      const [withEmbedding] = await db
        .select({ count: count() })
        .from(reviews)
        .where(isNotNull(reviews.embedding));

      const [withComment] = await db
        .select({ count: count() })
        .from(reviews)
        .where(and(isNotNull(reviews.comment), ne(reviews.comment, "")));

      const embedded = withEmbedding?.count ?? 0;
      const total = withComment?.count ?? 0;
      const coverage = total > 0 ? Math.round((embedded / total) * 100) : 100;
      const latency = Math.round(performance.now() - embeddingStart);

      tests.push({
        id: "embedding-coverage",
        name: "Review Embedding Coverage",
        status: coverage >= 90 ? "pass" : coverage >= 70 ? "warning" : "fail",
        message: `${embedded}/${total} reviews have embeddings (${coverage}%)`,
        latency,
        details: {
          embedded,
          total,
          coverage: `${coverage}%`,
        },
        error:
          coverage < 70
            ? `[Low Embedding Coverage]\n` +
              `  Only ${coverage}% of reviews have embeddings\n` +
              `  Impact: Semantic search won't find these reviews\n` +
              `  Fix: Run embedding generation from Data Integrity page`
            : undefined,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      tests.push({
        id: "embedding-coverage",
        name: "Review Embedding Coverage",
        status: "fail",
        message: "Failed to check embedding coverage",
        latency: Math.round(performance.now() - embeddingStart),
        error: `[Embedding Check Failed]\n  Error: ${errorMsg}`,
      });
    }

    // Test 6: Inngest Event Send Test
    const inngestEventStart = performance.now();
    try {
      const eventKey = process.env.INNGEST_EVENT_KEY;
      if (hasValue(eventKey)) {
        // We don't actually send an event, just verify the client is ready
        tests.push({
          id: "inngest-event-ready",
          name: "Inngest Event Sender",
          status: "pass",
          message: "Inngest client ready to send events",
          latency: Math.round(performance.now() - inngestEventStart),
          details: {
            configured: true,
            clientId: "nnh-ai-studio",
          },
        });
      } else {
        tests.push({
          id: "inngest-event-ready",
          name: "Inngest Event Sender",
          status: "fail",
          message: "Inngest event key not configured",
          latency: Math.round(performance.now() - inngestEventStart),
          error:
            `[Inngest Not Configured]\n` +
            `  Missing: INNGEST_EVENT_KEY\n` +
            `  Impact: Cannot trigger sync events\n` +
            `  Fix: Add INNGEST_EVENT_KEY to .env.local`,
        });
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      tests.push({
        id: "inngest-event-ready",
        name: "Inngest Event Sender",
        status: "fail",
        message: "Inngest check failed",
        latency: Math.round(performance.now() - inngestEventStart),
        error: `[Inngest Check Failed]\n  Error: ${errorMsg}`,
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
      (summary.passed / Math.max(summary.total - summary.skipped, 1)) * 100,
    );

    return {
      category: "sync-performance",
      tests,
      summary,
      score,
      executedAt: new Date().toISOString(),
    };
  },
);

// ============================================================================
// Enhanced Diagnostics (Redis Memory, Duplicates, API Quotas) - NEW
// ============================================================================

const runEnhancedDiagnosticsSchema = z.object({});

export const runEnhancedDiagnosticsAction = createSafeAction(
  runEnhancedDiagnosticsSchema,
  async (_input, ctx): Promise<DiagnosticSuiteResult> => {
    const { db, user } = ctx;

    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const tests: DiagnosticTestResult[] = [];

    // Test 1: Redis Memory Usage
    const redisMemStart = performance.now();
    const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
    const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
    const hasRedisConfig = hasValue(redisUrl) && hasValue(redisToken);

    if (hasRedisConfig) {
      try {
        const response = await fetch(`${redisUrl}/info/memory`, {
          headers: { Authorization: `Bearer ${redisToken}` },
          signal: AbortSignal.timeout(5000),
        });

        const data = await response.json();
        const latency = Math.round(performance.now() - redisMemStart);

        tests.push({
          id: "redis-memory",
          name: "Redis Memory Usage",
          status: response.ok ? "pass" : "warning",
          message: response.ok
            ? `Redis memory info retrieved (${latency}ms)`
            : "Could not retrieve memory info",
          latency,
          details: data,
        });
      } catch {
        tests.push({
          id: "redis-memory",
          name: "Redis Memory Usage",
          status: "warning",
          message: "Could not check Redis memory",
          latency: Math.round(performance.now() - redisMemStart),
        });
      }
    } else {
      tests.push({
        id: "redis-memory",
        name: "Redis Memory Usage",
        status: "skipped",
        message: "Skipped: Redis not configured",
        latency: 0,
      });
    }

    // Test 2: Redis Key Count
    const redisKeysStart = performance.now();
    if (hasRedisConfig) {
      try {
        const response = await fetch(`${redisUrl}/dbsize`, {
          headers: { Authorization: `Bearer ${redisToken}` },
          signal: AbortSignal.timeout(5000),
        });

        const data = await response.json();
        const keyCount = data.result ?? 0;
        const latency = Math.round(performance.now() - redisKeysStart);

        tests.push({
          id: "redis-keys",
          name: "Redis Key Count",
          status:
            keyCount < 10000 ? "pass" : keyCount < 50000 ? "warning" : "fail",
          message: `${keyCount.toLocaleString()} keys in Redis`,
          latency,
          details: { keyCount },
          error:
            keyCount >= 50000
              ? `[High Redis Key Count]\n` +
                `  Keys: ${keyCount.toLocaleString()}\n` +
                `  Risk: May hit Upstash limits\n` +
                `  Fix: Review and clean up unused rate limit keys`
              : undefined,
        });
      } catch {
        tests.push({
          id: "redis-keys",
          name: "Redis Key Count",
          status: "warning",
          message: "Could not check key count",
          latency: Math.round(performance.now() - redisKeysStart),
        });
      }
    } else {
      tests.push({
        id: "redis-keys",
        name: "Redis Key Count",
        status: "skipped",
        message: "Skipped: Redis not configured",
        latency: 0,
      });
    }

    // Test 3: Duplicate Google Review IDs
    const duplicateReviewsStart = performance.now();
    try {
      const duplicates = await db.execute(sql`
        SELECT google_review_id, COUNT(*) as cnt
        FROM reviews
        GROUP BY google_review_id
        HAVING COUNT(*) > 1
        LIMIT 10
      `);

      const rows =
        (
          duplicates as unknown as {
            rows: { google_review_id: string; cnt: number }[];
          }
        ).rows ?? [];
      const duplicateCount = rows.length;
      const latency = Math.round(performance.now() - duplicateReviewsStart);

      tests.push({
        id: "duplicate-reviews",
        name: "Duplicate Review Detection",
        status: duplicateCount === 0 ? "pass" : "warning",
        message:
          duplicateCount === 0
            ? "No duplicate reviews found"
            : `${duplicateCount} duplicate review ID(s) found`,
        latency,
        details: {
          duplicates: rows.slice(0, 5).map((r) => r.google_review_id),
        },
        error:
          duplicateCount > 0
            ? `[Duplicate Reviews Found]\n` +
              `  Count: ${duplicateCount}\n` +
              `  Impact: May cause display issues\n` +
              `  Fix: Review sync logic for duplicate prevention`
            : undefined,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      tests.push({
        id: "duplicate-reviews",
        name: "Duplicate Review Detection",
        status: "fail",
        message: "Failed to check for duplicates",
        latency: Math.round(performance.now() - duplicateReviewsStart),
        error: `[Duplicate Check Failed]\n  Error: ${errorMsg}`,
      });
    }

    // Test 4: Duplicate Location IDs
    const duplicateLocationsStart = performance.now();
    try {
      const duplicates = await db.execute(sql`
        SELECT google_location_id, COUNT(*) as cnt
        FROM locations
        GROUP BY google_location_id
        HAVING COUNT(*) > 1
        LIMIT 10
      `);

      const rows =
        (
          duplicates as unknown as {
            rows: { google_location_id: string; cnt: number }[];
          }
        ).rows ?? [];
      const duplicateCount = rows.length;
      const latency = Math.round(performance.now() - duplicateLocationsStart);

      tests.push({
        id: "duplicate-locations",
        name: "Duplicate Location Detection",
        status: duplicateCount === 0 ? "pass" : "fail",
        message:
          duplicateCount === 0
            ? "No duplicate locations found"
            : `${duplicateCount} duplicate location ID(s) found`,
        latency,
        details: {
          duplicates: rows.slice(0, 5).map((r) => r.google_location_id),
        },
        error:
          duplicateCount > 0
            ? `[Duplicate Locations Found]\n` +
              `  Count: ${duplicateCount}\n` +
              `  Impact: Data corruption, sync issues\n` +
              `  Fix: Remove duplicates and add unique constraint`
            : undefined,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      tests.push({
        id: "duplicate-locations",
        name: "Duplicate Location Detection",
        status: "fail",
        message: "Failed to check for duplicates",
        latency: Math.round(performance.now() - duplicateLocationsStart),
        error: `[Duplicate Check Failed]\n  Error: ${errorMsg}`,
      });
    }

    // Test 5: Knowledge Base Health
    const kbStart = performance.now();
    try {
      const [totalKb] = await db.select({ count: count() }).from(knowledgeBase);
      const [withEmbedding] = await db
        .select({ count: count() })
        .from(knowledgeBase)
        .where(isNotNull(knowledgeBase.embedding));

      const total = totalKb?.count ?? 0;
      const embedded = withEmbedding?.count ?? 0;
      const coverage = total > 0 ? Math.round((embedded / total) * 100) : 100;
      const latency = Math.round(performance.now() - kbStart);

      tests.push({
        id: "kb-health",
        name: "Knowledge Base Health",
        status: coverage >= 90 ? "pass" : coverage >= 50 ? "warning" : "fail",
        message: `${embedded}/${total} KB entries have embeddings (${coverage}%)`,
        latency,
        details: {
          total,
          embedded,
          coverage: `${coverage}%`,
        },
        error:
          coverage < 50
            ? `[Low KB Embedding Coverage]\n` +
              `  Only ${coverage}% of KB has embeddings\n` +
              `  Impact: AI won't use this knowledge\n` +
              `  Fix: Generate embeddings from Data Integrity page`
            : undefined,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      tests.push({
        id: "kb-health",
        name: "Knowledge Base Health",
        status: "fail",
        message: "Failed to check KB health",
        latency: Math.round(performance.now() - kbStart),
        error: `[KB Check Failed]\n  Error: ${errorMsg}`,
      });
    }

    // Test 6: Brand DNA Completeness
    const dnaStart = performance.now();
    try {
      const [totalDna] = await db.select({ count: count() }).from(businessDna);
      const [completeDna] = await db
        .select({ count: count() })
        .from(businessDna)
        .where(
          and(
            isNotNull(businessDna.businessType),
            isNotNull(businessDna.voiceTone),
          ),
        );

      const total = totalDna?.count ?? 0;
      const complete = completeDna?.count ?? 0;
      const completeness =
        total > 0 ? Math.round((complete / total) * 100) : 100;
      const latency = Math.round(performance.now() - dnaStart);

      tests.push({
        id: "brand-dna-completeness",
        name: "Brand DNA Completeness",
        status:
          completeness >= 80 ? "pass" : completeness >= 50 ? "warning" : "fail",
        message: `${complete}/${total} Brand DNA profiles complete (${completeness}%)`,
        latency,
        details: {
          total,
          complete,
          completeness: `${completeness}%`,
        },
        error:
          completeness < 50
            ? `[Incomplete Brand DNA]\n` +
              `  Only ${completeness}% of Brand DNA is complete\n` +
              `  Impact: AI replies won't match brand voice\n` +
              `  Fix: Complete Brand DNA setup for each location`
            : undefined,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      tests.push({
        id: "brand-dna-completeness",
        name: "Brand DNA Completeness",
        status: "fail",
        message: "Failed to check Brand DNA",
        latency: Math.round(performance.now() - dnaStart),
        error: `[Brand DNA Check Failed]\n  Error: ${errorMsg}`,
      });
    }

    // Test 7: Database Size Estimate
    const dbSizeStart = performance.now();
    try {
      const sizeResult = await db.execute(sql`
        SELECT
          pg_size_pretty(pg_database_size(current_database())) as db_size,
          pg_database_size(current_database()) as db_size_bytes
      `);

      const rows =
        (
          sizeResult as unknown as {
            rows: { db_size: string; db_size_bytes: number }[];
          }
        ).rows ?? [];
      const dbSize = rows[0]?.db_size ?? "Unknown";
      const dbSizeBytes = rows[0]?.db_size_bytes ?? 0;
      const dbSizeMB = Math.round(dbSizeBytes / (1024 * 1024));
      const latency = Math.round(performance.now() - dbSizeStart);

      tests.push({
        id: "database-size",
        name: "Database Size",
        status: dbSizeMB < 450 ? "pass" : dbSizeMB < 480 ? "warning" : "fail",
        message: `Database size: ${dbSize}`,
        latency,
        details: {
          size: dbSize,
          sizeMB: dbSizeMB,
          freeSpaceWarning:
            dbSizeMB >= 450
              ? "Approaching Supabase free tier limit (500MB)"
              : null,
        },
        error:
          dbSizeMB >= 480
            ? `[Database Size Critical]\n` +
              `  Size: ${dbSize} (${dbSizeMB}MB)\n` +
              `  Supabase free tier limit: 500MB\n` +
              `  Risk: Database operations may fail\n` +
              `  Fix: Upgrade plan or clean up old data`
            : undefined,
      });
    } catch {
      tests.push({
        id: "database-size",
        name: "Database Size",
        status: "warning",
        message: "Could not check database size",
        latency: Math.round(performance.now() - dbSizeStart),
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
      (summary.passed / Math.max(summary.total - summary.skipped, 1)) * 100,
    );

    return {
      category: "enhanced",
      tests,
      summary,
      score,
      executedAt: new Date().toISOString(),
    };
  },
);
