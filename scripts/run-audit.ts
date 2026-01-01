// scripts/run-audit.ts - Estimate code audit issues after fixes
import { promises as fs } from "fs";
import path from "path";

const projectRoot = process.cwd();

const ignoreDirs = [
  "node_modules", ".next", ".git", "dist", "build", ".turbo", "coverage", ".vercel",
];

async function getAllFiles(dir: string, extensions: string[]): Promise<string[]> {
  const files: string[] = [];

  async function scan(currentDir: string) {
    try {
      const entries = await fs.readdir(currentDir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(currentDir, entry.name);
        if (entry.isDirectory()) {
          if (!ignoreDirs.includes(entry.name) && !entry.name.startsWith(".")) {
            await scan(fullPath);
          }
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name);
          if (extensions.includes(ext)) {
            files.push(fullPath);
          }
        }
      }
    } catch {
      // Skip directories we can't read
    }
  }

  await scan(dir);
  return files;
}

async function runAudit() {
  const files = await getAllFiles(projectRoot, [".ts", ".tsx", ".js", ".jsx"]);

  console.log("Files to scan:", files.length);
  console.log("\nEstimating issues after fixes...\n");

  const issues: { severity: string; title: string; file: string }[] = [];

  for (const file of files) {
    try {
      const content = await fs.readFile(file, "utf-8");
      const relativePath = path.relative(projectRoot, file);
      const lines = content.split("\n");

      // Skip scripts directory
      if (relativePath.startsWith("scripts/")) continue;

      // Skip audit files for dangerous patterns
      const isAuditFile = relativePath.includes("code-audit") ||
                          relativePath.includes("audit.ts") ||
                          relativePath.includes("test.ts");

      // === CHECKS THAT STILL APPLY ===

      // 1. Large files (>500 lines) - still flagged
      if (lines.length > 500) {
        issues.push({ severity: "medium", title: "Large File", file: relativePath });
      }

      // 2. Console.log (but skip prefixed ones like [Module])
      if (!isAuditFile) {
        const consoleLogs = content.match(/console\.log\s*\(/g) || [];
        for (const _ of consoleLogs) {
          // Simplified - in real code we check for prefixes
          issues.push({ severity: "low", title: "Console.log", file: relativePath });
        }
      }

      // 3. dangerouslySetInnerHTML (skip audit files)
      if (!isAuditFile && content.includes("dangerouslySetInnerHTML")) {
        issues.push({ severity: "high", title: "dangerouslySetInnerHTML", file: relativePath });
      }

      // 4. eval() (skip audit files)
      if (!isAuditFile && content.match(/[^a-zA-Z]eval\s*\(/)) {
        issues.push({ severity: "critical", title: "eval() usage", file: relativePath });
      }

      // 5. Empty catch blocks
      const emptyCatch = content.match(/catch\s*\([^)]*\)\s*{\s*}/g) || [];
      for (const _ of emptyCatch) {
        issues.push({ severity: "medium", title: "Empty catch block", file: relativePath });
      }

      // 6. @ts-ignore without explanation
      if (!isAuditFile) {
        const tsIgnore = content.match(/@ts-ignore(?!\s+\S)/g) || [];
        for (const _ of tsIgnore) {
          issues.push({ severity: "medium", title: "@ts-ignore", file: relativePath });
        }
      }

      // 7. API routes without auth (only if no auth check)
      // Only check actual Next.js API routes (app/api/*/route.ts)
      if (relativePath.includes("app/api/") && relativePath.endsWith("route.ts")) {
        const hasAuth = content.includes("getUser") ||
                        content.includes("auth") ||
                        content.includes("session") ||
                        content.includes("OWNER_EMAIL") ||
                        content.includes("createClient");

        const isIntentionallyPublic = content.toLowerCase().includes("public") ||
                                      content.includes('"public"') ||
                                      relativePath.includes("webhook") ||
                                      relativePath.includes("health") ||
                                      relativePath.includes("status") ||
                                      relativePath.includes("inngest") ||
                                      relativePath.includes("places") ||
                                      relativePath.includes("categories");

        if (!hasAuth && !isIntentionallyPublic) {
          issues.push({ severity: "critical", title: "API without auth", file: relativePath });
        }
      }

    } catch {
      // Skip
    }
  }

  // Count by severity
  const bySeverity = {
    critical: issues.filter(i => i.severity === "critical").length,
    high: issues.filter(i => i.severity === "high").length,
    medium: issues.filter(i => i.severity === "medium").length,
    low: issues.filter(i => i.severity === "low").length,
  };

  // Count by title
  const byTitle: Record<string, number> = {};
  for (const issue of issues) {
    byTitle[issue.title] = (byTitle[issue.title] || 0) + 1;
  }

  console.log("=".repeat(60));
  console.log("ESTIMATED ISSUES AFTER FIXES");
  console.log("=".repeat(60));
  console.log();
  console.log("By Severity:");
  console.log(`  Critical: ${bySeverity.critical}`);
  console.log(`  High: ${bySeverity.high}`);
  console.log(`  Medium: ${bySeverity.medium}`);
  console.log(`  Low: ${bySeverity.low}`);
  console.log(`  TOTAL: ${issues.length}`);
  console.log();
  console.log("By Type:");
  for (const [title, count] of Object.entries(byTitle).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${title}: ${count}`);
  }
  console.log();
  console.log("=".repeat(60));

  // Estimate score
  let score = 100;
  score -= bySeverity.critical * 15;
  score -= bySeverity.high * 8;
  score -= bySeverity.medium * 3;
  score -= bySeverity.low * 1;
  score = Math.max(0, score);

  console.log(`ESTIMATED SCORE: ${score}/100`);
  console.log("=".repeat(60));
}

runAudit().catch(console.error);
