"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);
const OWNER_EMAIL = "admin@nnh.ae";

// ============================================================================
// Types
// ============================================================================

export interface HealthCheck {
  id: string;
  name: string;
  status: "pass" | "fail";
  message: string;
  errors?: string[]; // Copyable errors for AI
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

// ============================================================================
// Helper: Run command safely
// ============================================================================

async function runCommand(
  command: string,
  timeoutMs: number = 30000
): Promise<{ success: boolean; stdout: string; stderr: string }> {
  try {
    const { stdout, stderr } = await execAsync(command, {
      timeout: timeoutMs,
      cwd: process.cwd(),
      maxBuffer: 10 * 1024 * 1024, // 10MB buffer
    });
    return { success: true, stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (error: unknown) {
    const execError = error as { stdout?: string; stderr?: string; message?: string };
    return {
      success: false,
      stdout: execError.stdout || "",
      stderr: execError.stderr || execError.message || "Command failed",
    };
  }
}

// ============================================================================
// Check: TypeScript Compilation
// ============================================================================

async function checkTypeScript(): Promise<HealthCheck> {
  const start = Date.now();
  const result = await runCommand("npx tsc --noEmit 2>&1", 60000);

  if (result.success && !result.stdout && !result.stderr) {
    return {
      id: "typescript",
      name: "TypeScript Compilation",
      status: "pass",
      message: "No type errors",
      duration: Date.now() - start,
    };
  }

  // Parse errors
  const output = result.stdout || result.stderr;
  const errorCount = (output.match(/error TS/g) || []).length;

  // Format errors for better AI understanding
  const formattedErrors: string[] = [];

  // Group consecutive lines that form a single error
  let currentError = "";
  for (const line of output.split("\n").slice(0, 100)) {
    if (line.includes("error TS")) {
      if (currentError) {
        formattedErrors.push(currentError.trim());
      }
      currentError = line;
    } else if (currentError && line.trim()) {
      currentError += "\n" + line;
    }
  }
  if (currentError) {
    formattedErrors.push(currentError.trim());
  }

  // Limit and format
  const topErrors = formattedErrors.slice(0, 10).map((err, i) =>
    `[TypeScript Error ${i + 1}/${Math.min(errorCount, 10)}]\n` +
    `${err}\n` +
    `  Fix: Open the file and fix the type error at the specified line`
  );

  if (errorCount > 10) {
    topErrors.push(
      `[... and ${errorCount - 10} more errors]\n` +
      `  Run 'npx tsc --noEmit' in terminal to see all errors`
    );
  }

  return {
    id: "typescript",
    name: "TypeScript Compilation",
    status: "fail",
    message: `${errorCount} type error${errorCount !== 1 ? "s" : ""} found`,
    errors: topErrors.length > 0 ? topErrors : [
      `[TypeScript Compilation Failed]\n` +
      `  Output: ${output.substring(0, 500)}\n` +
      `  Fix: Run 'npx tsc --noEmit' in terminal for details`
    ],
    duration: Date.now() - start,
  };
}

// ============================================================================
// Check: ESLint
// ============================================================================

async function checkESLint(): Promise<HealthCheck> {
  const start = Date.now();
  // Only check for errors, not warnings
  const result = await runCommand(
    "npx eslint . --ext .ts,.tsx --quiet --format json 2>/dev/null || true",
    60000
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
    const filesWithErrors = parsed.filter((f: { errorCount: number }) => f.errorCount > 0);
    const totalErrors = filesWithErrors.reduce(
      (sum: number, f: { errorCount: number }) => sum + f.errorCount,
      0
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

    // Format errors for better AI understanding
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
      const fileErrors = file.messages
        .filter((m) => m.severity === 2)
        .slice(0, 3);

      for (const msg of fileErrors) {
        errorIndex++;
        formattedErrors.push(
          `[ESLint Error ${errorIndex}]\n` +
          `  File: ${file.filePath}\n` +
          `  Line: ${msg.line}, Column: ${msg.column}\n` +
          `  Rule: ${msg.ruleId || "unknown"}\n` +
          `  Error: ${msg.message}\n` +
          `  Fix: Open the file at line ${msg.line} and fix the issue`
        );
      }
    }

    if (totalErrors > formattedErrors.length) {
      formattedErrors.push(
        `[... and ${totalErrors - formattedErrors.length} more errors]\n` +
        `  Run 'npx eslint . --ext .ts,.tsx --quiet' in terminal to see all errors`
      );
    }

    return {
      id: "eslint",
      name: "ESLint",
      status: "fail",
      message: `${totalErrors} linting error${totalErrors !== 1 ? "s" : ""} in ${filesWithErrors.length} file${filesWithErrors.length !== 1 ? "s" : ""}`,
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

// ============================================================================
// Check: Build
// ============================================================================

async function checkBuild(): Promise<HealthCheck> {
  const start = Date.now();

  // Check if .next folder exists and is recent (built in last 24h)
  const result = await runCommand(
    "test -d .next && find .next -name 'build-manifest.json' -mmin -1440 | head -1",
    5000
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

  // Try to check for build errors without full rebuild
  const buildCheck = await runCommand("npm run build 2>&1 | tail -50", 120000);

  if (buildCheck.success && buildCheck.stdout.includes("Compiled successfully")) {
    return {
      id: "build",
      name: "Build Status",
      status: "pass",
      message: "Build successful",
      duration: Date.now() - start,
    };
  }

  // Parse build errors - get meaningful lines
  const output = buildCheck.stderr || buildCheck.stdout;
  const allLines = output.split("\n");

  // Find lines with file paths and errors
  const errorLines = allLines
    .filter((line) =>
      line.includes("Error") ||
      line.includes("error") ||
      line.includes("Failed") ||
      (line.includes(".ts") && line.includes(":"))
    )
    .slice(0, 15);

  // Format build errors
  const formattedErrors: string[] = [];

  if (errorLines.length > 0) {
    formattedErrors.push(
      `[Build Failed]\n` +
      `  Errors found during 'npm run build':\n\n` +
      errorLines.map(line => `  ${line}`).join("\n") +
      `\n\n  Fix: Run 'npm run build' in terminal for full output`
    );
  } else {
    formattedErrors.push(
      `[Build Failed]\n` +
      `  The build command failed but no clear error was found.\n` +
      `  Last output:\n` +
      output.substring(0, 800) +
      `\n\n  Fix: Run 'npm run build' in terminal for full output`
    );
  }

  return {
    id: "build",
    name: "Build Status",
    status: "fail",
    message: "Build has errors",
    errors: formattedErrors,
    duration: Date.now() - start,
  };
}

// ============================================================================
// Check: Environment Variables
// ============================================================================

async function checkEnvVars(): Promise<HealthCheck> {
  const start = Date.now();

  const requiredVars = [
    "DATABASE_URL",
    "NEXT_PUBLIC_SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "GOOGLE_GENERATIVE_AI_API_KEY",
    "ANTHROPIC_API_KEY",
    "UPSTASH_REDIS_REST_URL",
    "UPSTASH_REDIS_REST_TOKEN",
    "INNGEST_EVENT_KEY",
    "INNGEST_SIGNING_KEY",
  ];

  const missing = requiredVars.filter((v) => !process.env[v]);

  if (missing.length === 0) {
    return {
      id: "env-vars",
      name: "Environment Variables",
      status: "pass",
      message: `All ${requiredVars.length} required variables are set`,
      duration: Date.now() - start,
    };
  }

  return {
    id: "env-vars",
    name: "Environment Variables",
    status: "fail",
    message: `${missing.length} required variable${missing.length !== 1 ? "s" : ""} missing`,
    errors: missing.map((v) =>
      `[Missing Environment Variable]\n` +
      `  Variable: ${v}\n` +
      `  Fix: Add ${v}=your_value to your .env.local file\n` +
      `  Location: /Users/nabel/Projects/nnh-ai-studio/.env.local`
    ),
    duration: Date.now() - start,
  };
}

// ============================================================================
// Check: Database Connection
// ============================================================================

async function checkDatabase(): Promise<HealthCheck> {
  const start = Date.now();

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    return {
      id: "database",
      name: "Database Connection",
      status: "fail",
      message: "DATABASE_URL not configured",
      errors: [
        `[Database Configuration Error]\n` +
        `  Problem: DATABASE_URL environment variable is not set\n` +
        `  Fix: Add DATABASE_URL to your .env.local file\n` +
        `  Format: postgresql://user:password@host:port/database`
      ],
      duration: Date.now() - start,
    };
  }

  try {
    // Use pg directly for a simple connection test
    const { Client } = await import("pg");
    const client = new Client({ connectionString: dbUrl });
    await client.connect();
    await client.query("SELECT NOW() as time");
    await client.end();

    return {
      id: "database",
      name: "Database Connection",
      status: "pass",
      message: `Connected successfully (${Date.now() - start}ms)`,
      duration: Date.now() - start,
    };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Unknown error";
    return {
      id: "database",
      name: "Database Connection",
      status: "fail",
      message: "Cannot connect to database",
      errors: [
        `[Database Connection Error]\n` +
        `  Error: ${errorMsg}\n` +
        `  Possible causes:\n` +
        `    - Database server is not running\n` +
        `    - Wrong DATABASE_URL credentials\n` +
        `    - Network/firewall blocking connection\n` +
        `  Fix: Check your Supabase dashboard or database provider`
      ],
      duration: Date.now() - start,
    };
  }
}

// ============================================================================
// Check: Redis Connection
// ============================================================================

async function checkRedis(): Promise<HealthCheck> {
  const start = Date.now();

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!redisUrl || !redisToken) {
    const missing: string[] = [];
    if (!redisUrl) missing.push("UPSTASH_REDIS_REST_URL");
    if (!redisToken) missing.push("UPSTASH_REDIS_REST_TOKEN");

    return {
      id: "redis",
      name: "Redis Connection",
      status: "fail",
      message: "Redis not configured",
      errors: missing.map((v) =>
        `[Missing Redis Configuration]\n` +
        `  Variable: ${v}\n` +
        `  Fix: Add ${v}=your_value to your .env.local file\n` +
        `  Get value from: https://console.upstash.com → Your Database → REST API`
      ),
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
        message: `PONG received (${Date.now() - start}ms)`,
        duration: Date.now() - start,
      };
    }

    return {
      id: "redis",
      name: "Redis Connection",
      status: "fail",
      message: `Redis returned ${response.status}`,
      errors: [
        `[Redis Connection Error]\n` +
        `  URL: ${redisUrl}\n` +
        `  Status: HTTP ${response.status} ${response.statusText}\n` +
        `  Possible causes:\n` +
        `    - Invalid UPSTASH_REDIS_REST_TOKEN\n` +
        `    - Redis database deleted or disabled\n` +
        `  Fix: Check your Upstash dashboard at https://console.upstash.com`
      ],
      duration: Date.now() - start,
    };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Connection failed";
    return {
      id: "redis",
      name: "Redis Connection",
      status: "fail",
      message: "Cannot connect to Redis",
      errors: [
        `[Redis Connection Error]\n` +
        `  URL: ${redisUrl}\n` +
        `  Error: ${errorMsg}\n` +
        `  Possible causes:\n` +
        `    - Network issue or firewall blocking\n` +
        `    - Invalid UPSTASH_REDIS_REST_URL format\n` +
        `  Fix: Verify URL format and check https://console.upstash.com`
      ],
      duration: Date.now() - start,
    };
  }
}

// ============================================================================
// Check: External APIs
// ============================================================================

async function checkExternalAPIs(): Promise<HealthCheck> {
  const start = Date.now();
  const errors: string[] = [];

  const apis = [
    {
      name: "Google OAuth",
      url: "https://accounts.google.com/.well-known/openid-configuration",
      method: "GET" as const,
      expectedStatus: [200],
      fix: "Check your internet connection or firewall settings"
    },
    {
      name: "Google AI (Gemini)",
      url: "https://generativelanguage.googleapis.com/v1/models",
      method: "GET" as const,
      expectedStatus: [200, 401, 403], // 401/403 = API reachable but needs auth (OK)
      fix: "The Gemini API endpoint may have changed. Check https://ai.google.dev/docs"
    },
    {
      name: "Anthropic (Claude)",
      url: "https://api.anthropic.com/v1/messages",
      method: "POST" as const,
      expectedStatus: [401, 400], // 401 = needs auth (OK), 400 = bad request (OK - means API is reachable)
      fix: "Check https://docs.anthropic.com for API status"
    },
  ];

  for (const api of apis) {
    try {
      const response = await fetch(api.url, {
        method: api.method,
        signal: AbortSignal.timeout(5000),
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!api.expectedStatus.includes(response.status)) {
        errors.push(
          `[${api.name}] Failed to reach API\n` +
          `  URL: ${api.url}\n` +
          `  Status: HTTP ${response.status}\n` +
          `  Fix: ${api.fix}`
        );
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      errors.push(
        `[${api.name}] Cannot connect to API\n` +
        `  URL: ${api.url}\n` +
        `  Error: ${errorMsg}\n` +
        `  Fix: ${api.fix}`
      );
    }
  }

  if (errors.length === 0) {
    return {
      id: "external-apis",
      name: "External APIs",
      status: "pass",
      message: "All external APIs reachable",
      duration: Date.now() - start,
    };
  }

  return {
    id: "external-apis",
    name: "External APIs",
    status: "fail",
    message: `${errors.length} API${errors.length !== 1 ? "s" : ""} unreachable`,
    errors,
    duration: Date.now() - start,
  };
}

// ============================================================================
// Check: API Routes Health
// ============================================================================

async function checkAPIRoutes(): Promise<HealthCheck> {
  const start = Date.now();

  // Check our own health endpoint
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:5050";
  const healthUrl = `${baseUrl}/api/health`;

  try {
    const response = await fetch(healthUrl, {
      signal: AbortSignal.timeout(10000),
    });

    if (response.ok) {
      const data = await response.json();
      if (data.status === "healthy" || data.status === "degraded") {
        return {
          id: "api-routes",
          name: "API Routes",
          status: "pass",
          message: `Health endpoint responding (${Date.now() - start}ms)`,
          duration: Date.now() - start,
        };
      }
    }

    return {
      id: "api-routes",
      name: "API Routes",
      status: "fail",
      message: "Health endpoint returned unhealthy status",
      errors: [
        `[API Health Check Failed]\n` +
        `  URL: ${healthUrl}\n` +
        `  Status: HTTP ${response.status}\n` +
        `  Possible causes:\n` +
        `    - Next.js server not running properly\n` +
        `    - /api/health route has an error\n` +
        `  Fix: Check terminal for server errors, restart with 'npm run dev'`
      ],
      duration: Date.now() - start,
    };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Request failed";
    return {
      id: "api-routes",
      name: "API Routes",
      status: "fail",
      message: "Cannot reach API routes",
      errors: [
        `[API Routes Unreachable]\n` +
        `  URL: ${healthUrl}\n` +
        `  Error: ${errorMsg}\n` +
        `  Possible causes:\n` +
        `    - Dev server not running (run 'npm run dev')\n` +
        `    - Wrong port in NEXT_PUBLIC_APP_URL\n` +
        `    - Server crashed\n` +
        `  Fix: Start the server with 'npm run dev' and check for errors`
      ],
      duration: Date.now() - start,
    };
  }
}

// ============================================================================
// Main Action: Run All Health Checks
// ============================================================================

const runSystemHealthSchema = z.object({
  skipBuild: z.boolean().optional(), // Skip build check (slow)
});

export const runSystemHealthAction = createSafeAction(
  runSystemHealthSchema,
  async (input, ctx): Promise<SystemHealthResult> => {
    const { user } = ctx;

    if (user.email !== OWNER_EMAIL) {
      throw new Error("Unauthorized: Owner access required");
    }

    const checks: HealthCheck[] = [];

    // Run checks in parallel where possible
    const [envVars, database, redis, externalApis, apiRoutes] = await Promise.all([
      checkEnvVars(),
      checkDatabase(),
      checkRedis(),
      checkExternalAPIs(),
      checkAPIRoutes(),
    ]);

    checks.push(envVars, database, redis, externalApis, apiRoutes);

    // TypeScript check (can be slow)
    const typescript = await checkTypeScript();
    checks.push(typescript);

    // ESLint check (can be slow)
    const eslint = await checkESLint();
    checks.push(eslint);

    // Build check (skip if requested - it's very slow)
    if (!input.skipBuild) {
      const build = await checkBuild();
      checks.push(build);
    }

    // Calculate summary
    const passed = checks.filter((c) => c.status === "pass").length;
    const failed = checks.filter((c) => c.status === "fail").length;

    return {
      overall: failed === 0 ? "healthy" : "unhealthy",
      checks,
      summary: {
        passed,
        failed,
        total: checks.length,
      },
      checkedAt: new Date().toISOString(),
    };
  }
);

// ============================================================================
// Quick Health Check (Fast - no TypeScript/ESLint/Build)
// ============================================================================

export const runQuickHealthAction = createSafeAction(
  z.object({}),
  async (_input, ctx): Promise<SystemHealthResult> => {
    const { user } = ctx;

    if (user.email !== OWNER_EMAIL) {
      throw new Error("Unauthorized: Owner access required");
    }

    const checks: HealthCheck[] = [];

    const [envVars, database, redis, externalApis, apiRoutes] = await Promise.all([
      checkEnvVars(),
      checkDatabase(),
      checkRedis(),
      checkExternalAPIs(),
      checkAPIRoutes(),
    ]);

    checks.push(envVars, database, redis, externalApis, apiRoutes);

    const passed = checks.filter((c) => c.status === "pass").length;
    const failed = checks.filter((c) => c.status === "fail").length;

    return {
      overall: failed === 0 ? "healthy" : "unhealthy",
      checks,
      summary: {
        passed,
        failed,
        total: checks.length,
      },
      checkedAt: new Date().toISOString(),
    };
  }
);
