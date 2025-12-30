"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs/promises";
import * as path from "path";

const execAsync = promisify(exec);
const OWNER_EMAIL = "info@nnh.ae";

// ============================================================================
// Types
// ============================================================================

export interface CodeIssue {
  file: string;
  line: number;
  message: string;
  severity: "error" | "warning" | "info";
  rule?: string;
}

export interface CodeQualityCategory {
  name: string;
  icon: string;
  count: number;
  issues: CodeIssue[];
  status: "ok" | "warning" | "error";
}

export interface CodeQualityResult {
  status: "ok" | "warning" | "error";
  categories: CodeQualityCategory[];
  totalIssues: number;
  checkedAt: string;
  scanDuration: number;
}

// ============================================================================
// Helper Functions
// ============================================================================

async function runCommand(cmd: string, cwd: string): Promise<string> {
  try {
    const { stdout } = await execAsync(cmd, { cwd, maxBuffer: 10 * 1024 * 1024 });
    return stdout;
  } catch (error: unknown) {
    // ESLint returns exit code 1 when there are errors, but we still want the output
    if (error && typeof error === "object" && "stdout" in error) {
      return (error as { stdout: string }).stdout || "";
    }
    return "";
  }
}

async function findTodoComments(projectPath: string): Promise<CodeIssue[]> {
  const issues: CodeIssue[] = [];
  
  try {
    const result = await runCommand(
      `grep -rn --include="*.ts" --include="*.tsx" -E "(TODO|FIXME|HACK|XXX):" app/ components/ lib/ hooks/ 2>/dev/null | head -50`,
      projectPath
    );
    
    const lines = result.split("\n").filter(Boolean);
    for (const line of lines) {
      const match = line.match(/^(.+?):(\d+):(.+)$/);
      if (match) {
        const [, file, lineNum, content] = match;
        const isFIXME = content.includes("FIXME");
        issues.push({
          file: file.replace(projectPath + "/", ""),
          line: parseInt(lineNum, 10),
          message: content.trim().substring(0, 100),
          severity: isFIXME ? "warning" : "info",
          rule: isFIXME ? "FIXME" : "TODO",
        });
      }
    }
  } catch {
    // Ignore errors
  }
  
  return issues;
}

async function findSilentCatches(projectPath: string): Promise<CodeIssue[]> {
  const issues: CodeIssue[] = [];
  
  try {
    const result = await runCommand(
      `grep -rn --include="*.ts" --include="*.tsx" -E "catch\\s*\\{|catch\\s*\\(.*\\)\\s*\\{\\s*\\}" app/ components/ lib/ 2>/dev/null | head -30`,
      projectPath
    );
    
    const lines = result.split("\n").filter(Boolean);
    for (const line of lines) {
      const match = line.match(/^(.+?):(\d+):(.+)$/);
      if (match) {
        const [, file, lineNum] = match;
        issues.push({
          file: file.replace(projectPath + "/", ""),
          line: parseInt(lineNum, 10),
          message: "Silent catch block - errors are swallowed without logging",
          severity: "warning",
          rule: "silent-catch",
        });
      }
    }
  } catch {
    // Ignore errors
  }
  
  return issues;
}

async function findConsoleStatements(projectPath: string): Promise<CodeIssue[]> {
  const issues: CodeIssue[] = [];
  
  try {
    const result = await runCommand(
      `grep -rn --include="*.ts" --include="*.tsx" "console\\.log" app/ components/ lib/ 2>/dev/null | head -30`,
      projectPath
    );
    
    const lines = result.split("\n").filter(Boolean);
    for (const line of lines) {
      const match = line.match(/^(.+?):(\d+):(.+)$/);
      if (match) {
        const [, file, lineNum] = match;
        issues.push({
          file: file.replace(projectPath + "/", ""),
          line: parseInt(lineNum, 10),
          message: "console.log should be removed in production",
          severity: "info",
          rule: "no-console",
        });
      }
    }
  } catch {
    // Ignore errors
  }
  
  return issues;
}

async function runESLint(projectPath: string): Promise<CodeIssue[]> {
  const issues: CodeIssue[] = [];
  
  try {
    const result = await runCommand(
      `npx eslint app/ components/ lib/ --format json 2>/dev/null`,
      projectPath
    );
    
    if (result) {
      const eslintResults = JSON.parse(result);
      for (const fileResult of eslintResults) {
        for (const msg of fileResult.messages || []) {
          issues.push({
            file: fileResult.filePath.replace(projectPath + "/", ""),
            line: msg.line || 0,
            message: msg.message,
            severity: msg.severity === 2 ? "error" : "warning",
            rule: msg.ruleId || undefined,
          });
        }
      }
    }
  } catch {
    // ESLint might fail, that's ok
  }
  
  return issues.slice(0, 50); // Limit to 50 issues
}

