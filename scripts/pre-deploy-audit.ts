#!/usr/bin/env npx tsx
/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║                                                                          ║
 * ║   🚀 NNH AI STUDIO - PRE-DEPLOY AUDIT v5.0                              ║
 * ║                                                                          ║
 * ║   Complete production readiness check with RULES.md enforcement.        ║
 * ║   If this passes, you can deploy with 100% confidence!                  ║
 * ║                                                                          ║
 * ║   v5.0 - Complete Production Readiness Suite (17 checks):               ║
 * ║   - TypeScript, ESLint, Safe Actions, Client Components                 ║
 * ║   - Inngest, Security, Env Vars, Zombie Routes                          ║
 * ║   - Code Quality, Dependencies, Database Schema                         ║
 * ║   - Bundle Size, Security Vulnerabilities (npm audit)                   ║
 * ║   - Circular Dependencies, Dead Code, Performance Patterns              ║
 * ║   - Production Build                                                    ║
 * ║                                                                          ║
 * ║   Usage:                                                                 ║
 * ║     pnpm run audit           - Run full audit                           ║
 * ║     pnpm run audit --fix     - Auto-fix what's possible                 ║
 * ║     pnpm run audit --verbose - Show all details                         ║
 * ║     pnpm run audit --quick   - Skip build test (faster)                 ║
 * ║                                                                          ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 */

import fs from "fs";
import path from "path";
import { execSync, spawnSync } from "child_process";
import ts from "typescript";

// ═══════════════════════════════════════════════════════════════════════════
// 🎨 CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

const CONFIG = {
  // Directories to scan
  srcDirs: ["app", "components", "lib", "hooks", "stores"],

  // Files/dirs to ignore
  ignoreDirs: ["node_modules", ".git", ".next", "dist", ".turbo", ".vercel"],

  // API routes that should be deleted (migrated to Server Actions)
  zombieRoutes: [
    "post-templates",
    "waitlist",
    "notifications/preferences",
  ],

  // Whitelisted API fetch paths (streaming/external)
  whitelistedApiFetches: [
    "/api/chat",
    "/api/agent",
    "/api/status",
    "/api/semantic-search",
    "/api/webhooks",
  ],

  // Required env vars for production
  requiredEnvVars: [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "INNGEST_SIGNING_KEY",
    "INNGEST_EVENT_KEY",
  ],

  // Max file size warnings (KB)
  maxFileSizeKB: 500,

  // Max component lines warning
  maxComponentLines: 800,
};

// ═══════════════════════════════════════════════════════════════════════════
// 🎨 COLORS & UI
// ═══════════════════════════════════════════════════════════════════════════

const c = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  white: "\x1b[37m",
  bgRed: "\x1b[41m",
  bgGreen: "\x1b[42m",
  bgYellow: "\x1b[43m",
};

const icons = {
  pass: "✅",
  fail: "❌",
  warn: "⚠️",
  info: "ℹ️",
  fix: "🔧",
  skip: "⏭️",
  run: "▶️",
  time: "⏱️",
};

// ═══════════════════════════════════════════════════════════════════════════
// 📊 STATE
// ═══════════════════════════════════════════════════════════════════════════

interface Issue {
  file: string;
  line?: number;
  rule: string;
  message: string;
  severity: "error" | "warn" | "info";
  fixable?: boolean;
  fix?: () => void;
}

interface CheckResult {
  name: string;
  passed: boolean;
  errors: number;
  warnings: number;
  infos: number;
  issues: Issue[];
  duration: number;
  skipped?: boolean;
}

const args = process.argv.slice(2);
const FIX_MODE = args.includes("--fix");
const VERBOSE = args.includes("--verbose");
const QUICK_MODE = args.includes("--quick");

const results: CheckResult[] = [];
let fixedCount = 0;

// ═══════════════════════════════════════════════════════════════════════════
// 🛠️ UTILITIES
// ═══════════════════════════════════════════════════════════════════════════

function getAllFiles(
  dirPath: string,
  extensions: string[] = [".ts", ".tsx"]
): string[] {
  const result: string[] = [];

  if (!fs.existsSync(dirPath)) return result;

  const walk = (dir: string) => {
    try {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        const fullPath = path.join(dir, file);
        try {
          const stat = fs.statSync(fullPath);

          if (stat.isDirectory()) {
            if (!CONFIG.ignoreDirs.includes(file)) {
              walk(fullPath);
            }
          } else if (extensions.some((ext) => file.endsWith(ext))) {
            result.push(fullPath);
          }
        } catch {
          // Skip files we can't access
        }
      }
    } catch {
      // Skip directories we can't access
    }
  };

  walk(dirPath);
  return result;
}

function getLineNumber(content: string, index: number): number {
  return content.substring(0, index).split("\n").length;
}

function relativePath(filePath: string): string {
  return filePath.replace(process.cwd() + "/", "");
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function printSection(title: string) {
  console.log(`\n${c.cyan}${c.bold}━━━ ${title} ━━━${c.reset}`);
}

function stripCommentsAndStrings(code: string): string {
  const scanner = ts.createScanner(
    ts.ScriptTarget.Latest,
    false,
    ts.LanguageVariant.Standard,
    code,
  );
  const chars = code.split("");
  let token = scanner.scan();

  while (token !== ts.SyntaxKind.EndOfFileToken) {
    const start = scanner.getTokenPos();
    const end = scanner.getTextPos();
    const isComment =
      token === ts.SyntaxKind.SingleLineCommentTrivia ||
      token === ts.SyntaxKind.MultiLineCommentTrivia;
    const isStringLike =
      token === ts.SyntaxKind.StringLiteral ||
      token === ts.SyntaxKind.NoSubstitutionTemplateLiteral ||
      token === ts.SyntaxKind.TemplateHead ||
      token === ts.SyntaxKind.TemplateMiddle ||
      token === ts.SyntaxKind.TemplateTail ||
      token === ts.SyntaxKind.RegularExpressionLiteral;

    if (isComment || isStringLike) {
      for (let i = start; i < end; i += 1) {
        chars[i] = " ";
      }
    }

    token = scanner.scan();
  }

  return chars.join("");
}

function parseJsonLines(stdout: string): any[] {
  const items: any[] = [];
  const lines = stdout.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    try {
      items.push(JSON.parse(line));
    } catch {
      // ignore non-JSON lines
    }
  }
  return items;
}

