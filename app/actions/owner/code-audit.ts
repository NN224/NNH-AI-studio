"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { exec } from "child_process";
import { promisify } from "util";

import { isOwnerEmail } from "@/lib/config/owner";
import { logError } from "@/lib/logger";

const execAsync = promisify(exec);
const PROJECT_ROOT = process.cwd();

// ============================================================================
// Types
// ============================================================================

export interface CodeIssue {
  id: string;
  file: string;
  line: number;
  column?: number;
  severity: "error" | "warning" | "info";
  category:
    | "eslint"
    | "typescript"
    | "security"
    | "todo"
    | "dependency"
    | "quality";
  message: string;
  rule?: string;
}

export interface CodeQualityResult {
  status: "ok" | "warning" | "error";
  score: number; // 0-100
  summary: {
    errors: number;
    warnings: number;
    todos: number;
    securityIssues: number;
    unusedDeps: number;
  };
  issues: CodeIssue[];
  checkedAt: string;
}

// ============================================================================
// ESLint Check
// ============================================================================

async function runESLint(): Promise<CodeIssue[]> {
  const issues: CodeIssue[] = [];

  try {
    const { stdout } = await execAsync(
      `cd "${PROJECT_ROOT}" && npx eslint app components lib hooks --format json --max-warnings 9999 2>/dev/null || true`,
    );

    if (stdout.trim()) {
      const results = JSON.parse(stdout) as Array<Record<string, unknown>>;
      for (const file of results) {
        for (const msg of (file.messages as Array<Record<string, unknown>>) ??
          []) {
          issues.push({
            id: `eslint-${file.filePath as string}-${msg.line as number}-${msg.column as number}`,
            file: (file.filePath as string).replace(PROJECT_ROOT + "/", ""),
            line: (msg.line as number) ?? 0,
            column: msg.column as number,
            severity: msg.severity === 2 ? "error" : "warning",
            category: "eslint",
            message: msg.message as string,
            rule: msg.ruleId as string,
          });
        }
      }
    }
  } catch (error) {
    logError("ESLint check failed:", error);
  }

  return issues;
}

// ============================================================================
// TypeScript Check
// ============================================================================

async function runTypeScript(): Promise<CodeIssue[]> {
  const issues: CodeIssue[] = [];

  try {
    const { stdout, stderr } = await execAsync(
      `cd "${PROJECT_ROOT}" && npx tsc --noEmit --pretty false 2>&1 || true`,
    );

    const output = stdout || stderr;
    const lines = output.split("\n");

    for (const line of lines) {
      // Match: file.ts(line,col): error TS1234: message
      const match = line.match(
        /^(.+?)\((\d+),(\d+)\):\s*(error|warning)\s*(TS\d+):\s*(.+)$/,
      );
      if (match) {
        issues.push({
          id: `ts-${match[1]}-${match[2]}-${match[3]}`,
          file: match[1].replace(PROJECT_ROOT + "/", ""),
          line: parseInt(match[2]),
          column: parseInt(match[3]),
          severity: match[4] === "error" ? "error" : "warning",
          category: "typescript",
          message: match[6],
          rule: match[5],
        });
      }
    }
  } catch (error) {
    logError("TypeScript check failed:", error);
  }

  return issues;
}

// ============================================================================
// TODO/FIXME Scanner
// ============================================================================

async function scanTodos(): Promise<CodeIssue[]> {
  const issues: CodeIssue[] = [];

  try {
    const { stdout } = await execAsync(
      `cd "${PROJECT_ROOT}" && grep -rn --include="*.ts" --include="*.tsx" -E "(TODO|FIXME|HACK|XXX):" app components lib hooks 2>/dev/null || true`,
    );

    const lines = stdout.split("\n").filter(Boolean);

    for (const line of lines) {
      const match = line.match(/^(.+?):(\d+):(.+)$/);
      if (match) {
        const isFixme = /FIXME:/i.test(match[3]);
        const isHack = /HACK:/i.test(match[3]);

        issues.push({
          id: `todo-${match[1]}-${match[2]}`,
          file: match[1].replace(PROJECT_ROOT + "/", ""),
          line: parseInt(match[2]),
          severity: isFixme || isHack ? "warning" : "info",
          category: "todo",
          message: match[3].trim(),
          rule: isFixme ? "FIXME" : isHack ? "HACK" : "TODO",
        });
      }
    }
  } catch (error) {
    logError("TODO scan failed:", error);
  }

  return issues;
}

// ============================================================================
// Security Scanner (Basic)
// ============================================================================

