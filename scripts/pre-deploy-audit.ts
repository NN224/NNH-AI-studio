#!/usr/bin/env npx tsx
/**
 * Pre-deploy audit: runs pnpm audit for dependency vulnerabilities.
 * Used by check-all and audit:* scripts.
 *
 * Usage:
 *   tsx scripts/pre-deploy-audit.ts        # default audit
 *   tsx scripts/pre-deploy-audit.ts --fix # apply fixes via overrides
 *   tsx scripts/pre-deploy-audit.ts --verbose
 *   tsx scripts/pre-deploy-audit.ts --quick
 */

import { execSync } from "node:child_process";

const args = process.argv.slice(2);
const fix = args.includes("--fix");
const verbose = args.includes("--verbose");
const quick = args.includes("--quick");

const cmd = ["pnpm", "audit"];
if (fix) cmd.push("--fix");
if (verbose) cmd.push("--audit-level", "moderate"); // or keep default and just add stderr
if (quick) cmd.push("--audit-level", "high"); // only high/critical for quick run

try {
  execSync(cmd.join(" "), { stdio: "inherit", cwd: process.cwd() });
  process.exit(0);
} catch {
  process.exit(1);
}