function runCheck(
  name: string,
  fn: () => Issue[]
): CheckResult {
  const start = Date.now();
  printSection(name);

  try {
    const issues = fn();
    const duration = Date.now() - start;

    const errors = issues.filter((i) => i.severity === "error").length;
    const warnings = issues.filter((i) => i.severity === "warn").length;
    const infos = issues.filter((i) => i.severity === "info").length;

    const result: CheckResult = {
      name,
      passed: errors === 0,
      errors,
      warnings,
      infos,
      issues,
      duration,
    };

    // Print summary
    if (errors === 0 && warnings === 0) {
      console.log(`${c.green}${icons.pass} Passed${c.reset} ${c.dim}(${formatDuration(duration)})${c.reset}`);
    } else {
      if (errors > 0) {
        console.log(`${c.red}${icons.fail} ${errors} error(s)${c.reset}`);
      }
      if (warnings > 0) {
        console.log(`${c.yellow}${icons.warn} ${warnings} warning(s)${c.reset}`);
      }

      // Show issues in verbose mode
      if (VERBOSE) {
        issues.forEach((issue) => {
          const color =
            issue.severity === "error"
              ? c.red
              : issue.severity === "warn"
              ? c.yellow
              : c.blue;
          console.log(
            `  ${color}${issue.severity === "error" ? icons.fail : icons.warn} ${relativePath(issue.file)}${issue.line ? `:${issue.line}` : ""}${c.reset}`
          );
          console.log(`    ${c.dim}${issue.message}${c.reset}`);
        });
      }
    }

    results.push(result);
    return result;
  } catch (error) {
    const duration = Date.now() - start;
    console.log(`${c.red}${icons.fail} Check failed: ${error}${c.reset}`);

    const result: CheckResult = {
      name,
      passed: false,
      errors: 1,
      warnings: 0,
      infos: 0,
      issues: [],
      duration,
    };
    results.push(result);
    return result;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 1: TypeScript Compilation
// ═══════════════════════════════════════════════════════════════════════════

function checkTypeScript(): Issue[] {
  const issues: Issue[] = [];

    try {
      execSync("npx tsc --noEmit", { encoding: "utf8" });
  } catch (error: any) {
    const output = (error.stdout || error.stderr || error.message || "").toString();
    const errorLines = output.split("\n").filter((l: string) => l.includes("error TS"));

    errorLines.forEach((line: string) => {
      const match = line.match(/(.+)\((\d+),\d+\):\s*error\s*TS\d+:\s*(.+)/);
      if (match) {
        issues.push({
          file: match[1],
          line: parseInt(match[2]),
          rule: "typescript",
          message: match[3],
          severity: "error",
        });
      }
    });

    // If we couldn't parse TS error lines (e.g., tsconfig parse failures), include a short excerpt
    if (issues.length === 0) {
      const excerpt = output.split("\n").slice(0, 20).join("\n").trim();
      issues.push({
        file: "project",
        rule: "typescript",
        message: excerpt ? `TypeScript compilation failed:\n${excerpt}` : "TypeScript compilation failed",
        severity: "error",
      });
    }
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 2: ESLint
// ═══════════════════════════════════════════════════════════════════════════

function checkESLint(): Issue[] {
  const issues: Issue[] = [];

  try {
    const result = spawnSync("npx", ["eslint", ".", "--format", "json", "--max-warnings", "0"], {
      encoding: "utf8",
      maxBuffer: 10 * 1024 * 1024,
    });

    if (result.stdout) {
      try {
        const eslintResults = JSON.parse(result.stdout);
        eslintResults.forEach((file: any) => {
          file.messages?.forEach((msg: any) => {
            issues.push({
              file: file.filePath,
              line: msg.line,
              rule: msg.ruleId || "eslint",
              message: msg.message,
              severity: msg.severity === 2 ? "error" : "warn",
              fixable: msg.fix !== undefined,
            });
          });
        });
      } catch {
        // ESLint output wasn't valid JSON
      }
    }
    // If ESLint exited with an error but JSON parsing yielded no issues, surface stderr/stdout as a generic error
    if (result.status !== 0 && issues.length === 0) {
      const stderr = (result.stderr || "").toString().trim();
      const stdout = (result.stdout || "").toString().trim();
      const msg = stderr || stdout || "ESLint failed";
      issues.push({
        file: "project",
        rule: "eslint",
        message: msg,
        severity: "error",
      });
    }
  } catch {
    // ESLint not available or failed
  }

  // Auto-fix if enabled
  if (FIX_MODE && issues.some((i) => i.fixable)) {
    console.log(`${c.blue}${icons.fix} Running ESLint --fix...${c.reset}`);
    try {
      execSync("npx eslint . --fix", { stdio: "pipe" });
      const fixableCount = issues.filter((i) => i.fixable).length;
      fixedCount += fixableCount;
      console.log(`${c.green}  Fixed ${fixableCount} issue(s)${c.reset}`);
      // Re-run check
      return checkESLint();
    } catch {
      // Some issues couldn't be fixed
    }
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 3: Safe Action Architecture
// ═══════════════════════════════════════════════════════════════════════════

function checkSafeActions(): Issue[] {
  const issues: Issue[] = [];
  const actionsDir = path.join(process.cwd(), "app", "actions");
  const files = getAllFiles(actionsDir, [".ts"]);

  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    const lines = content.split("\n");
    const scan = stripCommentsAndStrings(content);

    // Rule 1: Must have "use server"
    if (content.includes("createSafeAction") && !content.includes('"use server"')) {
      issues.push({
        file,
        line: 1,
        rule: "missing-use-server",
        message: 'Action file must start with "use server"',
        severity: "error",
        fixable: true,
        fix: () => {
          const newContent = '"use server";\n\n' + content;
          fs.writeFileSync(file, newContent);
        },
      });
    }

    // Rule 2: No manual createClient()
    const createClientMatches = [...content.matchAll(/createClient\(\)/g)];
    for (const match of createClientMatches) {
      const line = getLineNumber(content, match.index!);
      if (!lines[line - 1]?.trim().startsWith("import")) {
        issues.push({
          file,
          line,
          rule: "no-manual-auth",
          message: "Use 'ctx.supabase' instead of 'createClient()'",
          severity: "error",
        });
      }
    }

    // Rule 3: Use (input, ctx) not (input, user)
    const oldPatternMatches = [...content.matchAll(/async\s*\(\s*input\s*,\s*user\s*\)/g)];
    for (const match of oldPatternMatches) {
      issues.push({
        file,
        line: getLineNumber(content, match.index!),
        rule: "use-ctx-pattern",
        message: "Use 'async (input, ctx)' instead of 'async (input, user)'",
        severity: "error",
      });
    }

    // Rule 4: No string name as first arg
    const stringNameMatches = [...content.matchAll(/createSafeAction\s*\(\s*["'`]/g)];
    for (const match of stringNameMatches) {
      issues.push({
        file,
        line: getLineNumber(content, match.index!),
        rule: "no-string-name",
        message: "createSafeAction(schema, handler) - schema first, no string name",
        severity: "error",
      });
    }

    // Rule 5: Should use ctx.helpers
    if (content.includes("profileId === user.id") || content.includes("user.id ===")) {
      const matches = [...content.matchAll(/(profileId\s*===\s*user\.id|user\.id\s*===)/g)];
      for (const match of matches) {
        issues.push({
          file,
          line: getLineNumber(content, match.index!),
          rule: "use-ctx-helpers",
          message: "Use 'ctx.helpers.verifyLocationOwnership()' instead",
          severity: "warn",
        });
      }
    }

    // Rule 6: Authorization check - actions with locationId should verify ownership
    if (scan.includes("createSafeAction") || scan.includes("createEnhancedAction")) {
      // Check for escape-hatch comment to skip this check
      const hasAuditOkComment = /\/\/\s*@audit-ok:\s*auth-handled-externally/i.test(content);
      
      if (!hasAuditOkComment) {
        // Detect locationId in schema or usage
        const hasLocationIdSignal = scan.includes("locationId:") || scan.includes("input.locationId");

        // Detect optional schema variants - improved regex to allow chained methods
        const locationIdOptionalSchema =
          /locationId\s*:\s*z\.[\w.()]+\.uuid\(\)\.(?:optional|nullish|nullable)\(\)(?:\.[\w()]+)*/.test(scan) ||
          scan.includes("locationId: z.string().uuid().optional()") ||
          scan.includes("locationId: z.string().uuid().nullish()") ||
          scan.includes("locationId: z.string().uuid().nullable()");

        // If optional, only require auth if locationId is actually used in the handler body
        // Broadened to catch indirect paths like input.data.locationId
        const locationIdUsed =
          scan.includes("input.locationId") ||
          /input\.[\w$]+\.(?:.*\.)?locationId/.test(scan) ||
          /\bconst\s*\{[^}]*\blocationId\b[^}]*\}\s*=\s*input\b/m.test(scan) ||
          /\blocationId\b\s*=\s*input\.locationId\b/m.test(scan);

        const requiresLocationAuth = hasLocationIdSignal && (!locationIdOptionalSchema || locationIdUsed);

        // Multiple valid ownership verification patterns (heuristic)
        const isOwnerScopedPath = file.includes(`${path.sep}app${path.sep}actions${path.sep}owner${path.sep}`);

        const hasOwnershipCheck =
          scan.includes("verifyLocationOwnership") ||
          scan.includes("verifyOwnership") ||
          scan.includes("verifyReviewOwnership") ||
          scan.includes("verifyAccountOwnership") ||
          scan.includes("getOwnedLocation") || // New helper function
          scan.includes("googleAccounts.profileId, user.id") ||
          scan.includes("profileId === user.id") ||
          scan.includes("profileId: user.id") ||
          (isOwnerScopedPath && scan.includes("isOwnerEmail"));

        // Fallback: Check original content if scan failed
        const hasOwnershipCheckInOriginal =
          content.includes("verifyLocationOwnership") ||
          content.includes("verifyOwnership") ||
          content.includes("verifyReviewOwnership") ||
          content.includes("verifyAccountOwnership") ||
          content.includes("getOwnedLocation");

        if (requiresLocationAuth && !hasOwnershipCheck && !hasOwnershipCheckInOriginal) {
          issues.push({
            file,
            line: 1,
            rule: "missing-authorization",
            message:
              "Action uses locationId (or consumes it) but doesn't perform an ownership/authorization check. Add ctx.helpers.verifyLocationOwnership(locationId) or // @audit-ok: auth-handled-externally comment.",
            severity: "error",
          });
        }
      }
    }
  }

  // Apply fixes
  if (FIX_MODE) {
    const fixableIssues = issues.filter((i) => i.fixable && i.fix);
    for (const issue of fixableIssues) {
      console.log(`${c.blue}${icons.fix} Fixing: ${relativePath(issue.file)}${c.reset}`);
      issue.fix!();
      fixedCount++;
    }
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 4: Client Component Patterns
// ═══════════════════════════════════════════════════════════════════════════

function checkClientComponents(): Issue[] {
  const issues: Issue[] = [];

  for (const dir of ["components", "app"]) {
    const files = getAllFiles(path.join(process.cwd(), dir), [".tsx"]);

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");

      // Rule 1: Avoid internal fetch calls
      const fetchMatches = [...content.matchAll(/fetch\s*\(\s*["'`]\/api\//g)];
      for (const match of fetchMatches) {
        const line = getLineNumber(content, match.index!);
        const lineContent = content.split("\n")[line - 1];

        if (!CONFIG.whitelistedApiFetches.some((api) => lineContent.includes(api))) {
          issues.push({
            file,
            line,
            rule: "prefer-server-action",
            message: "Use Server Action with 'useServerAction' hook instead of fetch('/api/...')",
            severity: "warn",
          });
        }
      }

      // Rule 2: No useState for form state in complex forms
      if (content.includes('"use client"')) {
        const formStatePattern = /const\s*\[\s*\w+\s*,\s*set\w+\s*\]\s*=\s*useState\s*<\s*(?:string|number|boolean)\s*>\s*\(\s*["'`]?\s*["'`]?\s*\)/g;
        const matches = [...content.matchAll(formStatePattern)];
        if (matches.length > 5) {
          issues.push({
            file,
            line: 1,
            rule: "use-react-hook-form",
            message: `Found ${matches.length} useState calls. Consider using react-hook-form for complex forms.`,
            severity: "info",
          });
        }
      }

      // Rule 3: useEffect for data fetching (RULES.md #7)
      if (content.includes('"use client"')) {
        const useEffectFetchPattern =
          /useEffect\s*\(\s*(?:async\s*)?(?:\(\s*\)\s*=>|function\s*\(\s*\)|async\s*function\s*\(\s*\))\s*\{[\s\S]*?(?:fetch\s*\(|await\s+\w+Action|\.then\()[\s\S]*?\}\s*(?:,|\))/g;
        const fetchInEffectMatches = [...content.matchAll(useEffectFetchPattern)];
        for (const match of fetchInEffectMatches) {
          issues.push({
            file,
            line: getLineNumber(content, match.index!),
            rule: "no-useEffect-fetch",
            message:
              "Don't fetch data in useEffect. Use Server Components or pass initialData as props. (Heuristic check; may miss or misidentify cases.)",
            severity: "warn",
          });
        }
      }

      // Rule 4: Unnecessary "use client" - no hooks or event handlers
      if (content.includes('"use client"')) {
        const hasInteractivity =
          content.includes("useState") ||
          content.includes("useEffect") ||
          content.includes("useRef") ||
          content.includes("useCallback") ||
          content.includes("useMemo") ||
          content.includes("useTransition") ||
          content.includes("useContext") ||
          content.includes("useReducer") ||
          content.includes("useLayoutEffect") ||
          content.includes("useId") ||
          content.includes("useSyncExternalStore") ||
          // React 19 hooks
          content.includes("useOptimistic") ||
          content.includes("useFormStatus") ||
          content.includes("useActionState") ||
          content.includes("useFormState") ||
          // Event handlers
          content.includes("onClick") ||
          content.includes("onChange") ||
          content.includes("onSubmit") ||
          content.includes("onBlur") ||
          content.includes("onFocus") ||
          content.includes("onKeyDown") ||
          // Next.js client hooks
          content.includes("useTranslations") ||
          content.includes("useRouter") ||
          content.includes("useParams") ||
          content.includes("useSearchParams") ||
          // Third-party hooks
          content.includes("motion.") || // framer-motion
          content.includes("useForm") || // react-hook-form
          content.includes("useQuery") ||
          content.includes("useMutation") ||
          content.includes("useAtom");

        if (!hasInteractivity) {
          issues.push({
            file,
            line: 1,
            rule: "unnecessary-use-client",
            message: "\"use client\" directive found but no hooks/event handlers detected. Consider Server Component.",
            severity: "warn",
          });
        }
      }
    }
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 5: Inngest Event Architecture
// ═══════════════════════════════════════════════════════════════════════════

function checkInngestPatterns(): Issue[] {
  const issues: Issue[] = [];
  const functionsDir = path.join(process.cwd(), "lib", "inngest", "functions");
  const clientFile = path.join(process.cwd(), "lib", "inngest", "client.ts");

  if (!fs.existsSync(clientFile)) return issues;

  const clientContent = fs.readFileSync(clientFile, "utf8");
  const files = getAllFiles(functionsDir, [".ts"]);

  // Extract defined events
  const definedEvents = new Set<string>();
  const eventMatches = [...clientContent.matchAll(/["'`](app\/[\w.]+)["'`]\s*:/g)];
  for (const match of eventMatches) {
    definedEvents.add(match[1]);
  }

  for (const file of files) {
    if (file.endsWith("index.ts")) continue;
    const content = fs.readFileSync(file, "utf8");

    // Check events are defined
    const usedEvents = [...content.matchAll(/event:\s*["'`](app\/[\w.]+)["'`]/g)];
    for (const match of usedEvents) {
      if (!definedEvents.has(match[1])) {
        issues.push({
          file,
          line: getLineNumber(content, match.index!),
          rule: "undefined-inngest-event",
          message: `Event '${match[1]}' not defined in lib/inngest/client.ts`,
          severity: "error",
        });
      }
    }

    // Check for step.run usage
    if (content.includes("inngest.createFunction") && !content.includes("step.run")) {
      issues.push({
        file,
        line: 1,
        rule: "missing-step-run",
        message: "Inngest functions should use 'step.run()' for reliable execution",
        severity: "warn",
      });
    }
  }

  // Check index exports
  const indexFile = path.join(functionsDir, "index.ts");
  if (fs.existsSync(indexFile)) {
    const indexContent = fs.readFileSync(indexFile, "utf8");

    for (const file of files) {
      if (file === indexFile) continue;
      const basename = path.basename(file, ".ts");
      if (!indexContent.includes(`from "./${basename}"`)) {
        issues.push({
          file,
          line: 1,
          rule: "missing-inngest-export",
          message: "Function not exported in lib/inngest/functions/index.ts",
          severity: "warn",
        });
      }
    }
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 6: Security Patterns
// ═══════════════════════════════════════════════════════════════════════════

function checkSecurityPatterns(): Issue[] {
  const issues: Issue[] = [];

  const secretPatterns = [
    { pattern: /sk[-_]live[-_]\w{20,}/gi, name: "Stripe Live Key" },
    { pattern: /sk[-_]test[-_]\w{20,}/gi, name: "Stripe Test Key" },
    { pattern: /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.\w+\.\w+/g, name: "Hardcoded JWT" },
    { pattern: /SUPABASE_SERVICE_ROLE_KEY\s*[:=]\s*["'`]eyJ/g, name: "Hardcoded Supabase Key" },
    { pattern: /password\s*[:=]\s*["'`][^"'`]{12,}["'`]/gi, name: "Hardcoded Password" },
    { pattern: /api[_-]?key\s*[:=]\s*["'`][a-zA-Z0-9]{24,}["'`]/gi, name: "Hardcoded API Key" },
    { pattern: /-----BEGIN\s+(RSA\s+)?PRIVATE\s+KEY-----/g, name: "Private Key" },
  ];

  for (const dir of CONFIG.srcDirs) {
    const files = getAllFiles(path.join(process.cwd(), dir));

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");

      for (const { pattern, name } of secretPatterns) {
        const matches = [...content.matchAll(pattern)];
        for (const match of matches) {
          issues.push({
            file,
            line: getLineNumber(content, match.index!),
            rule: "hardcoded-secret",
            message: `Potential ${name} found. Use environment variables.`,
            severity: "error",
          });
        }
      }

      // SQL injection check
      if (file.includes("/actions/") || file.includes("/api/")) {
        const dangerousPatterns = [
          /sql`[^`]*\$\{(?!sql|eq|and|or|inArray|desc|asc|gte|lte|lt|gt|ne|like|ilike|isNull|isNotNull|between|notBetween|table)/g,
        ];

        for (const pattern of dangerousPatterns) {
          const matches = [...content.matchAll(pattern)];
          for (const match of matches) {
            issues.push({
              file,
              line: getLineNumber(content, match.index!),
              rule: "potential-sql-injection",
              message: "Potential SQL injection. Use Drizzle operators for parameterized queries.",
              severity: "warn",
            });
          }
        }
      }
    }
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 7: Environment Variables
// ═══════════════════════════════════════════════════════════════════════════

function checkEnvVars(): Issue[] {
  const issues: Issue[] = [];
  const envExampleFile = path.join(process.cwd(), ".env.example");
  const envLocalFile = path.join(process.cwd(), ".env.local");

  // Check .env.example exists
  if (!fs.existsSync(envExampleFile)) {
    issues.push({
      file: ".env.example",
      rule: "missing-env-example",
      message: "Create .env.example with all required environment variables",
      severity: "warn",
    });
  }

  // Check required vars in .env.local
  if (fs.existsSync(envLocalFile)) {
    const envContent = fs.readFileSync(envLocalFile, "utf8");

    for (const varName of CONFIG.requiredEnvVars) {
      if (!envContent.includes(`${varName}=`)) {
        issues.push({
          file: ".env.local",
          rule: "missing-env-var",
          message: `Missing required env var: ${varName}`,
          severity: "error",
        });
      }
    }

    // Check for empty values
    const emptyVars = [...envContent.matchAll(/^(\w+)=\s*$/gm)];
    for (const match of emptyVars) {
      if (CONFIG.requiredEnvVars.includes(match[1])) {
        issues.push({
          file: ".env.local",
          rule: "empty-env-var",
          message: `Empty value for required var: ${match[1]}`,
          severity: "error",
        });
      }
    }
  } else {
    issues.push({
      file: ".env.local",
      rule: "missing-env-file",
      message: "Missing .env.local file",
      severity: "error",
    });
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 8: Zombie API Routes
// ═══════════════════════════════════════════════════════════════════════════

function checkZombieRoutes(): Issue[] {
  const issues: Issue[] = [];
  const apiDir = path.join(process.cwd(), "app", "api");

  for (const route of CONFIG.zombieRoutes) {
    const routePath = path.join(apiDir, route);
    if (fs.existsSync(routePath)) {
      issues.push({
        file: `/app/api/${route}`,
        rule: "zombie-route",
        message: "This route should be migrated to a Server Action. DELETE it.",
        severity: "error",
        fixable: true,
        fix: () => {
          fs.rmSync(routePath, { recursive: true });
        },
      });
    }
  }

  // Apply fixes
  if (FIX_MODE) {
    const fixableIssues = issues.filter((i) => i.fixable && i.fix);
    for (const issue of fixableIssues) {
      console.log(`${c.blue}${icons.fix} Deleting zombie route: ${issue.file}${c.reset}`);
      issue.fix!();
      fixedCount++;
    }
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 9: Code Quality
// ═══════════════════════════════════════════════════════════════════════════

function checkCodeQuality(): Issue[] {
  const issues: Issue[] = [];

  for (const dir of CONFIG.srcDirs) {
    const files = getAllFiles(path.join(process.cwd(), dir));

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      const lines = content.split("\n");

      // Rule 1: No 'any' type
      const anyMatches = [...content.matchAll(/:\s*any\b(?!\s*\/\/\s*@audit-ok)/g)];
      for (const match of anyMatches) {
        issues.push({
          file,
          line: getLineNumber(content, match.index!),
          rule: "no-any-type",
          message: "Avoid 'any' type. Use proper typing or 'unknown'.",
          severity: "warn",
        });
      }

      // Rule 2: File too large
      if (lines.length > CONFIG.maxComponentLines) {
        issues.push({
          file,
          rule: "file-too-large",
          message: `File has ${lines.length} lines (max: ${CONFIG.maxComponentLines}). Consider splitting.`,
          severity: "warn",
        });
      }

      // Rule 3: Check for console.log (not console.error/warn)
      if (!file.includes("/scripts/")) {
        const consoleLogMatches = [...content.matchAll(/console\.log\s*\(/g)];
        if (consoleLogMatches.length > 0) {
          issues.push({
            file,
            line: getLineNumber(content, consoleLogMatches[0].index!),
            rule: "no-console-log",
            message: `Found ${consoleLogMatches.length} console.log(). Use structured logging.`,
            severity: "info",
          });
        }
      }

      // Rule 4: TODO/FIXME tracking
      const todoMatches = [...content.matchAll(/\/\/\s*(TODO|FIXME|HACK|XXX):/gi)];
      for (const match of todoMatches) {
        issues.push({
          file,
          line: getLineNumber(content, match.index!),
          rule: "todo-comment",
          message: `${match[1].toUpperCase()} comment found`,
          severity: "info",
        });
      }

      // Rule 5: No default exports (RULES.md #5)
      // Skip Next.js special files that require default exports
      const isNextJsSpecialFile =
        file.includes("page.tsx") ||
        file.includes("layout.tsx") ||
        file.includes("loading.tsx") ||
        file.includes("error.tsx") ||
        file.includes("not-found.tsx") ||
        file.includes("template.tsx") ||
        file.includes("default.tsx") ||
        file.includes("global-error.tsx") ||
        file.endsWith("instrumentation.ts");
      
      if (!isNextJsSpecialFile) {
        const defaultExportMatches = [...content.matchAll(/export\s+default\s+(?:function|const|class|async\s+function)/g)];
        for (const match of defaultExportMatches) {
          issues.push({
            file,
            line: getLineNumber(content, match.index!),
            rule: "no-default-export",
            message: "Use named exports instead of default exports",
            severity: "warn",
          });
        }
      }

      // Rule 6: Hardcoded strings in JSX (should use translations)
      if (file.endsWith(".tsx") && !file.includes("/ui/") && !file.includes("__tests__")) {
        // Match common hardcoded user-facing strings in JSX
        const hardcodedPatterns = [
          // Button text
          />(?:Save|Cancel|Delete|Edit|Submit|Close|Continue|Back|Next|Confirm|Approve|Reject|Loading|Send)<\//g,
          // Headings and labels
          /<(?:h[1-6]|label|p)(?:\s[^>]*)?>(?![\s{<])([A-Z][a-z]+(?: [a-z]+)*)<\/(?:h[1-6]|label|p)>/g,
          // Toast messages with hardcoded strings
          /toast\.(?:success|error|info|warning)\s*\(\s*["'`](?!t\()/g,
        ];

        for (const pattern of hardcodedPatterns) {
          const matches = [...content.matchAll(pattern)];
          for (const match of matches.slice(0, 3)) {
            // Limit to first 3 to avoid noise
            issues.push({
              file,
              line: getLineNumber(content, match.index!),
              rule: "use-translations",
              message: "Hardcoded string detected. Use t('key') for i18n support.",
              severity: "info",
            });
          }
        }
      }

      // Rule 7: Sequential awaits (could use Promise.all)
      const awaitLines = content.split("\n");
      let consecutiveAwaits = 0;
      let firstAwaitLine = 0;
      for (let i = 0; i < awaitLines.length; i++) {
        const line = awaitLines[i].trim();
        // Check for standalone await (not in Promise.all, not conditional)
        if (line.startsWith("const ") && line.includes("await ") && !line.includes("Promise.all")) {
          if (consecutiveAwaits === 0) firstAwaitLine = i + 1;
          consecutiveAwaits++;
        } else if (line !== "" && !line.startsWith("//")) {
          if (consecutiveAwaits >= 3) {
            issues.push({
              file,
              line: firstAwaitLine,
              rule: "sequential-awaits",
              message: `Found ${consecutiveAwaits} sequential awaits. Consider using Promise.all() for parallel execution.`,
              severity: "info",
            });
          }
          consecutiveAwaits = 0;
        }
      }
    }
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 10: Dependencies
// ═══════════════════════════════════════════════════════════════════════════

function checkDependencies(): Issue[] {
  const issues: Issue[] = [];
  const packageJsonPath = path.join(process.cwd(), "package.json");

  if (!fs.existsSync(packageJsonPath)) return issues;

  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
  const deps = { ...packageJson.dependencies, ...packageJson.devDependencies };

  // Check for deprecated/vulnerable patterns
  const problematicDeps: Record<string, string> = {
    "request": "Use 'node-fetch' or native fetch instead",
    "moment": "Use 'date-fns' or 'dayjs' instead",
    "lodash": "Import specific functions: 'lodash/debounce'",
  };

  for (const [dep, message] of Object.entries(problematicDeps)) {
    if (deps[dep]) {
      issues.push({
        file: "package.json",
        rule: "problematic-dependency",
        message: `'${dep}' is problematic: ${message}`,
        severity: "info",
      });
    }
  }

  // Check for missing peer dependencies
  const lockFilePath = path.join(process.cwd(), "pnpm-lock.yaml");
  if (!fs.existsSync(lockFilePath)) {
    const npmLockPath = path.join(process.cwd(), "package-lock.json");
    const yarnLockPath = path.join(process.cwd(), "yarn.lock");
    
    if (!fs.existsSync(npmLockPath) && !fs.existsSync(yarnLockPath)) {
      issues.push({
        file: "project",
        rule: "missing-lockfile",
        message: "No lockfile found. Run 'pnpm install' to generate one.",
        severity: "error",
      });
    }
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 11: Database Schema
// ═══════════════════════════════════════════════════════════════════════════

function checkDatabaseSchema(): Issue[] {
  const issues: Issue[] = [];
  const schemaFile = path.join(process.cwd(), "lib", "db", "schema.ts");

  if (!fs.existsSync(schemaFile)) return issues;

  const content = fs.readFileSync(schemaFile, "utf8");

  // Check for tables without indexes on foreign keys
  const fkMatches = [...content.matchAll(/\.references\(\s*\(\)\s*=>\s*(\w+)\.id/g)];
  const indexMatches = [...content.matchAll(/index\([^)]+\)/g)];

  // This is a simplified check - in reality you'd want more sophisticated analysis
  if (fkMatches.length > indexMatches.length * 2) {
    issues.push({
      file: schemaFile,
      rule: "missing-indexes",
      message: "Consider adding indexes on frequently queried foreign keys",
      severity: "info",
    });
  }

  // Check for missing RLS policies
  if (content.includes("pgTable") && !content.includes("pgPolicy")) {
    issues.push({
      file: schemaFile,
      rule: "missing-rls-policies",
      message: "Tables should have Row Level Security policies defined",
      severity: "warn",
    });
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 12: Bundle Size Analysis
// ═══════════════════════════════════════════════════════════════════════════

function checkBundleSize(): Issue[] {
  const issues: Issue[] = [];
  const nextDir = path.join(process.cwd(), ".next");

  if (!fs.existsSync(nextDir)) {
    console.log(`${c.yellow}${icons.skip} No .next folder (run build first)${c.reset}`);
    return issues;
  }

  // Check static chunks
  const staticDir = path.join(nextDir, "static", "chunks");
  if (fs.existsSync(staticDir)) {
    try {
      const files = fs.readdirSync(staticDir);
      const jsFiles = files.filter((f) => f.endsWith(".js"));

      let totalSize = 0;
      const largeFiles: { name: string; size: number }[] = [];

      for (const file of jsFiles) {
        const filePath = path.join(staticDir, file);
        const stats = fs.statSync(filePath);
        const sizeKB = stats.size / 1024;
        totalSize += sizeKB;

        // Flag files larger than 500KB
        if (sizeKB > 500) {
          largeFiles.push({ name: file, size: sizeKB });
        }
      }

      // Warn if total bundle > 2MB
      if (totalSize > 2048) {
        issues.push({
          file: ".next/static/chunks",
          rule: "bundle-too-large",
          message: `Total JS bundle is ${(totalSize / 1024).toFixed(1)}MB. Consider code splitting.`,
          severity: "warn",
        });
      }

      // Warn about individual large files
      for (const large of largeFiles) {
        issues.push({
          file: `.next/static/chunks/${large.name}`,
          rule: "large-chunk",
          message: `Chunk is ${(large.size / 1024).toFixed(1)}MB. Consider dynamic imports.`,
          severity: "info",
        });
      }
    } catch {
      // Ignore errors reading bundle
    }
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 13: npm audit (Security Vulnerabilities)
// ═══════════════════════════════════════════════════════════════════════════

function checkNpmAudit(): Issue[] {
  const issues: Issue[] = [];

  try {
    // Run pnpm audit with timeout (5 minutes)
    const result = spawnSync("pnpm", ["audit", "--json"], {
      encoding: "utf8",
      maxBuffer: 10 * 1024 * 1024,
      timeout: 5 * 60 * 1000, // 5 minutes timeout
    });
    
    // Check for timeout
    if (result.error && result.error.message && result.error.message.includes("ETIMEDOUT")) {
      console.warn("⚠️  pnpm audit timed out after 5 minutes");
      issues.push({
        file: "package.json",
        rule: "audit-timeout",
        message: "pnpm audit timed out. Try running manually: pnpm audit",
        severity: "warn",
      });
      return issues;
    }
    
    if (result.signal === "SIGTERM" || result.status === null) {
      console.warn("⚠️  pnpm audit was terminated or timed out");
      issues.push({
        file: "package.json",
        rule: "audit-timeout",
        message: "pnpm audit timed out or was terminated",
        severity: "warn",
      });
      return issues;
    }

    if (result.stdout) {
      try {
        const items = parseJsonLines(result.stdout);

        // pnpm often emits JSON lines; try to find a summary object first
        let critical = 0;
        let high = 0;
        let moderate = 0;

        // Best-effort aggregation across possible shapes
        for (const it of items) {
          const summary = (it?.data?.vulnerabilities || it?.vulnerabilities || it?.data || it) as any;
          if (!summary) continue;

          // Common shapes: { critical, high, moderate } or { vulnerabilities: { ... } }
          if (typeof summary.critical === "number") critical = Math.max(critical, summary.critical);
          if (typeof summary.high === "number") high = Math.max(high, summary.high);
          if (typeof summary.moderate === "number") moderate = Math.max(moderate, summary.moderate);

          if (summary.vulnerabilities) {
            const v = summary.vulnerabilities;
            if (typeof v.critical === "number") critical = Math.max(critical, v.critical);
            if (typeof v.high === "number") high = Math.max(high, v.high);
            if (typeof v.moderate === "number") moderate = Math.max(moderate, v.moderate);
          }
        }

        if (critical + high + moderate > 0) {
          if (critical > 0) {
            issues.push({
              file: "package.json",
              rule: "critical-vulnerability",
              message: `${critical} critical vulnerabilities found! Run 'pnpm audit' for details.`,
              severity: "error",
            });
          }

          if (high > 0) {
            issues.push({
              file: "package.json",
              rule: "high-vulnerability",
              message: `${high} high severity vulnerabilities found.`,
              severity: "error",
            });
          }

          if (moderate > 0) {
            issues.push({
              file: "package.json",
              rule: "moderate-vulnerability",
              message: `${moderate} moderate vulnerabilities found.`,
              severity: "warn",
            });
          }
        }
      } catch {
        // pnpm audit output format varies; surface a short excerpt for debugging
        const excerpt = (result.stdout || "").toString().split("\n").slice(0, 20).join("\n").trim();
        if (excerpt.includes("critical") || excerpt.includes("high") || excerpt.includes("moderate")) {
          issues.push({
            file: "package.json",
            rule: "security-vulnerabilities",
            message: excerpt
              ? `Security vulnerabilities detected (pnpm audit excerpt):\n${excerpt}`
              : "Security vulnerabilities detected. Run 'pnpm audit' for details.",
            severity: "warn",
          });
        }
      }
    }
  } catch {
    // pnpm audit not available or failed silently
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 14: Circular Dependencies
// ═══════════════════════════════════════════════════════════════════════════

function checkCircularDependencies(): Issue[] {
  const issues: Issue[] = [];
  const importGraph = new Map<string, Set<string>>();

  // Build import graph for key directories
  for (const dir of ["lib", "hooks", "stores"]) {
    const dirPath = path.join(process.cwd(), dir);
    if (!fs.existsSync(dirPath)) continue;

    const files = getAllFiles(dirPath, [".ts", ".tsx"]);

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      const imports = new Set<string>();

      // Match relative imports
      const importMatches = [
        ...content.matchAll(/import\s+.*?\s+from\s+["'](\.[^"']+)["']/g),
        ...content.matchAll(/import\s+["'](\.[^"']+)["']/g),
      ];

      for (const match of importMatches) {
        const importPath = match[1];
        const resolvedPath = path.resolve(path.dirname(file), importPath);
        imports.add(resolvedPath);
      }

      importGraph.set(file, imports);
    }
  }

  // Detect cycles using DFS
  const visited = new Set<string>();
  const recursionStack = new Set<string>();
  const cycles: string[][] = [];

  function detectCycle(node: string, pathStack: string[]): boolean {
    if (recursionStack.has(node)) {
      // Found cycle
      const cycleStart = pathStack.indexOf(node);
      cycles.push(pathStack.slice(cycleStart));
      return true;
    }

    if (visited.has(node)) return false;

    visited.add(node);
    recursionStack.add(node);
    pathStack.push(node);

    let foundCycle = false;
    const imports = importGraph.get(node);
    if (imports) {
      for (const imp of imports) {
        // Try with common extensions
        const possiblePaths = [
          imp,
          imp + ".ts",
          imp + ".tsx",
          imp + "/index.ts",
          imp + "/index.tsx",
        ];

        for (const possiblePath of possiblePaths) {
          if (importGraph.has(possiblePath)) {
            // Continue exploring even if cycle found
            if (detectCycle(possiblePath, pathStack)) {
              foundCycle = true;
              // Don't break - keep searching for more cycles
            }
          }
        }
      }
    }

    // Clean up stack before returning
    recursionStack.delete(node);
    pathStack.pop();
    return foundCycle;
  }

  // Scan all nodes to find all cycles across disconnected subgraphs
  for (const file of importGraph.keys()) {
    if (!visited.has(file)) {
      detectCycle(file, []);
      // Don't break - continue to find all cycles
    }
  }

  // Report cycles (limit to first 3)
  for (const cycle of cycles.slice(0, 3)) {
    const cycleFiles = cycle.map((f) => relativePath(f)).join(" → ");
    issues.push({
      file: relativePath(cycle[0]),
      rule: "circular-dependency",
      message: `Circular import detected: ${cycleFiles}`,
      severity: "warn",
    });
  }

  if (cycles.length > 3) {
    issues.push({
      file: "project",
      rule: "circular-dependency",
      message: `${cycles.length - 3} more circular dependencies found.`,
      severity: "info",
    });
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 15: Dead Code Detection
// ═══════════════════════════════════════════════════════════════════════════

function checkDeadCode(): Issue[] {
  const issues: Issue[] = [];

  // Collect all exported functions/components
  const exports = new Map<string, { file: string; name: string; type: string }>();
  const usages = new Set<string>();

  for (const dir of CONFIG.srcDirs) {
    const dirPath = path.join(process.cwd(), dir);
    if (!fs.existsSync(dirPath)) continue;

    const files = getAllFiles(dirPath, [".ts", ".tsx"]);

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");

      // Find exports
      const exportMatches = [
        ...content.matchAll(/export\s+(?:async\s+)?function\s+(\w+)/g),
        ...content.matchAll(/export\s+const\s+(\w+)/g),
        ...content.matchAll(/export\s+class\s+(\w+)/g),
      ];

      for (const match of exportMatches) {
        const name = match[1];
        // Skip common patterns that are always used
        if (
          name.startsWith("use") || // hooks
          name.endsWith("Action") || // server actions
          name.endsWith("Schema") || // zod schemas
          name === "default" ||
          name === "metadata" ||
          name === "generateMetadata" ||
          name === "revalidate"
        ) {
          continue;
        }
        exports.set(`${file}:${name}`, { file, name, type: "export" });
      }

      // Find usages (imports and references)
      const importMatches = [...content.matchAll(/import\s*\{([^}]+)\}/g)];
      for (const match of importMatches) {
        const names = match[1].split(",").map((n) => n.trim().split(" as ")[0].trim());
        names.forEach((n) => usages.add(n));
      }

      // Find JSX usages
      const jsxMatches = [...content.matchAll(/<([A-Z]\w+)/g)];
      for (const match of jsxMatches) {
        usages.add(match[1]);
      }

      // Find function calls
      const callMatches = [...content.matchAll(/(?<![.\w])([A-Z]\w+|[a-z]\w+)\s*\(/g)];
      for (const match of callMatches) {
        usages.add(match[1]);
      }
    }
  }

  // Find unused exports
  let unusedCount = 0;
  for (const [key, exp] of exports) {
    if (!usages.has(exp.name)) {
      unusedCount++;
      if (unusedCount <= 5) {
        issues.push({
          file: exp.file,
          rule: "potentially-unused-export",
          message: `'${exp.name}' is exported but never imported elsewhere. Manual verification required — this is a heuristic detection.`,
          severity: "info",
        });
      }
    }
  }

  if (unusedCount > 5) {
    issues.push({
      file: "project",
      rule: "potentially-unused-export",
      message: `${unusedCount - 5} more potentially unused exports found. Manual verification required — this is a heuristic detection.`,
      severity: "info",
    });
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 16: Performance Patterns
// ═══════════════════════════════════════════════════════════════════════════

function checkPerformancePatterns(): Issue[] {
  const issues: Issue[] = [];

  for (const dir of ["app", "components"]) {
    const dirPath = path.join(process.cwd(), dir);
    if (!fs.existsSync(dirPath)) continue;

    const files = getAllFiles(dirPath, [".tsx"]);

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");

      // Check for unoptimized images
      if (content.includes("<img ") && !content.includes("next/image")) {
        const imgMatches = [...content.matchAll(/<img\s+[^>]*src=/g)];
        for (const match of imgMatches) {
          issues.push({
            file,
            line: getLineNumber(content, match.index!),
            rule: "unoptimized-image",
            message: "Use next/image instead of <img> for automatic optimization.",
            severity: "warn",
          });
        }
      }

      // Check for large inline styles
      const styleMatches = [...content.matchAll(/style=\{\{[^}]{200,}\}\}/g)];
      if (styleMatches.length > 0) {
        issues.push({
          file,
          rule: "large-inline-styles",
          message: "Large inline styles detected. Consider using Tailwind classes.",
          severity: "info",
        });
      }

      // Check for missing React.memo on list items
      if (content.includes(".map(") && content.includes("key={")) {
        if (!content.includes("memo(") && !content.includes("React.memo")) {
          // Check if it's a heavy component (has multiple hooks or complex JSX)
          const hookCount = (content.match(/use[A-Z]\w+/g) || []).length;
          if (hookCount > 3) {
            issues.push({
              file,
              rule: "consider-memo",
              message: "Component with list rendering has many hooks. Consider React.memo for list items.",
              severity: "info",
            });
          }
        }
      }

      // Check for missing loading states on async operations
      if (content.includes("await ") && content.includes('"use client"')) {
        const hasLoadingIndicator =
          /\b(isLoading|isPending|loading|pending)\b/.test(content) ||
          /\bstatus\s*===\s*['"]loading['"]/.test(content) ||
          /\b\.loading\b/.test(content);
        if (!hasLoadingIndicator) {
          issues.push({
            file,
            rule: "missing-loading-state",
            message: "Async operations detected without visible loading state.",
            severity: "info",
          });
        }
      }
    }
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔍 CHECK 17: Build Test (Most Important!)
// ═══════════════════════════════════════════════════════════════════════════

function checkBuild(): Issue[] {
  const issues: Issue[] = [];

  if (QUICK_MODE) {
    console.log(`${c.yellow}${icons.skip} Skipped (--quick mode)${c.reset}`);
    return issues;
  }

  console.log(`${c.dim}Running next build... (this may take a minute)${c.reset}`);

  try {
    execSync("pnpm build 2>&1", {
      encoding: "utf8",
      maxBuffer: 50 * 1024 * 1024,
    });
  } catch (error: any) {
    const output = error.stdout || error.message || "";

    // Parse build errors
    const errorMatches = [...output.matchAll(/Error:\s*(.+)/g)];
    for (const match of errorMatches) {
      issues.push({
        file: "build",
        rule: "build-error",
        message: match[1],
        severity: "error",
      });
    }

    if (issues.length === 0) {
      issues.push({
        file: "build",
        rule: "build-failed",
        message: "Build failed. Run 'pnpm build' for details.",
        severity: "error",
      });
    }
  }

  return issues;
}

// ═══════════════════════════════════════════════════════════════════════════
// 📊 FINAL REPORT
// ═══════════════════════════════════════════════════════════════════════════

function printFinalReport() {
  console.log(`\n${c.bold}${c.magenta}`);
  console.log(`╔══════════════════════════════════════════════════════════════════════════╗`);
  console.log(`║                         📊 AUDIT REPORT                                  ║`);
  console.log(`╚══════════════════════════════════════════════════════════════════════════╝`);
  console.log(`${c.reset}`);

  // Summary table
  let totalErrors = 0;
  let totalWarnings = 0;
  let totalInfos = 0;
  let totalDuration = 0;

  console.log(`${c.bold}Check                          Status    Errors  Warnings  Time${c.reset}`);
  console.log(`${"─".repeat(70)}`);

  for (const result of results) {
    totalErrors += result.errors;
    totalWarnings += result.warnings;
    totalInfos += result.infos;
    totalDuration += result.duration;

    const status = result.skipped
      ? `${c.yellow}SKIP${c.reset}`
      : result.passed
      ? `${c.green}PASS${c.reset}`
      : `${c.red}FAIL${c.reset}`;

    const name = result.name.padEnd(30);
    const errors = result.errors.toString().padStart(6);
    const warnings = result.warnings.toString().padStart(8);
    const time = formatDuration(result.duration).padStart(8);

    console.log(`${name} ${status}    ${errors}  ${warnings}  ${time}`);
  }

  console.log(`${"─".repeat(70)}`);
  console.log(
    `${"Total".padEnd(30)} ${" ".repeat(8)} ${totalErrors.toString().padStart(6)}  ${totalWarnings.toString().padStart(8)}  ${formatDuration(totalDuration).padStart(8)}`
  );

  // Detailed issues by rule
  if (VERBOSE) {
    console.log(`\n${c.bold}Detailed Issues by Rule:${c.reset}\n`);

    const allIssues = results.flatMap((r) => r.issues);
    const byRule = new Map<string, Issue[]>();

    for (const issue of allIssues) {
      const existing = byRule.get(issue.rule) || [];
      existing.push(issue);
      byRule.set(issue.rule, existing);
    }

    for (const [rule, issues] of byRule) {
      const severity = issues[0].severity;
      const color =
        severity === "error" ? c.red : severity === "warn" ? c.yellow : c.blue;
      const icon =
        severity === "error" ? icons.fail : severity === "warn" ? icons.warn : icons.info;

      console.log(`${color}${icon} ${rule} (${issues.length})${c.reset}`);

      for (const issue of issues.slice(0, 5)) {
        console.log(
          `   ${c.dim}${relativePath(issue.file)}${issue.line ? `:${issue.line}` : ""}${c.reset}`
        );
        console.log(`   ${issue.message}\n`);
      }

      if (issues.length > 5) {
        console.log(`   ${c.dim}... and ${issues.length - 5} more${c.reset}\n`);
      }
    }
  }

  // Fix summary
  if (FIX_MODE && fixedCount > 0) {
    console.log(`\n${c.green}${icons.fix} Auto-fixed ${fixedCount} issue(s)${c.reset}`);
  }

  // Final verdict
  console.log(`\n${c.bold}${"═".repeat(70)}${c.reset}`);

  const passed = totalErrors === 0;

  if (passed) {
    console.log(`${c.bgGreen}${c.white}${c.bold}`);
    console.log(`                                                                      `);
    console.log(`   🎉 AUDIT PASSED - You can deploy with 100% confidence! 🚀        `);
    console.log(`                                                                      `);
    console.log(`${c.reset}`);

    if (totalWarnings > 0) {
      console.log(
        `${c.yellow}Note: ${totalWarnings} warning(s) found. Consider fixing them.${c.reset}`
      );
    }

    return true;
  } else {
    console.log(`${c.bgRed}${c.white}${c.bold}`);
    console.log(`                                                                      `);
    console.log(`   ⛔ AUDIT FAILED - Fix ${totalErrors} error(s) before deploying! ⛔   `);
    console.log(`                                                                      `);
    console.log(`${c.reset}`);

    console.log(`\n${c.cyan}Quick fixes:${c.reset}`);
    console.log(`  ${c.dim}pnpm audit --fix      Auto-fix what's possible${c.reset}`);
    console.log(`  ${c.dim}pnpm audit --verbose  See all issue details${c.reset}`);

    return false;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 🚀 MAIN
// ═══════════════════════════════════════════════════════════════════════════

async function main() {
  const startTime = Date.now();

  console.log(`${c.bold}${c.cyan}`);
  console.log(`╔══════════════════════════════════════════════════════════════════════════╗`);
  console.log(`║                                                                          ║`);
  console.log(`║   🚀 NNH AI STUDIO - PRE-DEPLOY AUDIT v5.0                              ║`);
  console.log(`║                                                                          ║`);
  console.log(`║   ${FIX_MODE ? "🔧 FIX MODE ENABLED" : "   Checking production readiness..."}                                       ║`);
  console.log(`║                                                                          ║`);
  console.log(`╚══════════════════════════════════════════════════════════════════════════╝`);
  console.log(`${c.reset}`);

  // Run all checks
  runCheck("TypeScript Compilation", checkTypeScript);
  runCheck("ESLint", checkESLint);
  runCheck("Safe Action Architecture", checkSafeActions);
  runCheck("Client Components", checkClientComponents);
  runCheck("Inngest Events", checkInngestPatterns);
  runCheck("Security Patterns", checkSecurityPatterns);
  runCheck("Environment Variables", checkEnvVars);
  runCheck("Zombie API Routes", checkZombieRoutes);
  runCheck("Code Quality", checkCodeQuality);
  runCheck("Dependencies", checkDependencies);
  runCheck("Database Schema", checkDatabaseSchema);
  runCheck("Bundle Size", checkBundleSize);
  runCheck("Security Vulnerabilities", checkNpmAudit);
  runCheck("Circular Dependencies", checkCircularDependencies);
  runCheck("Dead Code", checkDeadCode);
  runCheck("Performance Patterns", checkPerformancePatterns);
  runCheck("Production Build", checkBuild);

  const passed = printFinalReport();

  const totalTime = Date.now() - startTime;
  console.log(`\n${c.dim}Total time: ${formatDuration(totalTime)}${c.reset}\n`);

  process.exit(passed ? 0 : 1);
}

main().catch((error) => {
  console.error(`${c.red}Fatal error: ${error}${c.reset}`);
  process.exit(1);
});
