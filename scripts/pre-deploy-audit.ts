#!/usr/bin/env tsx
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
import { logError } from '@/lib/logger/newrelic';

const args = process.argv.slice(2);
const ALLOWED_FLAGS = ["--fix", "--level-moderate", "--level-high"];
const unknownFlags = args.filter(
  (arg) => arg.startsWith("--") && !ALLOWED_FLAGS.includes(arg),
);
if (unknownFlags.length > 0) {
  logError(
    `[pre-deploy-audit] Unknown flag(s): ${unknownFlags.join(", ")}`,
  );
  logError(`Allowed flags: ${ALLOWED_FLAGS.join(", ")}`);
  process.exit(1);
}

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
    logError("[pre-deploy-audit] pnpm audit failed:", {
      message: result.error.message,
      code: result.error.code,
    });
    process.exit(1);
  }
  process.exit(result.status ?? 0);
} catch (err) {
  logError("[pre-deploy-audit] pnpm audit failed:", {
    message: err instanceof Error ? err.message : String(err),
    status:
      err && typeof err === "object" && "status" in err
        ? (err as { status?: number }).status
        : undefined,
    signal:
      err && typeof err === "object" && "signal" in err
        ? (err as { signal?: string }).signal
        : undefined,
  });
  const exitCode =
    err && typeof err === "object" && "status" in err
      ? typeof (err as { status?: number }).status === "number"
        ? (err as { status?: number }).status
        : 1
      : 1;
  process.exit(exitCode);
}
