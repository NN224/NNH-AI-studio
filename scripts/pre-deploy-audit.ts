#!/usr/bin/env npx tsx
/**
 * Pre-deploy audit: runs pnpm audit for dependency vulnerabilities.
 * Used by check-all and audit:* scripts.
 *
 * Usage:
 *   tsx scripts/pre-deploy-audit.ts           # default audit
 *   tsx scripts/pre-deploy-audit.ts --fix     # apply fixes via overrides
 *   tsx scripts/pre-deploy-audit.ts --level-moderate  # only moderate and above
 *   tsx scripts/pre-deploy-audit.ts --level-high      # only high/critical (quick run)
 */

import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const fix = args.includes("--fix");
const levelModerate = args.includes("--level-moderate");
const levelHigh = args.includes("--level-high");

const cmd = ["pnpm", "audit"];
if (fix) cmd.push("--fix");
if (levelHigh) {
  cmd.push("--audit-level", "high");
} else if (levelModerate) {
  cmd.push("--audit-level", "moderate");
}

try {
  const result = spawnSync(cmd[0], cmd.slice(1), {
    stdio: "inherit",
    cwd: process.cwd(),
  });
  if (result.error) {
    console.error("[pre-deploy-audit] pnpm audit failed:", {
      message: result.error.message,
      code: result.error.code,
    });
    process.exit(1);
  }
  process.exit(result.status ?? 0);
} catch (err) {
  const error = err as { status?: number; message?: string; signal?: string };
  console.error("[pre-deploy-audit] pnpm audit failed:", {
    message: error.message,
    status: error.status,
    signal: error.signal,
  });
  process.exit(typeof error.status === "number" ? error.status : 1);
}
