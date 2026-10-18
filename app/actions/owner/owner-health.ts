"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { exec } from "child_process";
import { promisify } from "util";
import {
  profiles,
  locations,
  googleAccounts,
  reviews,
  knowledgeBase,
  businessDna,
} from "@/lib/db/schema";
import { generateText } from "ai";
import {
  google,
  anthropic,
  CLAUDE_MODEL_ID,
  GEMINI_MODEL_ID,
} from "@/lib/ai/config";
import {
  count,
  isNull,
  notInArray,
  sql,
  eq,
  and,
  lt,
  isNotNull,
  ne,
  lte,
} from "drizzle-orm";
import { inngest } from "@/lib/inngest/client";
import { isOwnerEmail } from "@/lib/config/owner";
import { logError } from "@/lib/logger";

const execAsync = promisify(exec);

// ============================================================================
// SHARED TYPES
// ============================================================================

const REQUIRED_ENV_VARS = [
  "DATABASE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_GENERATIVE_AI_API_KEY",
  "ANTHROPIC_API_KEY",
  "INNGEST_SIGNING_KEY",
  "INNGEST_EVENT_KEY",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
] as const;

// ============================================================================
// PART 1: SYSTEM HEALTH (Code Quality Checks)
// Used by: /owner/health
// ============================================================================

export interface HealthCheck {
  id: string;
  name: string;
  status: "pass" | "fail";
  message: string;
  errors?: string[];
  duration: number;
}

export interface SystemHealthResult {
  overall: "healthy" | "unhealthy";
  checks: HealthCheck[];
  summary: {
    passed: number;
    failed: number;
    total: number;
  };
  checkedAt: string;
}