async function checkTypeScript(projectPath: string): Promise<CodeIssue[]> {
  const issues: CodeIssue[] = [];
  
  try {
    const result = await runCommand(
      `npx tsc --noEmit 2>&1 | head -30`,
      projectPath
    );
    
    const lines = result.split("\n").filter(Boolean);
    for (const line of lines) {
      const match = line.match(/^(.+?)\((\d+),\d+\):\s*error\s+TS\d+:\s*(.+)$/);
      if (match) {
        const [, file, lineNum, message] = match;
        issues.push({
          file: file.replace(projectPath + "/", ""),
          line: parseInt(lineNum, 10),
          message,
          severity: "error",
          rule: "typescript",
        });
      }
    }
  } catch {
    // TypeScript might fail
  }
  
  return issues;
}

async function findAnyTypes(projectPath: string): Promise<CodeIssue[]> {
  const issues: CodeIssue[] = [];
  
  try {
    const result = await runCommand(
      `grep -rn --include="*.ts" --include="*.tsx" -E "as any|: any" app/ components/ lib/ 2>/dev/null | head -20`,
      projectPath
    );
    
    const lines = result.split("\n").filter(Boolean);
    for (const line of lines) {
      const match = line.match(/^(.+?):(\d+):(.+)$/);
      if (match) {
        const [, file, lineNum] = match;
        issues.push({
          file: file.replace(projectPath + "/", ""),
          line: parseInt(lineNum, 10),
          message: "Using 'any' type reduces type safety",
          severity: "warning",
          rule: "no-explicit-any",
        });
      }
    }
  } catch {
    // Ignore errors
  }
  
  return issues;
}

// ============================================================================
// Main Action
// ============================================================================

const checkCodeQualitySchema = z.object({});

export const checkCodeQualityAction = createSafeAction(
  checkCodeQualitySchema,
  async (_input, ctx): Promise<CodeQualityResult> => {
    const { user } = ctx;

    // Owner-only check
    if (user.email !== OWNER_EMAIL) {
      throw new Error("Unauthorized: Owner access required");
    }

    const startTime = performance.now();
    const projectPath = process.cwd();

    // Run all checks in parallel
    const [
      todoIssues,
      silentCatchIssues,
      consoleIssues,
      eslintIssues,
      tsIssues,
      anyTypeIssues,
    ] = await Promise.all([
      findTodoComments(projectPath),
      findSilentCatches(projectPath),
      findConsoleStatements(projectPath),
      runESLint(projectPath),
      checkTypeScript(projectPath),
      findAnyTypes(projectPath),
    ]);

    // Build categories
    const categories: CodeQualityCategory[] = [
      {
        name: "ESLint Issues",
        icon: "AlertTriangle",
        count: eslintIssues.length,
        issues: eslintIssues,
        status: eslintIssues.some(i => i.severity === "error") ? "error" : 
                eslintIssues.length > 0 ? "warning" : "ok",
      },
      {
        name: "TypeScript Errors",
        icon: "Code",
        count: tsIssues.length,
        issues: tsIssues,
        status: tsIssues.length > 0 ? "error" : "ok",
      },
      {
        name: "TODO/FIXME Comments",
        icon: "ListTodo",
        count: todoIssues.length,
        issues: todoIssues,
        status: todoIssues.some(i => i.severity === "warning") ? "warning" : 
                todoIssues.length > 0 ? "info" as "ok" : "ok",
      },
      {
        name: "Silent Catch Blocks",
        icon: "ShieldAlert",
        count: silentCatchIssues.length,
        issues: silentCatchIssues,
        status: silentCatchIssues.length > 5 ? "warning" : "ok",
      },
      {
        name: "Console Statements",
        icon: "Terminal",
        count: consoleIssues.length,
        issues: consoleIssues,
        status: consoleIssues.length > 10 ? "warning" : "ok",
      },
      {
        name: "Type Safety (any)",
        icon: "FileWarning",
        count: anyTypeIssues.length,
        issues: anyTypeIssues,
        status: anyTypeIssues.length > 10 ? "warning" : "ok",
      },
    ];

    const totalIssues = categories.reduce((sum, cat) => sum + cat.count, 0);
    const hasErrors = categories.some(c => c.status === "error");
    const hasWarnings = categories.some(c => c.status === "warning");

    return {
      status: hasErrors ? "error" : hasWarnings ? "warning" : "ok",
      categories,
      totalIssues,
      checkedAt: new Date().toISOString(),
      scanDuration: Math.round(performance.now() - startTime),
    };
  }
);
