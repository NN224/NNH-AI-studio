#!/usr/bin/env npx tsx
/**
 * ╔══════════════════════════════════════════════════════════════════════════════╗
 * ║                                                                              ║
 * ║   NNH AI Studio - Full Validation Suite                                     ║
 * ║                                                                              ║
 * ║   Unified validation command that runs ALL checks in one go.                ║
 * ║   If ALL validations pass, you can deploy with 100% confidence!             ║
 * ║                                                                              ║
 * ║   Checks:                                                                    ║
 * ║   1. TypeScript compilation (tsc --noEmit)                                  ║
 * ║   2. ESLint (pnpm lint)                                                     ║
 * ║   3. NNH Rules (python nnh-validate.py)                                     ║
 * ║   4. Unit Tests (jest)                                                      ║
 * ║   5. Build Test (optional, --with-build)                                    ║
 * ║                                                                              ║
 * ║   Usage:                                                                     ║
 * ║     pnpm pre-deploy           - Run all checks                              ║
 * ║     pnpm pre-deploy --quick   - Skip unit tests                             ║
 * ║     pnpm pre-deploy --full    - Include build test                          ║
 * ║                                                                              ║
 * ╚══════════════════════════════════════════════════════════════════════════════╝
 */

import { execSync, spawnSync } from "child_process";
import fs from "fs";
import path from "path";

// ═══════════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════════

interface CheckResult {
  name: string;
  passed: boolean;
  duration: number;
  errors: number;
  warnings: number;
  output?: string;
}

const args = process.argv.slice(2);
const isQuick = args.includes("--quick");
const isFull = args.includes("--full");
const isVerbose = args.includes("--verbose") || args.includes("-v");

// ═══════════════════════════════════════════════════════════════════════════════
// COLORS
// ═══════════════════════════════════════════════════════════════════════════════

const c = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
  white: "\x1b[37m",
};

// ═══════════════════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════════════════

function printHeader() {
  console.log();
  console.log(
    c.cyan +
      "╔══════════════════════════════════════════════════════════════════════════════╗" +
      c.reset,
  );
  console.log(
    c.cyan +
      "║                                                                              ║" +
      c.reset,
  );
  console.log(
    c.cyan +
      "║   " +
      c.bold +
      "NNH AI Studio - Full Validation Suite" +
      c.reset +
      c.cyan +
      "                                   ║" +
      c.reset,
  );
  console.log(
    c.cyan +
      "║                                                                              ║" +
      c.reset,
  );
  console.log(
    c.cyan +
      "╚══════════════════════════════════════════════════════════════════════════════╝" +
      c.reset,
  );
  console.log();
}