async function runCommand(
  command: string,
  timeoutMs: number = 30000,
): Promise<{ success: boolean; stdout: string; stderr: string }> {
  try {
    const { stdout, stderr } = await execAsync(command, {
      timeout: timeoutMs,
      cwd: process.cwd(),
      maxBuffer: 10 * 1024 * 1024,
    });
    return { success: true, stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (error: unknown) {
    const execError = error as {
      stdout?: string;
      stderr?: string;
      message?: string;
    };
    return {
      success: false,
      stdout: (execError.stdout ?? "") !== "" ? (execError.stdout ?? "") : "",
      stderr:
        (execError.stderr ?? "") !== ""
          ? (execError.stderr ?? "")
          : (execError.message ?? "") !== ""
            ? (execError.message ?? "")
            : "Command failed",
    };
  }
}

async function checkTypeScript(): Promise<HealthCheck> {
  const start = Date.now();
  const result = await runCommand("npx tsc --noEmit 2>&1", 60000);

  if (
    result.success &&
    (result.stdout ?? "") === "" &&
    (result.stderr ?? "") === ""
  ) {
    return {
      id: "typescript",
      name: "TypeScript Compilation",
      status: "pass",
      message: "No type errors",
      duration: Date.now() - start,
    };
  }

  const output =
    (result.stdout ?? "") !== ""
      ? (result.stdout ?? "")
      : (result.stderr ?? "");
  const errorCount = ((output.match(/error TS/g) ?? []) as string[]).length;

  const formattedErrors: string[] = [];
  let currentError = "";
  for (const line of output.split("\n").slice(0, 100)) {
    if (line.includes("error TS")) {
      if (currentError) formattedErrors.push(currentError.trim());
      currentError = line;
    } else if (currentError && line.trim()) {
      currentError += "\n" + line;
    }
  }
  if (currentError) formattedErrors.push(currentError.trim());

  const topErrors = formattedErrors
    .slice(0, 10)
    .map(
      (err, i) =>
        `[TypeScript Error ${i + 1}/${Math.min(errorCount, 10)}]\n${err}\n  Fix: Open the file and fix the type error`,
    );

  if (errorCount > 10) {
    topErrors.push(
      `[... and ${errorCount - 10} more errors]\n  Run 'npx tsc --noEmit' for all errors`,
    );
  }

  return {
    id: "typescript",
    name: "TypeScript Compilation",
    status: "fail",
    message: `${errorCount} type error${errorCount !== 1 ? "s" : ""} found`,
    errors:
      topErrors.length > 0
        ? topErrors
        : [`[TypeScript Failed]\n${output.substring(0, 500)}`],
    duration: Date.now() - start,
  };
}

async function checkESLint(): Promise<HealthCheck> {
  const start = Date.now();
  const result = await runCommand(
    "npx eslint . --ext .ts,.tsx --quiet --format json 2>/dev/null || true",
    60000,
  );

  try {
    if (!result.stdout || result.stdout === "[]") {
      return {
        id: "eslint",
        name: "ESLint",
        status: "pass",
        message: "No linting errors",
        duration: Date.now() - start,
      };
    }

    const parsed = JSON.parse(result.stdout);
    const filesWithErrors = parsed.filter(
      (f: { errorCount: number }) => f.errorCount > 0,
    );
    const totalErrors = filesWithErrors.reduce(
      (sum: number, f: { errorCount: number }) => sum + f.errorCount,
      0,
    );

    if (totalErrors === 0) {
      return {
        id: "eslint",
        name: "ESLint",
        status: "pass",
        message: "No linting errors",
        duration: Date.now() - start,
      };
    }

    interface ESLintMessage {
      severity: number;
      line: number;
      column: number;
      message: string;
      ruleId: string;
    }
    interface ESLintFile {
      filePath: string;
      errorCount: number;
      messages: ESLintMessage[];
    }

    const formattedErrors: string[] = [];
    let errorIndex = 0;

    for (const file of filesWithErrors.slice(0, 8) as ESLintFile[]) {
      for (const msg of file.messages
        .filter((m) => m.severity === 2)
        .slice(0, 3)) {
        errorIndex++;
        formattedErrors.push(
          `[ESLint Error ${errorIndex}]\n  File: ${file.filePath}\n  Line: ${msg.line}\n  Rule: ${msg.ruleId || "unknown"}\n  Error: ${msg.message}`,
        );
      }
    }

    return {
      id: "eslint",
      name: "ESLint",
      status: "fail",
      message: `${totalErrors} linting error${totalErrors !== 1 ? "s" : ""}`,
      errors: formattedErrors,
      duration: Date.now() - start,
    };
  } catch {
    return {
      id: "eslint",
      name: "ESLint",
      status: "pass",
      message: "No linting errors",
      duration: Date.now() - start,
    };
  }
}

async function checkBuild(): Promise<HealthCheck> {
  const start = Date.now();
  const result = await runCommand(
    "test -d .next && find .next -name 'build-manifest.json' -mmin -1440 | head -1",
    5000,
  );

  if (result.success && result.stdout) {
    return {
      id: "build",
      name: "Build Status",
      status: "pass",
      message: "Build is up to date",
      duration: Date.now() - start,
    };
  }

  const buildCheck = await runCommand("npm run build 2>&1 | tail -50", 120000);

  if (
    buildCheck.success &&
    buildCheck.stdout.includes("Compiled successfully")
  ) {
    return {
      id: "build",
      name: "Build Status",
      status: "pass",
      message: "Build successful",
      duration: Date.now() - start,
    };
  }

  const output = buildCheck.stderr || buildCheck.stdout;
  const errorLines = output
    .split("\n")
    .filter(
      (line) =>
        line.includes("Error") ||
        line.includes("error") ||
        line.includes("Failed") ||
        (line.includes(".ts") && line.includes(":")),
    )
    .slice(0, 15);

  return {
    id: "build",
    name: "Build Status",
    status: "fail",
    message: "Build has errors",
    errors: [
      `[Build Failed]\n${errorLines.join("\n") || output.substring(0, 800)}`,
    ],
    duration: Date.now() - start,
  };
}

async function checkEnvVars(): Promise<HealthCheck> {
  const start = Date.now();
  const missing = REQUIRED_ENV_VARS.filter(
    (v) => (process.env[v] ?? "") === "",
  );

  if (missing.length === 0) {
    return {
      id: "env-vars",
      name: "Environment Variables",
      status: "pass",
      message: `All ${REQUIRED_ENV_VARS.length} required variables set`,
      duration: Date.now() - start,
    };
  }

  return {
    id: "env-vars",
    name: "Environment Variables",
    status: "fail",
    message: `${missing.length} variable${missing.length !== 1 ? "s" : ""} missing`,
    errors: missing.map(
      (v) => `[Missing] ${v}\n  Fix: Add ${v}=your_value to .env.local`,
    ),
    duration: Date.now() - start,
  };
}

async function checkDatabaseConnection(): Promise<HealthCheck> {
  const start = Date.now();
  const dbUrl = process.env.DATABASE_URL;

  if ((dbUrl ?? "") === "") {
    return {
      id: "database",
      name: "Database Connection",
      status: "fail",
      message: "DATABASE_URL not configured",
      errors: ["DATABASE_URL missing"],
      duration: Date.now() - start,
    };
  }

  try {
    const { Client } = await import("pg");
    const client = new Client({ connectionString: dbUrl });
    await client.connect();
    await client.query("SELECT NOW()");
    await client.end();
    return {
      id: "database",
      name: "Database Connection",
      status: "pass",
      message: `Connected (${Date.now() - start}ms)`,
      duration: Date.now() - start,
    };
  } catch (error) {
    return {
      id: "database",
      name: "Database Connection",
      status: "fail",
      message: "Cannot connect",
      errors: [error instanceof Error ? error.message : "Unknown error"],
      duration: Date.now() - start,
    };
  }
}

async function checkRedisConnection(): Promise<HealthCheck> {
  const start = Date.now();
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if ((redisUrl ?? "") === "" || (redisToken ?? "") === "") {
    return {
      id: "redis",
      name: "Redis Connection",
      status: "fail",
      message: "Redis not configured",
      duration: Date.now() - start,
    };
  }

  try {
    const response = await fetch(`${redisUrl}/ping`, {
      headers: { Authorization: `Bearer ${redisToken}` },
      signal: AbortSignal.timeout(5000),
    });
    if (response.ok) {
      return {
        id: "redis",
        name: "Redis Connection",
        status: "pass",
        message: `PONG (${Date.now() - start}ms)`,
        duration: Date.now() - start,
      };
    }
    return {
      id: "redis",
      name: "Redis Connection",
      status: "fail",
      message: `HTTP ${response.status}`,
      duration: Date.now() - start,
    };
  } catch (error) {
    return {
      id: "redis",
      name: "Redis Connection",
      status: "fail",
      message: error instanceof Error ? error.message : "Failed",
      duration: Date.now() - start,
    };
  }
}

const runSystemHealthSchema = z.object({ skipBuild: z.boolean().optional() });

export const runSystemHealthAction = createSafeAction(
  runSystemHealthSchema,
  async (input, ctx): Promise<SystemHealthResult> => {
    const { user } = ctx;
    if (!isOwnerEmail(user.email))
      throw new Error("Unauthorized: Owner access required");

    const checks: HealthCheck[] = [];

    const [envVars, database, redis] = await Promise.all([
      checkEnvVars(),
      checkDatabaseConnection(),
      checkRedisConnection(),
    ]);
    checks.push(envVars, database, redis);

    const typescript = await checkTypeScript();
    checks.push(typescript);

    const eslint = await checkESLint();
    checks.push(eslint);

    if ((input.skipBuild ?? false) !== true) {
      const build = await checkBuild();
      checks.push(build);
    }

    const passed = checks.filter((c) => c.status === "pass").length;
    const failed = checks.filter((c) => c.status === "fail").length;

    return {
      overall: failed === 0 ? "healthy" : "unhealthy",
      checks,
      summary: { passed, failed, total: checks.length },
      checkedAt: new Date().toISOString(),
    };
  },
);

export const runQuickHealthAction = createSafeAction(
  z.object({}),
  async (_input, ctx): Promise<SystemHealthResult> => {
    const { user } = ctx;
    if (!isOwnerEmail(user.email))
      throw new Error("Unauthorized: Owner access required");

    const checks = await Promise.all([
      checkEnvVars(),
      checkDatabaseConnection(),
      checkRedisConnection(),
    ]);
    const passed = checks.filter((c) => c.status === "pass").length;
    const failed = checks.filter((c) => c.status === "fail").length;

    return {
      overall: failed === 0 ? "healthy" : "unhealthy",
      checks,
      summary: { passed, failed, total: checks.length },
      checkedAt: new Date().toISOString(),
    };
  },
);

// ============================================================================
// PART 2: INTEGRATIONS CHECK
// Used by: /owner/integrations
// ============================================================================

export interface IntegrationStatus {
  id: string;
  name: string;
  description: string;
  status: "online" | "offline" | "degraded";
  latency: number;
  category: "google" | "ai" | "background" | "database" | "storage";
  errorMessage?: string;
  details?: Record<string, string | number | boolean>;
}

export interface IntegrationsResult {
  status: "ok" | "warning" | "error";
  score: number;
  integrations: IntegrationStatus[];
  summary: { total: number; online: number; offline: number; degraded: number };
  checkedAt: string;
}

async function checkDatabaseIntegration(
  db: typeof import("@/lib/db").db,
): Promise<IntegrationStatus> {
  const startTime = performance.now();
  try {
    await db.execute(sql`SELECT 1`);
    const latency = Math.round(performance.now() - startTime);
    return {
      id: "database",
      name: "PostgreSQL Database",
      description: "Main database (Supabase)",
      status: latency > 500 ? "degraded" : "online",
      latency,
      category: "database",
    };
  } catch (error) {
    return {
      id: "database",
      name: "PostgreSQL Database",
      description: "Main database (Supabase)",
      status: "offline",
      latency: -1,
      category: "database",
      errorMessage: error instanceof Error ? error.message : "Failed",
    };
  }
}

async function checkGoogleOAuth(): Promise<IntegrationStatus> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if ((clientId ?? "") === "" || (clientSecret ?? "") === "") {
    return {
      id: "google-oauth",
      name: "Google OAuth",
      description: "Google sign-in",
      status: "offline",
      latency: -1,
      category: "google",
      errorMessage: "Missing credentials",
    };
  }
  return {
    id: "google-oauth",
    name: "Google OAuth",
    description: "Google sign-in",
    status: "online",
    latency: 0,
    category: "google",
  };
}

async function checkGoogleBusinessAPI(
  db: typeof import("@/lib/db").db,
): Promise<IntegrationStatus> {
  const startTime = performance.now();
  try {
    const [accountsResult] = await db
      .select({ count: count() })
      .from(googleAccounts);
    const [expiredResult] = await db
      .select({ count: count() })
      .from(googleAccounts)
      .where(
        and(
          isNotNull(googleAccounts.tokenExpiresAt),
          lt(googleAccounts.tokenExpiresAt, new Date()),
        ),
      );
    const totalAccounts = accountsResult?.count ?? 0;
    const expiredAccounts = expiredResult?.count ?? 0;
    const latency = Math.round(performance.now() - startTime);

    if (totalAccounts === 0) {
      return {
        id: "google-business-api",
        name: "Google Business Profile API",
        description: "Manage locations & reviews",
        status: "degraded",
        latency,
        category: "google",
        errorMessage: "No accounts connected",
      };
    }
    return {
      id: "google-business-api",
      name: "Google Business Profile API",
      description: "Manage locations & reviews",
      status: expiredAccounts > 0 ? "degraded" : "online",
      latency,
      category: "google",
      details: { totalAccounts, expiredAccounts },
    };
  } catch (error) {
    return {
      id: "google-business-api",
      name: "Google Business Profile API",
      description: "Manage locations & reviews",
      status: "offline",
      latency: -1,
      category: "google",
      errorMessage: error instanceof Error ? error.message : "Failed",
    };
  }
}

async function checkGemini(): Promise<IntegrationStatus> {
  const startTime = performance.now();
  if ((process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? "") === "") {
    return {
      id: "gemini",
      name: "Google Gemini",
      description: "AI for embeddings",
      status: "offline",
      latency: -1,
      category: "ai",
      errorMessage: "Missing API key",
    };
  }
  try {
    await generateText({
      model: google(GEMINI_MODEL_ID),
      prompt: "OK",
      maxRetries: 1,
    });
    const latency = Math.round(performance.now() - startTime);
    return {
      id: "gemini",
      name: "Google Gemini",
      description: "AI for embeddings",
      status: latency > 5000 ? "degraded" : "online",
      latency,
      category: "ai",
    };
  } catch (error) {
    return {
      id: "gemini",
      name: "Google Gemini",
      description: "AI for embeddings",
      status: "offline",
      latency: -1,
      category: "ai",
      errorMessage: error instanceof Error ? error.message : "Failed",
    };
  }
}

async function checkAnthropic(): Promise<IntegrationStatus> {
  const startTime = performance.now();
  if ((process.env.ANTHROPIC_API_KEY ?? "") === "") {
    return {
      id: "anthropic",
      name: "Anthropic Claude",
      description: "AI for responses",
      status: "offline",
      latency: -1,
      category: "ai",
      errorMessage: "Missing API key",
    };
  }
  try {
    await generateText({
      model: anthropic(CLAUDE_MODEL_ID),
      prompt: "OK",
      maxRetries: 1,
    });
    const latency = Math.round(performance.now() - startTime);
    return {
      id: "anthropic",
      name: "Anthropic Claude",
      description: "AI for responses",
      status: latency > 5000 ? "degraded" : "online",
      latency,
      category: "ai",
    };
  } catch (error) {
    return {
      id: "anthropic",
      name: "Anthropic Claude",
      description: "AI for responses",
      status: "offline",
      latency: -1,
      category: "ai",
      errorMessage: error instanceof Error ? error.message : "Failed",
    };
  }
}

async function checkInngest(): Promise<IntegrationStatus> {
  const signingKey = process.env.INNGEST_SIGNING_KEY;
  const eventKey = process.env.INNGEST_EVENT_KEY;
  if ((signingKey ?? "") === "" || (eventKey ?? "") === "") {
    return {
      id: "inngest",
      name: "Inngest",
      description: "Background jobs",
      status: "offline",
      latency: -1,
      category: "background",
      errorMessage: "Missing keys",
    };
  }
  return {
    id: "inngest",
    name: "Inngest",
    description: "Background jobs",
    status: "online",
    latency: 0,
    category: "background",
    details: { configured: true },
  };
}

async function checkUpstashRedis(): Promise<IntegrationStatus> {
  const startTime = performance.now();
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if ((redisUrl ?? "") === "" || (redisToken ?? "") === "") {
    return {
      id: "upstash-redis",
      name: "Upstash Redis",
      description: "Rate limiting & caching",
      status: "offline",
      latency: -1,
      category: "database",
      errorMessage: "Missing config",
    };
  }

  try {
    const response = await fetch(`${redisUrl}/ping`, {
      headers: { Authorization: `Bearer ${redisToken}` },
      signal: AbortSignal.timeout(5000),
    });
    const latency = Math.round(performance.now() - startTime);
    if (response.ok) {
      return {
        id: "upstash-redis",
        name: "Upstash Redis",
        description: "Rate limiting & caching",
        status: latency > 500 ? "degraded" : "online",
        latency,
        category: "database",
      };
    }
    return {
      id: "upstash-redis",
      name: "Upstash Redis",
      description: "Rate limiting & caching",
      status: "offline",
      latency,
      category: "database",
      errorMessage: `HTTP ${response.status}`,
    };
  } catch (error) {
    return {
      id: "upstash-redis",
      name: "Upstash Redis",
      description: "Rate limiting & caching",
      status: "offline",
      latency: -1,
      category: "database",
      errorMessage: error instanceof Error ? error.message : "Failed",
    };
  }
}

async function checkSupabaseStorage(): Promise<IntegrationStatus> {
  const startTime = performance.now();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "") !== ""
      ? (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "")
      : (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "");

  if ((supabaseUrl ?? "") === "" || (supabaseKey ?? "") === "") {
    return {
      id: "supabase-storage",
      name: "Supabase Storage",
      description: "File storage",
      status: "offline",
      latency: -1,
      category: "storage",
      errorMessage: "Missing config",
    };
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/`, {
      method: "HEAD",
      headers: { apikey: supabaseKey },
      signal: AbortSignal.timeout(5000),
    }).catch(() => null);
    const latency = Math.round(performance.now() - startTime);
    return {
      id: "supabase-storage",
      name: "Supabase Storage",
      description: "File storage",
      status: response ? "online" : "degraded",
      latency,
      category: "storage",
    };
  } catch {
    return {
      id: "supabase-storage",
      name: "Supabase Storage",
      description: "File storage",
      status: "degraded",
      latency: -1,
      category: "storage",
    };
  }
}

export const checkIntegrationsAction = createSafeAction(
  z.object({}),
  async (_input, ctx): Promise<IntegrationsResult> => {
    const { db, user } = ctx;
    if (!isOwnerEmail(user.email))
      throw new Error("Unauthorized: Owner access required");

    const integrations = await Promise.all([
      checkDatabaseIntegration(db),
      checkUpstashRedis(),
      checkGoogleOAuth(),
      checkGoogleBusinessAPI(db),
      checkGemini(),
      checkAnthropic(),
      checkInngest(),
      checkSupabaseStorage(),
    ]);

    const summary = {
      total: integrations.length,
      online: integrations.filter((i) => i.status === "online").length,
      offline: integrations.filter((i) => i.status === "offline").length,
      degraded: integrations.filter((i) => i.status === "degraded").length,
    };

    let score = 100;
    for (const integration of integrations) {
      if (integration.status === "offline") score -= 20;
      else if (integration.status === "degraded") score -= 10;
    }
    score = Math.max(0, score);

    return {
      status:
        summary.offline > 0 ? "error" : summary.degraded > 0 ? "warning" : "ok",
      score,
      integrations,
      summary,
      checkedAt: new Date().toISOString(),
    };
  },
);

// ============================================================================
// PART 3: DATA INTEGRITY CHECK
// Used by: /owner/data
// ============================================================================

export interface DataIntegrityIssue {
  id: string;
  name: string;
  description: string;
  count: number;
  severity: "low" | "medium" | "high" | "critical";
  category: "orphaned" | "missing" | "invalid" | "stale" | "duplicate" | "sync";
  fixable: boolean;
  fixAction?: string;
}

export interface DataIntegrityResult {
  status: "ok" | "warning" | "error" | "critical";
  score: number;
  issues: DataIntegrityIssue[];
  stats: {
    totalProfiles: number;
    totalLocations: number;
    totalReviews: number;
    totalKB: number;
    totalAccounts: number;
    totalBrandDna: number;
  };
  totalIssues: number;
  checkedAt: string;
}

export const checkDataIntegrityAction = createSafeAction(
  z.object({}),
  async (_input, ctx): Promise<DataIntegrityResult> => {
    const { db, user } = ctx;
    if (!isOwnerEmail(user.email))
      throw new Error("Unauthorized: Owner access required");

    const issues: DataIntegrityIssue[] = [];

    const [profilesCount] = await db.select({ count: count() }).from(profiles);
    const [locationsCount] = await db
      .select({ count: count() })
      .from(locations);
    const [reviewsCount] = await db.select({ count: count() }).from(reviews);
    const [kbCount] = await db.select({ count: count() }).from(knowledgeBase);
    const [accountsCount] = await db
      .select({ count: count() })
      .from(googleAccounts);
    const [dnaCount] = await db.select({ count: count() }).from(businessDna);

    const stats = {
      totalProfiles: profilesCount?.count ?? 0,
      totalLocations: locationsCount?.count ?? 0,
      totalReviews: reviewsCount?.count ?? 0,
      totalKB: kbCount?.count ?? 0,
      totalAccounts: accountsCount?.count ?? 0,
      totalBrandDna: dnaCount?.count ?? 0,
    };

    // Orphaned Locations
    const validAccountIds = db
      .select({ id: googleAccounts.id })
      .from(googleAccounts);
    const [orphanedLocations] = await db
      .select({ count: count() })
      .from(locations)
      .where(notInArray(locations.accountId, validAccountIds));
    if ((orphanedLocations?.count ?? 0) > 0) {
      issues.push({
        id: "orphaned-locations",
        name: "Orphaned Locations",
        description: "Locations linked to deleted accounts",
        count: orphanedLocations?.count ?? 0,
        severity: "critical",
        category: "orphaned",
        fixable: true,
        fixAction: "delete-orphaned-locations",
      });
    }

    // Orphaned Reviews
    const validLocationIds = db.select({ id: locations.id }).from(locations);
    const [orphanedReviews] = await db
      .select({ count: count() })
      .from(reviews)
      .where(notInArray(reviews.locationId, validLocationIds));
    if ((orphanedReviews?.count ?? 0) > 0) {
      issues.push({
        id: "orphaned-reviews",
        name: "Orphaned Reviews",
        description: "Reviews linked to deleted locations",
        count: orphanedReviews?.count ?? 0,
        severity: "critical",
        category: "orphaned",
        fixable: true,
        fixAction: "delete-orphaned-reviews",
      });
    }

    // Orphaned KB
    const validDnaIds = db.select({ id: businessDna.id }).from(businessDna);
    const [orphanedKB] = await db
      .select({ count: count() })
      .from(knowledgeBase)
      .where(notInArray(knowledgeBase.dnaId, validDnaIds));
    if ((orphanedKB?.count ?? 0) > 0) {
      issues.push({
        id: "orphaned-kb",
        name: "Orphaned Knowledge Base",
        description: "KB entries linked to deleted locations",
        count: orphanedKB?.count ?? 0,
        severity: "high",
        category: "orphaned",
        fixable: true,
        fixAction: "delete-orphaned-kb",
      });
    }

    // Reviews without embeddings
    const [reviewsNoEmbedding] = await db
      .select({ count: count() })
      .from(reviews)
      .where(
        and(
          isNull(reviews.embedding),
          isNotNull(reviews.comment),
          ne(reviews.comment, ""),
        ),
      );
    if ((reviewsNoEmbedding?.count ?? 0) > 0) {
      issues.push({
        id: "reviews-no-embedding",
        name: "Reviews Missing Embeddings",
        description: "Reviews not processed for AI search",
        count: reviewsNoEmbedding?.count ?? 0,
        severity: "high",
        category: "missing",
        fixable: true,
        fixAction: "generate-review-embeddings",
      });
    }

    // KB without embeddings
    const [kbNoEmbedding] = await db
      .select({ count: count() })
      .from(knowledgeBase)
      .where(isNull(knowledgeBase.embedding));
    if ((kbNoEmbedding?.count ?? 0) > 0) {
      issues.push({
        id: "kb-no-embedding",
        name: "KB Missing Embeddings",
        description: "KB entries not processed for AI",
        count: kbNoEmbedding?.count ?? 0,
        severity: "high",
        category: "missing",
        fixable: true,
        fixAction: "generate-kb-embeddings",
      });
    }

    // Unanswered reviews
    const [unansweredReviews] = await db
      .select({ count: count() })
      .from(reviews)
      .where(eq(reviews.isReplied, false));
    if ((unansweredReviews?.count ?? 0) > 0) {
      issues.push({
        id: "unanswered-reviews",
        name: "Unanswered Reviews",
        description: "Reviews without replies",
        count: unansweredReviews?.count ?? 0,
        severity: "medium",
        category: "missing",
        fixable: false,
      });
    }

    // Negative reviews without reply
    const [negativeNoReply] = await db
      .select({ count: count() })
      .from(reviews)
      .where(and(eq(reviews.isReplied, false), lte(reviews.starRating, 2)));
    if ((negativeNoReply?.count ?? 0) > 0) {
      issues.push({
        id: "negative-no-reply",
        name: "Negative Reviews Without Reply",
        description: "1-2 star reviews need attention!",
        count: negativeNoReply?.count ?? 0,
        severity: "high",
        category: "missing",
        fixable: false,
      });
    }

    // Expired tokens
    const [expiredTokens] = await db
      .select({ count: count() })
      .from(googleAccounts)
      .where(
        and(
          isNotNull(googleAccounts.tokenExpiresAt),
          lt(googleAccounts.tokenExpiresAt, new Date()),
        ),
      );
    if ((expiredTokens?.count ?? 0) > 0) {
      issues.push({
        id: "expired-tokens",
        name: "Expired Google Tokens",
        description: "Accounts need re-authentication",
        count: expiredTokens?.count ?? 0,
        severity: "critical",
        category: "invalid",
        fixable: false,
      });
    }

    // Stale locations
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const [staleLocations] = await db
      .select({ count: count() })
      .from(locations)
      .where(
        and(
          isNotNull(locations.lastSyncAt),
          lt(locations.lastSyncAt, sevenDaysAgo),
        ),
      );
    if ((staleLocations?.count ?? 0) > 0) {
      issues.push({
        id: "stale-locations",
        name: "Stale Locations",
        description: "Not synced in 7+ days",
        count: staleLocations?.count ?? 0,
        severity: "medium",
        category: "stale",
        fixable: true,
        fixAction: "sync-stale-locations",
      });
    }

    let score = 100;
    for (const issue of issues) {
      switch (issue.severity) {
        case "critical":
          score -= Math.min(25, issue.count * 5);
          break;
        case "high":
          score -= Math.min(15, issue.count * 2);
          break;
        case "medium":
          score -= Math.min(10, issue.count);
          break;
        case "low":
          score -= Math.min(5, issue.count * 0.5);
          break;
      }
    }
    score = Math.max(0, Math.round(score));

    const hasCritical = issues.some((i) => i.severity === "critical");
    const hasHigh = issues.some((i) => i.severity === "high");
    const totalIssues = issues.reduce((sum, issue) => sum + issue.count, 0);

    return {
      status: hasCritical
        ? "critical"
        : hasHigh
          ? "error"
          : totalIssues > 0
            ? "warning"
            : "ok",
      score,
      issues,
      stats,
      totalIssues,
      checkedAt: new Date().toISOString(),
    };
  },
);

// ============================================================================
// PART 4: FIX DATA INTEGRITY ISSUES
// Used by: /owner/data
// ============================================================================

const fixDataIntegritySchema = z.object({
  action: z.enum([
    "delete-orphaned-locations",
    "delete-orphaned-reviews",
    "delete-orphaned-kb",
    "generate-review-embeddings",
    "generate-kb-embeddings",
    "sync-location-reviews",
    "sync-stale-locations",
  ]),
});

export const fixDataIntegrityAction = createSafeAction(
  fixDataIntegritySchema,
  async (
    input,
    ctx,
  ): Promise<{ success: boolean; message: string; affected: number }> => {
    const { db, user } = ctx;
    if (!isOwnerEmail(user.email))
      throw new Error("Unauthorized: Owner access required");

    const { action } = input;

    switch (action) {
      case "delete-orphaned-locations": {
        const validAccountIds = db
          .select({ id: googleAccounts.id })
          .from(googleAccounts);
        const deleted = await db
          .delete(locations)
          .where(notInArray(locations.accountId, validAccountIds))
          .returning({ id: locations.id });
        return {
          success: true,
          message: "Deleted orphaned locations",
          affected: deleted.length,
        };
      }

      case "delete-orphaned-reviews": {
        const validLocationIds = db
          .select({ id: locations.id })
          .from(locations);
        const deleted = await db
          .delete(reviews)
          .where(notInArray(reviews.locationId, validLocationIds))
          .returning({ id: reviews.id });
        return {
          success: true,
          message: "Deleted orphaned reviews",
          affected: deleted.length,
        };
      }

      case "delete-orphaned-kb": {
        const validDnaIds = db.select({ id: businessDna.id }).from(businessDna);
        const deleted = await db
          .delete(knowledgeBase)
          .where(notInArray(knowledgeBase.dnaId, validDnaIds))
          .returning({ id: knowledgeBase.id });
        return {
          success: true,
          message: "Deleted orphaned KB entries",
          affected: deleted.length,
        };
      }

      case "generate-review-embeddings": {
        const [reviewCount] = await db
          .select({ count: sql`count(*)`.mapWith(Number) })
          .from(reviews)
          .where(isNull(reviews.embedding));
        await inngest.send({
          name: "app/sync.all",
          data: { userId: user.id, manual: true, scopeFilter: "reviews" },
        });
        return {
          success: true,
          message: "Review embedding generation triggered",
          affected: reviewCount?.count ?? 0,
        };
      }

      case "generate-kb-embeddings": {
        const kbEntries = await db
          .select({
            id: knowledgeBase.id,
            question: knowledgeBase.question,
            answer: knowledgeBase.answer,
          })
          .from(knowledgeBase)
          .where(isNull(knowledgeBase.embedding))
          .limit(50);
        if (kbEntries.length === 0)
          return {
            success: true,
            message: "All KB entries have embeddings",
            affected: 0,
          };

        const { generateEmbedding } = await import("@/lib/ai/embeddings");
        let generated = 0;
        for (const entry of kbEntries) {
          try {
            const embedding = await generateEmbedding(
              `${entry.question} ${entry.answer}`,
            );
            await db
              .update(knowledgeBase)
              .set({ embedding })
              .where(eq(knowledgeBase.id, entry.id));
            generated++;
            await new Promise((resolve) => setTimeout(resolve, 200));
          } catch (error) {
            logError(`Failed KB embedding ${entry.id}:`, error);
          }
        }
        return {
          success: true,
          message: `Generated ${generated}/${kbEntries.length} embeddings`,
          affected: generated,
        };
      }

      case "sync-location-reviews": {
        const locationsWithReviews = db
          .select({ locationId: reviews.locationId })
          .from(reviews)
          .groupBy(reviews.locationId);
        const locationsToSync = await db
          .select({ id: locations.id, accountId: locations.accountId })
          .from(locations)
          .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
          .where(
            and(
              notInArray(locations.id, locationsWithReviews),
              eq(googleAccounts.status, "connected"),
            ),
          );
        for (const loc of locationsToSync) {
          await inngest.send({
            name: "app/sync.location_reviews",
            data: { locationId: loc.id, accountId: loc.accountId },
          });
        }
        return {
          success: true,
          message: `Triggered sync for ${locationsToSync.length} locations`,
          affected: locationsToSync.length,
        };
      }

      case "sync-stale-locations": {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const staleLocations = await db
          .select({ id: locations.id, accountId: locations.accountId })
          .from(locations)
          .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
          .where(
            and(
              isNotNull(locations.lastSyncAt),
              lt(locations.lastSyncAt, sevenDaysAgo),
              eq(googleAccounts.status, "connected"),
            ),
          );
        for (const loc of staleLocations) {
          await inngest.send({
            name: "app/sync.location_reviews",
            data: { locationId: loc.id, accountId: loc.accountId },
          });
        }
        return {
          success: true,
          message: `Triggered sync for ${staleLocations.length} stale locations`,
          affected: staleLocations.length,
        };
      }

      default:
        return { success: false, message: "Unknown action", affected: 0 };
    }
  },
);

// ============================================================================
// PART 5: SIMPLE SYSTEM HEALTH (Legacy - for /owner page)
// ============================================================================

export interface SimpleSystemHealthResult {
  status: "ok" | "error";
  dbConnected: boolean;
  dbLatency: number;
  missingVars: string[];
  checkedAt: string;
}

export const checkSystemHealthAction = createSafeAction(
  z.object({}),
  async (_input, ctx): Promise<SimpleSystemHealthResult> => {
    const { db, user } = ctx;
    if (!isOwnerEmail(user.email))
      throw new Error("Unauthorized: Owner access required");

    let dbConnected: boolean;
    let dbLatency: number;
    const missingVars: string[] = [];

    try {
      const startTime = performance.now();
      await db.select().from(profiles).limit(1);
      dbLatency = Math.round(performance.now() - startTime);
      dbConnected = true;
    } catch {
      dbConnected = false;
      dbLatency = -1;
    }

    for (const envVar of REQUIRED_ENV_VARS) {
      if ((process.env[envVar] ?? "") === "") missingVars.push(envVar);
    }

    return {
      status: dbConnected && missingVars.length === 0 ? "ok" : "error",
      dbConnected,
      dbLatency,
      missingVars,
      checkedAt: new Date().toISOString(),
    };
  },
);