async function scanSecurity(): Promise<CodeIssue[]> {
  const issues: CodeIssue[] = [];

  const patterns = [
    {
      pattern: "eval\\(",
      message: "Unsafe eval() usage",
      severity: "error" as const,
    },
    {
      pattern: "dangerouslySetInnerHTML",
      message: "dangerouslySetInnerHTML usage (potential XSS)",
      severity: "warning" as const,
    },
    {
      pattern: "innerHTML\\s*=",
      message: "Direct innerHTML assignment (potential XSS)",
      severity: "warning" as const,
    },
    {
      pattern: "document\\.write",
      message: "document.write usage",
      severity: "warning" as const,
    },
    {
      pattern: "new Function\\(",
      message: "Dynamic Function constructor",
      severity: "error" as const,
    },
    {
      pattern: "password.*=.*['\"][^'\"]+['\"]",
      message: "Hardcoded password detected",
      severity: "error" as const,
    },
    {
      pattern: "api[_-]?key.*=.*['\"][^'\"]{10,}['\"]",
      message: "Potential hardcoded API key",
      severity: "error" as const,
    },
  ];

  for (const { pattern, message, severity } of patterns) {
    try {
      const { stdout } = await execAsync(
        `cd "${PROJECT_ROOT}" && grep -rn --include="*.ts" --include="*.tsx" -E "${pattern}" app components lib hooks 2>/dev/null || true`,
      );

      const lines = stdout.split("\n").filter(Boolean);

      for (const line of lines) {
        const match = line.match(/^(.+?):(\d+):(.+)$/);
        if (match) {
          issues.push({
            id: `security-${match[1]}-${match[2]}`,
            file: match[1].replace(PROJECT_ROOT + "/", ""),
            line: parseInt(match[2]),
            severity,
            category: "security",
            message,
          });
        }
      }
    } catch {
      // Pattern not found, continue
    }
  }

  return issues;
}

// ============================================================================
// Silent Catch Scanner
// ============================================================================

async function scanSilentCatches(): Promise<CodeIssue[]> {
  const issues: CodeIssue[] = [];

  try {
    const { stdout } = await execAsync(
      `cd "${PROJECT_ROOT}" && grep -rn --include="*.ts" --include="*.tsx" -E "catch\\s*\\([^)]*\\)\\s*\\{\\s*\\}" app components lib hooks 2>/dev/null || true`,
    );

    const lines = stdout.split("\n").filter(Boolean);

    for (const line of lines) {
      const match = line.match(/^(.+?):(\d+):(.+)$/);
      if (match) {
        issues.push({
          id: `quality-catch-${match[1]}-${match[2]}`,
          file: match[1].replace(PROJECT_ROOT + "/", ""),
          line: parseInt(match[2]),
          severity: "warning",
          category: "quality",
          message: "Empty catch block - errors are silently ignored",
        });
      }
    }
  } catch (error) {
    logError("Silent catch scan failed:", error);
  }

  return issues;
}

// ============================================================================
// Unused Dependencies Check
// ============================================================================

async function checkUnusedDeps(): Promise<CodeIssue[]> {
  const issues: CodeIssue[] = [];

  try {
    const { stdout } = await execAsync(
      `cd "${PROJECT_ROOT}" && npx depcheck --json 2>/dev/null || true`,
    );

    if (stdout.trim()) {
      const result = JSON.parse(stdout) as Record<string, unknown>;

      // Unused dependencies
      for (const dep of (result.dependencies as string[]) ?? []) {
        issues.push({
          id: `dep-unused-${dep}`,
          file: "package.json",
          line: 0,
          severity: "warning",
          category: "dependency",
          message: `Unused dependency: ${dep}`,
          rule: "unused-dep",
        });
      }

      // Missing dependencies
      for (const [dep, files] of Object.entries(
        (result.missing as Record<string, string[]>) ?? {},
      )) {
        issues.push({
          id: `dep-missing-${dep}`,
          file: (files as string[])[0] ?? "unknown",
          line: 0,
          severity: "error",
          category: "dependency",
          message: `Missing dependency: ${dep}`,
          rule: "missing-dep",
        });
      }
    }
  } catch (error) {
    logError("Dependency check failed:", error);
  }

  return issues;
}

// ============================================================================
// Calculate Score
// ============================================================================

function calculateScore(issues: CodeIssue[]): number {
  let score = 100;

  for (const issue of issues) {
    switch (issue.severity) {
      case "error":
        score -= 5;
        break;
      case "warning":
        score -= 2;
        break;
      case "info":
        score -= 0.5;
        break;
    }
  }

  return Math.max(0, Math.round(score));
}

// ============================================================================
// Main Action
// ============================================================================

const checkCodeQualitySchema = z.object({
  fullScan: z.boolean().optional().default(false),
});

export const checkCodeQualityAction = createSafeAction(
  checkCodeQualitySchema,
  async (input, ctx): Promise<CodeQualityResult> => {
    const { user } = ctx;

    // Owner-only check
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    // Run all checks in parallel
    const [
      eslintIssues,
      tsIssues,
      todoIssues,
      securityIssues,
      catchIssues,
      depIssues,
    ] = await Promise.all([
      runESLint(),
      runTypeScript(),
      scanTodos(),
      scanSecurity(),
      scanSilentCatches(),
      input.fullScan ? checkUnusedDeps() : Promise.resolve([]),
    ]);

    const allIssues = [
      ...eslintIssues,
      ...tsIssues,
      ...todoIssues,
      ...securityIssues,
      ...catchIssues,
      ...depIssues,
    ];

    // Calculate summary
    const summary = {
      errors: allIssues.filter((i) => i.severity === "error").length,
      warnings: allIssues.filter((i) => i.severity === "warning").length,
      todos: todoIssues.length,
      securityIssues: securityIssues.length,
      unusedDeps: depIssues.filter((i) => i.rule === "unused-dep").length,
    };

    const score = calculateScore(allIssues);

    const status: CodeQualityResult["status"] =
      summary.errors > 0 ? "error" : summary.warnings > 10 ? "warning" : "ok";

    return {
      status,
      score,
      summary,
      issues: allIssues.slice(0, 100), // Limit to 100 issues for UI
      checkedAt: new Date().toISOString(),
    };
  },
);