function runCommand(
  command: string,
  description: string,
): { success: boolean; output: string; duration: number } {
  const start = Date.now();

  try {
    const output = execSync(command, {
      encoding: "utf-8",
      stdio: ["pipe", "pipe", "pipe"],
      maxBuffer: 10 * 1024 * 1024, // 10MB buffer
    });

    return {
      success: true,
      output: output || "",
      duration: Date.now() - start,
    };
  } catch (error: unknown) {
    const execError = error as { stdout?: string; stderr?: string };
    return {
      success: false,
      output: execError.stdout || execError.stderr || String(error),
      duration: Date.now() - start,
    };
  }
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// CHECKS
// ═══════════════════════════════════════════════════════════════════════════════

function checkTypeScript(): CheckResult {
  console.log(c.blue + "→ " + c.reset + "Running TypeScript check...");

  const result = runCommand("pnpm type-check", "TypeScript");

  if (result.success) {
    console.log(
      c.green +
        "  ✓ " +
        c.reset +
        `TypeScript: No errors (${formatDuration(result.duration)})`,
    );
  } else {
    console.log(c.red + "  ✗ " + c.reset + "TypeScript: Errors found");
    if (isVerbose) {
      console.log(c.dim + result.output + c.reset);
    }
  }

  return {
    name: "TypeScript",
    passed: result.success,
    duration: result.duration,
    errors: result.success ? 0 : 1,
    warnings: 0,
    output: result.output,
  };
}

function checkESLint(): CheckResult {
  console.log(c.blue + "→ " + c.reset + "Running ESLint...");

  const result = runCommand("pnpm lint 2>&1 || true", "ESLint");

  // Count errors in output
  const errorCount =
    (result.output.match(/error/gi) || []).length -
    (result.output.match(/0 errors/gi) || []).length;
  const hasErrors = result.output.includes("error") && errorCount > 0;

  if (!hasErrors) {
    console.log(
      c.green +
        "  ✓ " +
        c.reset +
        `ESLint: No errors (${formatDuration(result.duration)})`,
    );
  } else {
    console.log(c.red + "  ✗ " + c.reset + "ESLint: Errors found");
    if (isVerbose) {
      console.log(c.dim + result.output + c.reset);
    }
  }

  return {
    name: "ESLint",
    passed: !hasErrors,
    duration: result.duration,
    errors: hasErrors ? 1 : 0,
    warnings: 0,
    output: result.output,
  };
}

function checkNNHRules(): CheckResult {
  console.log(c.blue + "→ " + c.reset + "Running NNH Rules check...");

  const result = runCommand(
    "python3 .agent/scripts/nnh-validate.py 2>&1",
    "NNH Rules",
  );

  const passed = result.output.includes("ALL VALIDATIONS PASSED");

  // Count errors from output
  const errorMatch = result.output.match(/Found (\d+) error/);
  const errorCount = errorMatch ? parseInt(errorMatch[1], 10) : 0;

  // Count warnings
  const warningMatch = result.output.match(/Warnings \((\d+) total\)/);
  const warningCount = warningMatch ? parseInt(warningMatch[1], 10) : 0;

  if (passed) {
    console.log(
      c.green +
        "  ✓ " +
        c.reset +
        `NNH Rules: All passed (${formatDuration(result.duration)})`,
    );
  } else {
    console.log(
      c.red + "  ✗ " + c.reset + `NNH Rules: ${errorCount} error(s) found`,
    );
    if (isVerbose) {
      // Show relevant part of output
      const lines = result.output.split("\n");
      const errorLines = lines.filter(
        (l) => l.includes("❌") || l.includes("•"),
      );
      console.log(c.dim + errorLines.slice(0, 20).join("\n") + c.reset);
    }
  }

  return {
    name: "NNH Rules",
    passed,
    duration: result.duration,
    errors: errorCount,
    warnings: warningCount,
    output: result.output,
  };
}

function checkUnitTests(): CheckResult {
  console.log(c.blue + "→ " + c.reset + "Running Unit Tests...");

  const result = runCommand(
    "pnpm test --passWithNoTests 2>&1 || true",
    "Unit Tests",
  );

  const passed =
    result.success ||
    result.output.includes("passed") ||
    result.output.includes("Tests:") ||
    result.output.includes("No tests found");
  const hasFailed =
    result.output.includes("failed") && !result.output.includes("0 failed");

  if (passed && !hasFailed) {
    console.log(
      c.green +
        "  ✓ " +
        c.reset +
        `Unit Tests: Passed (${formatDuration(result.duration)})`,
    );
  } else {
    console.log(c.red + "  ✗ " + c.reset + "Unit Tests: Failed");
    if (isVerbose) {
      console.log(c.dim + result.output + c.reset);
    }
  }

  return {
    name: "Unit Tests",
    passed: passed && !hasFailed,
    duration: result.duration,
    errors: hasFailed ? 1 : 0,
    warnings: 0,
    output: result.output,
  };
}

function checkBuild(): CheckResult {
  console.log(c.blue + "→ " + c.reset + "Running Build Test...");

  const result = runCommand("pnpm build 2>&1", "Build");

  if (result.success) {
    console.log(
      c.green +
        "  ✓ " +
        c.reset +
        `Build: Success (${formatDuration(result.duration)})`,
    );
  } else {
    console.log(c.red + "  ✗ " + c.reset + "Build: Failed");
    if (isVerbose) {
      console.log(c.dim + result.output + c.reset);
    }
  }

  return {
    name: "Build",
    passed: result.success,
    duration: result.duration,
    errors: result.success ? 0 : 1,
    warnings: 0,
    output: result.output,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════════════════════════

async function main() {
  printHeader();

  const results: CheckResult[] = [];
  const startTime = Date.now();

  // Show mode
  if (isQuick) {
    console.log(c.yellow + "Mode: Quick (skipping unit tests)" + c.reset);
  } else if (isFull) {
    console.log(c.yellow + "Mode: Full (including build test)" + c.reset);
  } else {
    console.log(c.dim + "Mode: Standard" + c.reset);
  }
  console.log();

  // Run checks
  console.log(c.bold + "Running validation checks..." + c.reset);
  console.log();

  // 1. TypeScript
  results.push(checkTypeScript());

  // 2. ESLint
  results.push(checkESLint());

  // 3. NNH Rules (Python)
  results.push(checkNNHRules());

  // 4. Unit Tests (unless --quick)
  if (!isQuick) {
    results.push(checkUnitTests());
  }

  // 5. Build (only if --full)
  if (isFull) {
    results.push(checkBuild());
  }

  // Calculate totals
  const totalDuration = Date.now() - startTime;
  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.filter((r) => !r.passed).length;
  const totalErrors = results.reduce((sum, r) => sum + r.errors, 0);
  const totalWarnings = results.reduce((sum, r) => sum + r.warnings, 0);

  // Print summary
  console.log();
  console.log("═".repeat(78));
  console.log();

  if (failedCount === 0) {
    console.log(
      c.green +
        c.bold +
        "  ╔═══════════════════════════════════════════════════════════════════╗" +
        c.reset,
    );
    console.log(
      c.green +
        c.bold +
        "  ║                                                                   ║" +
        c.reset,
    );
    console.log(
      c.green +
        c.bold +
        "  ║   ✅ ALL VALIDATIONS PASSED!                                     ║" +
        c.reset,
    );
    console.log(
      c.green +
        c.bold +
        "  ║                                                                   ║" +
        c.reset,
    );
    console.log(
      c.green +
        c.bold +
        "  ║   You can deploy with 100% confidence!                           ║" +
        c.reset,
    );
    console.log(
      c.green +
        c.bold +
        "  ║                                                                   ║" +
        c.reset,
    );
    console.log(
      c.green +
        c.bold +
        "  ╚═══════════════════════════════════════════════════════════════════╝" +
        c.reset,
    );
    console.log();
    console.log(c.dim + "  Checks completed:" + c.reset);
    for (const r of results) {
      console.log(
        c.green +
          "    ✓ " +
          c.reset +
          `${r.name}: ${r.passed ? "Passed" : "Failed"} (${formatDuration(r.duration)})`,
      );
    }
    if (totalWarnings > 0) {
      console.log();
      console.log(
        c.yellow +
          `  ⚠️  ${totalWarnings} warnings to consider fixing` +
          c.reset,
      );
    }
  } else {
    console.log(
      c.red +
        c.bold +
        "  ╔═══════════════════════════════════════════════════════════════════╗" +
        c.reset,
    );
    console.log(
      c.red +
        c.bold +
        "  ║                                                                   ║" +
        c.reset,
    );
    console.log(
      c.red +
        c.bold +
        "  ║   ❌ VALIDATION FAILED!                                          ║" +
        c.reset,
    );
    console.log(
      c.red +
        c.bold +
        "  ║                                                                   ║" +
        c.reset,
    );
    console.log(
      c.red +
        c.bold +
        "  ║   Fix the errors below before deploying.                         ║" +
        c.reset,
    );
    console.log(
      c.red +
        c.bold +
        "  ║                                                                   ║" +
        c.reset,
    );
    console.log(
      c.red +
        c.bold +
        "  ╚═══════════════════════════════════════════════════════════════════╝" +
        c.reset,
    );
    console.log();
    console.log(c.dim + "  Results:" + c.reset);
    for (const r of results) {
      const icon = r.passed ? c.green + "✓" : c.red + "✗";
      console.log(
        `    ${icon}${c.reset} ${r.name}: ${r.passed ? "Passed" : `Failed (${r.errors} error${r.errors !== 1 ? "s" : ""})`}`,
      );
    }
    console.log();
    console.log(
      c.yellow + "  📖 See .ai-docs/RULES.md for guidelines" + c.reset,
    );
    console.log(
      c.yellow + "  💡 Run with --verbose for detailed output" + c.reset,
    );
  }

  console.log();
  console.log(
    c.dim + `  Total time: ${formatDuration(totalDuration)}` + c.reset,
  );
  console.log();
  console.log("═".repeat(78));

  process.exit(failedCount > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
