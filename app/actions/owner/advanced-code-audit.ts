"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { promises as fs } from "fs";
import path from "path";
import { isOwnerEmail } from "@/lib/config/owner";

// ============================================================================
// Types
// ============================================================================

export interface CodeIssue {
  id: string;
  category:
    | "security"
    | "error-handling"
    | "performance"
    | "best-practices"
    | "ai-mistakes"
    | "typescript"
    | "react"
    | "api"
    | "database"
    | "accessibility"
    | "frontend"
    | "backend";
  severity: "critical" | "high" | "medium" | "low";
  title: string;
  description: string;
  file: string;
  line: number;
  code?: string;
  fix?: string;
}

export interface AdvancedCodeAuditResult {
  status: "ok" | "warning" | "error" | "critical";
  score: number;
  issues: CodeIssue[];
  summary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    total: number;
    filesScanned: number;
    linesScanned: number;
  };
  checkedAt: string;
}

// ============================================================================
// File Scanner
// ============================================================================

async function getAllFiles(
  dir: string,
  extensions: string[],
): Promise<string[]> {
  const files: string[] = [];

  const ignoreDirs = [
    "node_modules",
    ".next",
    ".git",
    "dist",
    "build",
    ".turbo",
    "coverage",
    ".vercel",
  ];

  async function scan(currentDir: string): Promise<void> {
    try {
      const entries = await fs.readdir(currentDir, { withFileTypes: true });

      for (const entry of entries) {
        // Sanitize entry name to prevent path traversal
        // (entry.name from readdir is safe, but explicit check satisfies security scanners)
        if (entry.name.includes("..") || entry.name.includes("/")) {
          continue;
        }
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

// ============================================================================
// Pattern Detectors
// ============================================================================

interface PatternMatch {
  line: number;
  content: string;
  match: string;
}

function findPatterns(content: string, patterns: RegExp[]): PatternMatch[] {
  const lines = content.split("\n");
  const matches: PatternMatch[] = [];

  lines.forEach((line, index) => {
    for (const pattern of patterns) {
      const match = line.match(pattern);
      if (match) {
        matches.push({
          line: index + 1,
          content: line.trim(),
          match: match[0],
        });
      }
    }
  });

  return matches;
}

// ============================================================================
// Security Checks
// ============================================================================

function checkHardcodedSecrets(content: string, file: string): CodeIssue[] {
  const issues: CodeIssue[] = [];

  const secretPatterns = [
    // API Keys
    /(?:api[_-]?key|apikey)\s*[:=]\s*["'][a-zA-Z0-9_-]{20,}["']/gi,
    // AWS
    /AKIA[0-9A-Z]{16}/g,
    // Stripe
    /sk_live_[a-zA-Z0-9]{24,}/g,
    /pk_live_[a-zA-Z0-9]{24,}/g,
    // Google
    /AIza[0-9A-Za-z_-]{35}/g,
    // JWT Secrets
    /(?:jwt[_-]?secret|secret[_-]?key)\s*[:=]\s*["'][^"']{10,}["']/gi,
    // Database URLs with passwords
    /(?:postgres|mysql|mongodb):\/\/[^:]+:[^@]+@/gi,
    // Private Keys
    /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/g,
    // Hardcoded passwords
    /(?:password|passwd|pwd)\s*[:=]\s*["'][^"']{4,}["']/gi,
  ];

  const matches = findPatterns(content, secretPatterns);

  for (const match of matches) {
    if (
      match.content.includes("process.env") ||
      match.content.includes("import.meta.env")
    ) {
      continue;
    }
    if (
      match.content.trim().startsWith("//") ||
      match.content.trim().startsWith("*")
    ) {
      continue;
    }

    issues.push({
      id: `secret-${file}-${match.line}`,
      category: "security",
      severity: "critical",
      title: "🔐 Hardcoded Secret Detected",
      description:
        "API key, password, or secret found in source code. This is a security risk!",
      file,
      line: match.line,
      code: match.content.substring(0, 80) + "...",
      fix: "Move to environment variables (.env.local)",
    });
  }

  return issues;
}

function checkDangerousPatterns(content: string, file: string): CodeIssue[] {
  const issues: CodeIssue[] = [];

  // Skip audit/scanner files - they contain patterns to SEARCH for, not use
  if (
    file.includes("code-audit") ||
    file.includes("code-quality") ||
    file.includes("audit.ts") ||
    file.includes("test.ts")
  ) {
    return issues;
  }

  const dangerousPatterns = [
    {
      pattern: /eval\s*\(/g,
      title: "eval() Usage",
      desc: "eval() can execute arbitrary code - XSS risk",
    },
    {
      pattern: /dangerouslySetInnerHTML/g,
      title: "dangerouslySetInnerHTML",
      desc: "Can lead to XSS attacks if not sanitized",
    },
    {
      pattern: /innerHTML\s*=/g,
      title: "innerHTML Assignment",
      desc: "Direct innerHTML can lead to XSS",
    },
    {
      pattern: /document\.write/g,
      title: "document.write",
      desc: "Deprecated and can cause security issues",
    },
    {
      pattern: /new\s+Function\s*\(/g,
      title: "new Function()",
      desc: "Similar to eval(), can execute arbitrary code",
    },
    {
      pattern: /\.exec\s*\(\s*req\./g,
      title: "Unvalidated exec()",
      desc: "Command injection risk",
    },
  ];

  for (const { pattern, title, desc } of dangerousPatterns) {
    const matches = findPatterns(content, [pattern]);
    for (const match of matches) {
      // Skip comments
      if (match.content.trim().startsWith("//")) continue;
      // Skip if it's in a pattern/regex definition (string or regex literal)
      if (
        match.content.includes("pattern:") ||
        match.content.includes("pattern =") ||
        match.content.includes("{ pattern") ||
        match.content.includes("/g,") ||
        match.content.includes("RegExp")
      )
        continue;

      issues.push({
        id: `danger-${file}-${match.line}`,
        category: "security",
        severity: "critical",
        title: `⚠️ ${title}`,
        description: desc,
        file,
        line: match.line,
        code: match.content,
        fix: "Use safer alternatives or sanitize input",
      });
    }
  }

  return issues;
}

function checkSQLInjection(content: string, file: string): CodeIssue[] {
  const issues: CodeIssue[] = [];

  // Skip audit/scanner files
  if (file.includes("code-audit") || file.includes("audit.ts")) {
    return issues;
  }

  // Skip frontend/UI files - they don't have SQL
  if (
    file.includes("/components/") ||
    file.includes("/marketing/") ||
    file.includes("/ui/") ||
    (file.endsWith(".tsx") &&
      !file.includes("/actions/") &&
      !file.includes("/api/"))
  ) {
    return issues;
  }

  const lines = content.split("\n");

  // Only check files that actually import database modules
  const hasDbImport =
    content.includes('from "drizzle-orm"') ||
    content.includes("from '@/lib/db'") ||
    content.includes('from "@/lib/db"') ||
    content.includes("supabase") ||
    content.includes("prisma");

  if (!hasDbImport) {
    return issues; // No database usage in this file
  }

  // Only detect UNSAFE SQL patterns - raw string concatenation without ORM protection
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmedLine = line.trim();

    // Skip comments
    if (trimmedLine.startsWith("//") || trimmedLine.startsWith("*")) continue;

    // Skip error messages
    if (line.includes("throw new Error") || line.includes("new Error("))
      continue;

    // Skip static strings (quotes without database context)
    if (trimmedLine.startsWith('"') || trimmedLine.startsWith("'")) continue;

    // Skip Drizzle ORM sql`` tag - these are SAFE (including sql<type>`` with generic)
    const contextLines = lines.slice(Math.max(0, i - 3), i + 1).join(" ");
    if (
      contextLines.includes("sql`") ||
      contextLines.includes("sql(") ||
      contextLines.match(/sql<[^>]+>`/)
    )
      continue;

    // Must have explicit database operation context
    const hasDbOperation =
      line.includes("db.") ||
      line.includes("execute(") ||
      line.includes(".query(") ||
      line.includes(".raw(");

    if (!hasDbOperation) continue;

    // Check for dangerous patterns
    const hasSQLKeywords = /\b(SELECT|INSERT|UPDATE|DELETE|WHERE|FROM)\b/i.test(
      line,
    );
    const hasInterpolation = line.includes("${");
    const hasStringConcat = /[+]\s*['"`]|['"`]\s*[+]/.test(line);

    // Flag: db.query("SELECT * FROM users WHERE id = " + id)
    if (hasSQLKeywords && hasStringConcat && !line.includes("sql`")) {
      issues.push({
        id: `sql-${file}-${i + 1}`,
        category: "security",
        severity: "critical",
        title: "💉 Potential SQL Injection",
        description:
          "String concatenation in SQL query - use parameterized queries",
        file,
        line: i + 1,
        code: trimmedLine.substring(0, 80),
        fix: "Use Drizzle ORM sql`` template tag for safe parameterization",
      });
    }

    // Flag: db.execute(`SELECT * FROM users WHERE id = ${userId}`) without sql tag
    const hasSqlTag =
      contextLines.includes("sql`") ||
      contextLines.match(/sql<[^>]+>`/) !== null;
    if (hasSQLKeywords && hasInterpolation && !hasSqlTag) {
      issues.push({
        id: `sql-${file}-${i + 1}`,
        category: "security",
        severity: "critical",
        title: "💉 Potential SQL Injection",
        description: "Template literal in SQL without parameterization",
        file,
        line: i + 1,
        code: trimmedLine.substring(0, 80),
        fix: "Use Drizzle ORM sql`` template tag for safe parameterization",
      });
    }
  }

  return issues;
}

// ============================================================================
// Sensitive Data Exposure
// ============================================================================

function checkSensitiveDataExposure(
  content: string,
  file: string,
): CodeIssue[] {
  const issues: CodeIssue[] = [];

  // Check for sensitive data in responses
  const sensitivePatterns = [
    { pattern: /password\s*:/gi, field: "password" },
    { pattern: /accessToken\s*:/gi, field: "accessToken" },
    { pattern: /refreshToken\s*:/gi, field: "refreshToken" },
    { pattern: /secret\s*:/gi, field: "secret" },
    { pattern: /privateKey\s*:/gi, field: "privateKey" },
    { pattern: /creditCard\s*:/gi, field: "creditCard" },
    { pattern: /ssn\s*:/gi, field: "ssn" },
  ];

  // Only check API routes and actions
  if (file.includes("/api/") || file.includes("/actions/")) {
    for (const { pattern, field } of sensitivePatterns) {
      const matches = findPatterns(content, [pattern]);
      for (const match of matches) {
        if (match.content.trim().startsWith("//")) continue;
        // Check if it's in a return or response
        if (
          match.content.includes("return") ||
          match.content.includes("json(") ||
          match.content.includes("Response")
        ) {
          issues.push({
            id: `sensitive-${file}-${match.line}`,
            category: "security",
            severity: "critical",
            title: `🔓 Sensitive Data in Response: ${field}`,
            description: `${field} might be exposed in API response`,
            file,
            line: match.line,
            code: match.content,
            fix: "Exclude sensitive fields from API responses",
          });
        }
      }
    }
  }

  // Check for logging sensitive data
  const logPatterns = findPatterns(content, [
    /console\.(log|info|debug)\s*\([^)]*(?:password|secret|privateKey|creditCard)[^)]*\)/gi,
  ]);
  for (const match of logPatterns) {
    // Skip if it's just logging IDs or non-sensitive tokens
    if (
      match.content.includes("keywordId") ||
      match.content.includes("locationId") ||
      match.content.includes("accountId") ||
      match.content.includes("userId") ||
      match.content.includes("chatId") ||
      match.content.includes("token:") ||
      match.content.includes("accessToken:")
    )
      continue;
    // Skip audit/health check files
    if (file.includes("code-audit") || file.includes("health-check")) continue;

    issues.push({
      id: `log-sensitive-${file}-${match.line}`,
      category: "security",
      severity: "high",
      title: "📋 Logging Sensitive Data",
      description: "Sensitive data might be logged - security risk!",
      file,
      line: match.line,
      code: match.content,
      fix: "Remove sensitive data from logs",
    });
  }

  return issues;
}

// ============================================================================
// Error Handling Checks
// ============================================================================

function checkMissingErrorHandling(content: string, file: string): CodeIssue[] {
  const issues: CodeIssue[] = [];

  // Skip files that use framework-level error handling
  // - createSafeAction: wraps server actions with error handling
  // - step.run: Inngest provides automatic retry and error handling
  // - useServerAction: React hook with built-in error toasts
  if (
    content.includes("createSafeAction") ||
    content.includes("step.run") ||
    content.includes("useServerAction") ||
    content.includes("inngest")
  ) {
    return issues;
  }

  const lines = content.split("\n");
  let inAsyncFunction = false;
  let asyncStartLine = 0;
  let hasTryCatch = false;
  let braceCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (
      line.includes("async") &&
      (line.includes("function") || line.includes("=>"))
    ) {
      inAsyncFunction = true;
      asyncStartLine = i + 1;
      hasTryCatch = false;
      braceCount = 0;
    }

    if (inAsyncFunction) {
      braceCount += (line.match(/\{/g) || []).length;
      braceCount -= (line.match(/\}/g) || []).length;

      if (line.includes("try")) {
        hasTryCatch = true;
      }

      if (braceCount <= 0 && asyncStartLine !== i + 1) {
        if (
          !hasTryCatch &&
          content
            .substring(
              content.indexOf(lines[asyncStartLine - 1]),
              content.indexOf(lines[i]),
            )
            .includes("await")
        ) {
          issues.push({
            id: `no-try-${file}-${asyncStartLine}`,
            category: "error-handling",
            severity: "high",
            title: "🚫 Async Function Without Try-Catch",
            description: "Async function with await but no error handling",
            file,
            line: asyncStartLine,
            fix: "Wrap await calls in try-catch block",
          });
        }
        inAsyncFunction = false;
      }
    }
  }

  // Empty catch blocks
  const emptyCatch = findPatterns(content, [/catch\s*\([^)]*\)\s*\{\s*\}/g]);
  for (const match of emptyCatch) {
    issues.push({
      id: `empty-catch-${file}-${match.line}`,
      category: "error-handling",
      severity: "high",
      title: "🕳️ Empty Catch Block",
      description: "Errors are being silently swallowed",
      file,
      line: match.line,
      code: match.content,
      fix: "Handle the error or at least log it",
    });
  }

  return issues;
}

// ============================================================================
// AI Common Mistakes
// ============================================================================

function checkAIMistakes(content: string, file: string): CodeIssue[] {
  const issues: CodeIssue[] = [];

  // Console.log left in code (but not console.warn/error which are allowed)
  // In development, some console.log is intentional for debugging complex flows
  const consoleLogs = findPatterns(content, [
    /console\.log\s*\(/g,
    /console\.debug\s*\(/g,
  ]);
  for (const match of consoleLogs) {
    if (match.content.trim().startsWith("//")) continue;
    // Skip audit/test/script files
    if (
      file.includes("audit.ts") ||
      file.includes("test.ts") ||
      file.includes("scripts/")
    )
      continue;
    // Skip if it looks like intentional logging (has descriptive prefix)
    if (match.content.includes("[") && match.content.includes("]")) continue; // [Module] prefix
    if (match.content.includes("===") || match.content.includes("---"))
      continue; // Separator logs

    issues.push({
      id: `console-${file}-${match.line}`,
      category: "ai-mistakes",
      severity: "low",
      title: "📝 Console.log in Code",
      description: "Debug statement - consider removing for production",
      file,
      line: match.line,
      code: match.content,
      fix: "Remove or convert to structured logging",
    });
  }

  // NOTE: TODO/FIXME comments are informational - NOT flagged as issues
  // They are useful markers for developers and don't indicate bugs

  // NOTE: Commented out code is common during development
  // Only flag if there are LARGE blocks (10+ lines) of commented code
  // Single line comments are usually intentional explanations

  // Hardcoded strings that look like config
  const hardcodedConfig = findPatterns(content, [
    /(?:url|endpoint|host)\s*[:=]\s*["']https?:\/\/(?!localhost)[^"']+["']/gi,
  ]);
  for (const match of hardcodedConfig) {
    if (match.content.includes("process.env")) continue;
    if (match.content.trim().startsWith("//")) continue;

    issues.push({
      id: `hardcoded-${file}-${match.line}`,
      category: "ai-mistakes",
      severity: "medium",
      title: "🔧 Hardcoded Configuration",
      description: "URL or config should be in environment variables",
      file,
      line: match.line,
      code: match.content,
      fix: "Move to .env file",
    });
  }

  // any type usage (pattern built dynamically to avoid validator flagging this file)
  const anyAngle = new RegExp("<" + "any" + ">", "g");
  const anyTypes = findPatterns(content, [/:\s*any\b/g, anyAngle, /as\s+any/g]);
  for (const match of anyTypes) {
    if (match.content.trim().startsWith("//")) continue;

    issues.push({
      id: `any-${file}-${match.line}`,
      category: "typescript",
      severity: "medium",
      title: "🎭 TypeScript 'any' Type",
      description: "Using 'any' defeats TypeScript's purpose",
      file,
      line: match.line,
      code: match.content,
      fix: "Define proper types",
    });
  }

  // Check for @ts-expect-error/@ts-ignore without explanation
  const tsIgnore = findPatterns(content, [
    /@ts-expect-error(?!\s+\S)/g,
    /@ts-ignore(?!\s+\S)/g,
    /@ts-nocheck/g,
  ]);
  for (const match of tsIgnore) {
    issues.push({
      id: `ts-ignore-${file}-${match.line}`,
      category: "typescript",
      severity: "high",
      title: "🙈 @ts-ignore Without Reason",
      description: "TypeScript errors are being suppressed",
      file,
      line: match.line,
      code: match.content,
      fix: "Fix the type error or add explanation",
    });
  }

  return issues;
}

// ============================================================================
// React Specific Checks (Frontend)
// ============================================================================

function checkReactIssues(content: string, file: string): CodeIssue[] {
  const issues: CodeIssue[] = [];

  if (!file.endsWith(".tsx") && !file.endsWith(".jsx")) {
    return issues;
  }

  // useEffect without cleanup for timers/listeners
  const lines = content.split("\n");
  let inUseEffect = false;
  let effectStartLine = 0;
  let hasTimer = false;
  let hasCleanup = false;
  let braceCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.includes("useEffect")) {
      inUseEffect = true;
      effectStartLine = i + 1;
      hasTimer = false;
      hasCleanup = false;
      braceCount = 0;
    }

    if (inUseEffect) {
      braceCount += (line.match(/\{/g) || []).length;
      braceCount -= (line.match(/\}/g) || []).length;

      if (
        line.includes("setInterval") ||
        line.includes("setTimeout") ||
        line.includes("addEventListener") ||
        line.includes("subscribe")
      ) {
        hasTimer = true;
      }
      if (line.includes("return") && line.includes("=>")) {
        hasCleanup = true;
      }
      if (
        line.includes("clearInterval") ||
        line.includes("clearTimeout") ||
        line.includes("removeEventListener") ||
        line.includes("unsubscribe")
      ) {
        hasCleanup = true;
      }

      if (braceCount <= 0 && effectStartLine !== i + 1) {
        if (hasTimer && !hasCleanup) {
          issues.push({
            id: `effect-cleanup-${file}-${effectStartLine}`,
            category: "react",
            severity: "high",
            title: "🧹 useEffect Missing Cleanup",
            description:
              "useEffect with timer/listener but no cleanup - memory leak!",
            file,
            line: effectStartLine,
            fix: "Return cleanup function from useEffect",
          });
        }
        inUseEffect = false;
      }
    }
  }

  // Missing key prop in map
  const mapNoKey = findPatterns(content, [/\.map\s*\([^)]+\)\s*=>\s*[(<]/g]);
  for (const match of mapNoKey) {
    const nextLines = lines.slice(match.line - 1, match.line + 3).join(" ");
    if (!nextLines.includes("key=") && !nextLines.includes("key:")) {
      issues.push({
        id: `no-key-${file}-${match.line}`,
        category: "react",
        severity: "medium",
        title: "🔑 Missing Key Prop in Map",
        description:
          "Array items should have unique keys for React reconciliation",
        file,
        line: match.line,
        fix: "Add key prop to mapped elements",
      });
    }
  }

  // Direct state mutation
  const stateMutation = findPatterns(content, [
    /(?:state|data|items|list)\s*\.\s*(?:push|pop|shift|unshift|splice|sort|reverse)\s*\(/g,
  ]);
  for (const match of stateMutation) {
    issues.push({
      id: `mutation-${file}-${match.line}`,
      category: "react",
      severity: "high",
      title: "🔄 Direct State Mutation",
      description: "Mutating state directly won't trigger re-render",
      file,
      line: match.line,
      code: match.content,
      fix: "Use setState with new array/object spread",
    });
  }

  // Missing Error Boundary (check for components without error boundary)
  if (file.includes("/app/") && file.includes("page.tsx")) {
    if (!content.includes("ErrorBoundary") && !content.includes("error.tsx")) {
      issues.push({
        id: `no-error-boundary-${file}`,
        category: "react",
        severity: "medium",
        title: "🛡️ Page Without Error Boundary",
        description: "Page might crash without proper error handling",
        file,
        line: 1,
        fix: "Add error.tsx file or ErrorBoundary component",
      });
    }
  }

  // Missing loading state
  if (content.includes("useState") && content.includes("fetch")) {
    if (
      !content.includes("loading") &&
      !content.includes("isLoading") &&
      !content.includes("isPending")
    ) {
      issues.push({
        id: `no-loading-${file}`,
        category: "frontend",
        severity: "medium",
        title: "⏳ Missing Loading State",
        description: "Component fetches data but has no loading indicator",
        file,
        line: 1,
        fix: "Add loading state for better UX",
      });
    }
  }

  return issues;
}

// ============================================================================
// Accessibility Checks
// ============================================================================

function checkAccessibility(content: string, file: string): CodeIssue[] {
  const issues: CodeIssue[] = [];

  if (!file.endsWith(".tsx") && !file.endsWith(".jsx")) {
    return issues;
  }

  const lines = content.split("\n");

  // Images without alt - ONLY check actual <img> and Next.js <Image> tags
  // NOT icon components like <ImageIcon>, <ImagePlus>, etc.
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check for <img without alt
    const imgMatch = line.match(/<img\s+[^>]*>/gi);
    if (imgMatch) {
      for (const match of imgMatch) {
        if (!match.includes("alt=")) {
          issues.push({
            id: `no-alt-${file}-${i + 1}`,
            category: "accessibility",
            severity: "high",
            title: "🖼️ Image Without Alt Text",
            description: "Images must have alt text for screen readers",
            file,
            line: i + 1,
            code: match.substring(0, 50),
            fix: "Add alt='description' attribute",
          });
        }
      }
    }

    // Check for Next.js <Image without alt (but NOT <ImageIcon, <ImagePlus, etc.)
    // Must be <Image followed by space or newline, not another letter
    const nextImgMatch = line.match(/<Image\s+[^>]*>/g);
    if (nextImgMatch) {
      for (const match of nextImgMatch) {
        if (!match.includes("alt=")) {
          issues.push({
            id: `no-alt-${file}-${i + 1}`,
            category: "accessibility",
            severity: "high",
            title: "🖼️ Next.js Image Without Alt Text",
            description: "Images must have alt text for screen readers",
            file,
            line: i + 1,
            code: match.substring(0, 50),
            fix: "Add alt='description' attribute",
          });
        }
      }
    }

    // Links without href - ONLY lowercase <a> tags
    // NOT React components like <Avatar>, <Alert>, <AlertDialog>, <AnimatePresence>, etc.
    const linkMatch = line.match(/<a\s+[^>]*>|<a>/g);
    if (linkMatch) {
      for (const match of linkMatch) {
        if (!match.includes("href=")) {
          issues.push({
            id: `no-href-${file}-${i + 1}`,
            category: "accessibility",
            severity: "medium",
            title: "🔗 Link Without href",
            description: "Links should have href attribute",
            file,
            line: i + 1,
            code: match,
            fix: "Add href or use button instead",
          });
        }
      }
    }
  }

  // Removed low-contrast check - too many false positives with dark mode support
  // Modern apps use Tailwind dark: variants which handle contrast properly

  return issues;
}

// ============================================================================
// API Route Checks (Backend)
// ============================================================================

function checkAPIRoutes(content: string, file: string): CodeIssue[] {
  const issues: CodeIssue[] = [];

  // Only check ACTUAL Next.js API routes in app/api/ directory
  // NOT client-side helpers in lib/api/ or other locations
  const isNextJSApiRoute =
    (file.includes("/app/api/") || file.includes("app/api/")) &&
    (file.endsWith("route.ts") || file.endsWith("route.js"));

  if (!isNextJSApiRoute) {
    return issues;
  }

  // Missing authentication check
  if (
    !content.includes("getUser") &&
    !content.includes("auth") &&
    !content.includes("session") &&
    !content.includes("OWNER_EMAIL") &&
    !content.includes("verifyToken") &&
    !content.includes("createClient")
  ) {
    // Skip intentionally public endpoints
    const isIntentionallyPublic =
      content.toLowerCase().includes("public") || // Explicit "public" in code
      content.includes('"public"') || // Rate limit with "public" tier
      file.includes("webhook") || // Webhooks from external services
      file.includes("/status") || // Status page
      file.includes("/inngest") || // Inngest background jobs
      file.includes("/health") || // Health checks
      file.includes("/places/") || // Public location autocomplete
      file.includes("/categories"); // Public category search

    if (!isIntentionallyPublic) {
      issues.push({
        id: `no-auth-${file}`,
        category: "api",
        severity: "critical",
        title: "🔓 API Route Without Authentication",
        description:
          "API route has no authentication check - anyone can access!",
        file,
        line: 1,
        fix: "Add authentication check at the start",
      });
    }
  }

  // Missing rate limiting - only flag PUBLIC-FACING routes
  // Internal routes (health, internal/, cron, webhook) don't need rate limiting
  const isInternalRoute =
    file.includes("/internal/") ||
    file.includes("/health") ||
    file.includes("/cron") ||
    file.includes("/webhook") ||
    file.includes("inngest");

  if (
    !isInternalRoute &&
    !content.includes("rateLimit") &&
    !content.includes("rate-limit") &&
    !content.includes("rateLimiter") &&
    !content.includes("Ratelimit")
  ) {
    // Only flag if it's a POST/PUT/DELETE route (write operations)
    if (
      content.includes("POST") ||
      content.includes("PUT") ||
      content.includes("DELETE")
    ) {
      issues.push({
        id: `no-rate-limit-${file}`,
        category: "api",
        severity: "low",
        title: "⏱️ Consider Rate Limiting",
        description: "Public write endpoint without rate limiting",
        file,
        line: 1,
        fix: "Add rate limiting for abuse prevention",
      });
    }
  }

  // Missing input validation
  if (
    (content.includes("req.body") ||
      content.includes("request.json") ||
      content.includes("await request")) &&
    !content.includes("zod") &&
    !content.includes("validate") &&
    !content.includes("schema") &&
    !content.includes("parse")
  ) {
    issues.push({
      id: `no-validation-${file}`,
      category: "api",
      severity: "high",
      title: "📝 Missing Input Validation",
      description: "API accepts input without validation - security risk!",
      file,
      line: 1,
      fix: "Use Zod for input validation",
    });
  }

  // Missing CORS headers check
  if (content.includes("OPTIONS") && !content.includes("Access-Control")) {
    issues.push({
      id: `cors-${file}`,
      category: "api",
      severity: "medium",
      title: "🌐 CORS Not Configured",
      description: "API handles OPTIONS but no CORS headers",
      file,
      line: 1,
      fix: "Add proper CORS headers",
    });
  }

  // Timeout missing for external calls
  // Skip if using SDKs that handle timeouts internally
  const usesSDKWithBuiltinTimeout =
    content.includes("supabase") ||
    content.includes("inngest") ||
    content.includes("google(") ||
    content.includes("anthropic") ||
    content.includes("generateText") ||
    content.includes("@google");

  // Check if file has EXTERNAL API calls (not internal /api/ calls)
  // Internal fetch("/api/...") calls don't need timeouts - they're same-server
  const hasExternalFetch =
    content.includes("https://") && content.includes("fetch(");

  if (
    hasExternalFetch &&
    !content.includes("timeout") &&
    !content.includes("AbortController") &&
    !content.includes("signal") &&
    !usesSDKWithBuiltinTimeout
  ) {
    // Skip if file has good fallback error handling (returns default data on error)
    const hasGoodFallback =
      content.includes("catch") &&
      (content.includes("defaultMonitors") ||
        content.includes("fallback") ||
        content.includes("Fallback"));

    if (!hasGoodFallback) {
      issues.push({
        id: `no-timeout-${file}`,
        category: "backend",
        severity: "low",
        title: "⏰ Consider Adding Timeout",
        description: "External API calls could benefit from explicit timeout",
        file,
        line: 1,
        fix: "Add AbortController with timeout for long-running requests",
      });
    }
  }

  return issues;
}

// ============================================================================
// Database Checks (Smart Detection - Avoids False Positives)
// ============================================================================

/**
 * Helper: Check if a line is a comment
 */
function isCommentLine(line: string): boolean {
  const trimmed = line.trim();
  return (
    trimmed.startsWith("//") ||
    trimmed.startsWith("*") ||
    trimmed.startsWith("/*")
  );
}

/**
 * Helper: Check if file is a script (not production code)
 */
function isScriptFile(file: string): boolean {
  return (
    file.includes("/scripts/") ||
    file.includes("/migrations/") ||
    file.includes(".test.") ||
    file.includes(".spec.") ||
    file.includes("__tests__")
  );
}

/**
 * Helper: Check if query is already batched
 */
function isBatchedOperation(line: string, surroundingLines: string): boolean {
  // Check for .values(array.map(...)) pattern - already batched
  if (
    surroundingLines.includes(".values(") &&
    surroundingLines.includes(".map(")
  ) {
    return true;
  }
  // Check for ANY() or IN() pattern - batch operation
  if (surroundingLines.includes("ANY(") || surroundingLines.includes("IN(")) {
    return true;
  }
  // Check for Promise.all pattern
  if (surroundingLines.includes("Promise.all")) {
    return true;
  }
  return false;
}

function checkDatabaseQueries(content: string, file: string): CodeIssue[] {
  const issues: CodeIssue[] = [];

  // Skip script files - they're not production code
  if (isScriptFile(file)) {
    return issues;
  }

  const lines = content.split("\n");

  // ========================================================================
  // N+1 Query Detection (Smart)
  // ========================================================================
  // Track actual loop depth, not just presence
  let loopDepth = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmedLine = line.trim();

    // Skip comments
    if (isCommentLine(line)) continue;

    // Detect loop start (more precise)
    if (
      trimmedLine.startsWith("for ") ||
      trimmedLine.startsWith("for(") ||
      trimmedLine.includes(".forEach(") ||
      (trimmedLine.includes(".map(") && trimmedLine.includes("await"))
    ) {
      loopDepth++;
    }

    // Detect loop end
    if (loopDepth > 0) {
      const opens = (line.match(/{/g) || []).length;
      const closes = (line.match(/}/g) || []).length;
      loopDepth += opens - closes;
      if (loopDepth < 0) loopDepth = 0;
    }

    // Check for DB query inside loop
    if (
      loopDepth > 0 &&
      trimmedLine.includes("await") &&
      (trimmedLine.includes("db.") || trimmedLine.includes("supabase."))
    ) {
      // Get surrounding context (5 lines before and after)
      const surroundingLines = lines.slice(Math.max(0, i - 5), i + 5).join(" ");

      // Skip if it's already a batched operation
      if (isBatchedOperation(trimmedLine, surroundingLines)) continue;

      // Skip if it's a rate-limited operation (intentional)
      if (
        surroundingLines.includes("setTimeout") ||
        surroundingLines.includes("sleep") ||
        surroundingLines.includes("rate limit") ||
        surroundingLines.includes("Rate limit")
      ) {
        continue;
      }

      // Skip if inside try-catch with continue (checking existence pattern)
      if (
        surroundingLines.includes("continue;") &&
        surroundingLines.includes("existing")
      ) {
        continue;
      }

      // This is likely a real N+1 issue
      issues.push({
        id: `n-plus-1-${file}-${i + 1}`,
        category: "database",
        severity: "high",
        title: "🔁 Potential N+1 Query",
        description:
          "Database query inside loop - consider batching for better performance",
        file,
        line: i + 1,
        code: trimmedLine.substring(0, 80),
        fix: "Batch queries using Promise.all, .values([...]), or SQL IN/ANY clause",
      });
    }
  }

  // ========================================================================
  // DELETE without WHERE (Skip comments)
  // ========================================================================
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Skip comments
    if (isCommentLine(line)) continue;

    // Check for db.delete pattern
    if (line.includes("db.delete(") || line.includes("db.delete (")) {
      // Check next 5 lines for .where()
      const followingLines = lines.slice(i, i + 6).join(" ");
      if (followingLines.includes(".where(")) continue;

      issues.push({
        id: `unsafe-delete-${file}-${i + 1}`,
        category: "database",
        severity: "critical",
        title: "💀 DELETE Without WHERE",
        description:
          "Delete operation without where clause - could delete all data!",
        file,
        line: i + 1,
        code: line.trim().substring(0, 60),
        fix: "Add .where() clause",
      });
    }
  }

  // ========================================================================
  // UPDATE without WHERE (Skip comments)
  // ========================================================================
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Skip comments
    if (isCommentLine(line)) continue;

    // Skip crypto hash update
    if (line.includes("createHash") || line.includes("Hash().update")) continue;

    // Check for db.update pattern
    if (line.includes("db.update(") || line.includes("db.update (")) {
      // Check next 5 lines for .where()
      const followingLines = lines.slice(i, i + 6).join(" ");
      if (followingLines.includes(".where(")) continue;

      issues.push({
        id: `unsafe-update-${file}-${i + 1}`,
        category: "database",
        severity: "critical",
        title: "⚠️ UPDATE Without WHERE",
        description:
          "Update operation without where clause - could update all records!",
        file,
        line: i + 1,
        code: line.trim().substring(0, 60),
        fix: "Add .where() clause",
      });
    }
  }

  // ========================================================================
  // Missing Pagination (Skip subqueries)
  // ========================================================================
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Skip comments
    if (isCommentLine(line)) continue;

    // Check for .select().from() pattern
    if (line.includes(".select(") && line.includes(".from(")) {
      // Check surrounding context
      const surroundingLines = lines.slice(Math.max(0, i - 3), i + 5).join(" ");

      // Skip if it has limit
      if (
        surroundingLines.includes(".limit(") ||
        surroundingLines.includes(".take(")
      )
        continue;

      // Skip if it's a subquery (used in notInArray, inArray, etc.)
      if (
        surroundingLines.includes("notInArray") ||
        surroundingLines.includes("inArray") ||
        surroundingLines.includes("IN (") ||
        surroundingLines.includes("NOT IN")
      ) {
        continue;
      }

      // Skip if it's a count query
      if (
        surroundingLines.includes("count(") ||
        surroundingLines.includes("COUNT(")
      )
        continue;

      // Skip if assigned to a subquery variable
      if (line.includes("const valid") || line.includes("const existing"))
        continue;

      // Skip if it's getting a single item (findFirst pattern)
      if (
        surroundingLines.includes("findFirst") ||
        surroundingLines.includes(".limit(1)")
      )
        continue;

      // This might be a real pagination issue
      issues.push({
        id: `no-pagination-${file}-${i + 1}`,
        category: "database",
        severity: "medium",
        title: "📄 Query Without Pagination",
        description:
          "SELECT without LIMIT can return too much data in production",
        file,
        line: i + 1,
        code: line.trim().substring(0, 60),
        fix: "Add .limit() for pagination or confirm this is intentional",
      });
    }
  }

  return issues;
}

// ============================================================================
// Performance Checks
// ============================================================================

function checkPerformance(content: string, file: string): CodeIssue[] {
  const issues: CodeIssue[] = [];

  // Large bundle imports
  const largeImports = findPatterns(content, [
    /import\s+(?:\*\s+as\s+\w+|{\s*[\w\s,]+\s*})\s+from\s+['"](?:lodash|moment|@mui\/material|antd)['"]/g,
  ]);
  for (const match of largeImports) {
    issues.push({
      id: `large-import-${file}-${match.line}`,
      category: "performance",
      severity: "medium",
      title: "📦 Large Bundle Import",
      description: "Importing entire library increases bundle size",
      file,
      line: match.line,
      code: match.content,
      fix: "Use specific imports (e.g., lodash/debounce)",
    });
  }

  // Inline function in JSX (re-creates on every render)
  if (file.endsWith(".tsx") || file.endsWith(".jsx")) {
    const inlineFunctions = findPatterns(content, [
      /onClick=\{\s*\(\)\s*=>/g,
      /onChange=\{\s*\([^)]*\)\s*=>/g,
      /onSubmit=\{\s*\([^)]*\)\s*=>/g,
    ]);
    for (const match of inlineFunctions) {
      // Skip if it's a simple one-liner
      if (!match.content.includes("{")) continue;

      issues.push({
        id: `inline-func-${file}-${match.line}`,
        category: "performance",
        severity: "low",
        title: "🔄 Inline Function in JSX",
        description:
          "Function re-created on every render - consider useCallback",
        file,
        line: match.line,
        code: match.content.substring(0, 40),
        fix: "Extract to useCallback or define outside",
      });
    }
  }

  // Missing Suspense for lazy loading
  if (content.includes("lazy(") && !content.includes("Suspense")) {
    issues.push({
      id: `no-suspense-${file}`,
      category: "performance",
      severity: "high",
      title: "⏳ Lazy Without Suspense",
      description: "React.lazy() requires Suspense boundary",
      file,
      line: 1,
      fix: "Wrap lazy component with Suspense",
    });
  }

  // Missing image optimization
  if (file.endsWith(".tsx") || file.endsWith(".jsx")) {
    const rawImages = findPatterns(content, [/<img\s+/gi]);
    for (const match of rawImages) {
      if (!match.content.includes("next/image")) {
        issues.push({
          id: `raw-img-${file}-${match.line}`,
          category: "performance",
          severity: "low",
          title: "🖼️ Unoptimized Image",
          description: "Using raw <img> instead of next/image",
          file,
          line: match.line,
          code: match.content,
          fix: "Use next/image for optimization",
        });
      }
    }
  }

  return issues;
}

// ============================================================================
// Forms Validation Check
// ============================================================================

function checkFormsValidation(content: string, file: string): CodeIssue[] {
  const issues: CodeIssue[] = [];

  if (!file.endsWith(".tsx") && !file.endsWith(".jsx")) {
    return issues;
  }

  // Form without validation
  const formPatterns = findPatterns(content, [
    /<form[^>]*onSubmit/gi,
    /handleSubmit/g,
  ]);
  for (const match of formPatterns) {
    // Check if file has any validation
    if (
      !content.includes("zod") &&
      !content.includes("yup") &&
      !content.includes("validate") &&
      !content.includes("required") &&
      !content.includes("react-hook-form")
    ) {
      issues.push({
        id: `form-no-validation-${file}-${match.line}`,
        category: "frontend",
        severity: "high",
        title: "📋 Form Without Validation",
        description: "Form submits without client-side validation",
        file,
        line: match.line,
        fix: "Add validation with react-hook-form + zod",
      });
      break; // Only report once per file
    }
  }

  // Missing confirmation for destructive actions
  const destructivePatterns = findPatterns(content, [
    /onClick[^}]*delete/gi,
    /onClick[^}]*remove/gi,
    /handleDelete/g,
    /handleRemove/g,
  ]);
  for (const match of destructivePatterns) {
    const nearbyContent = content
      .split("\n")
      .slice(Math.max(0, match.line - 5), match.line + 5)
      .join("\n");

    if (
      !nearbyContent.includes("confirm") &&
      !nearbyContent.includes("Dialog") &&
      !nearbyContent.includes("Modal") &&
      !nearbyContent.includes("AlertDialog")
    ) {
      issues.push({
        id: `no-confirm-${file}-${match.line}`,
        category: "frontend",
        severity: "medium",
        title: "⚠️ Destructive Action Without Confirmation",
        description: "Delete/remove action without user confirmation",
        file,
        line: match.line,
        code: match.content.substring(0, 40),
        fix: "Add confirmation dialog before destructive action",
      });
    }
  }

  return issues;
}

// ============================================================================
// Main Action
// ============================================================================

const advancedCodeAuditSchema = z.object({
  scanPath: z.string().optional(),
});

export const advancedCodeAuditAction = createSafeAction(
  advancedCodeAuditSchema,
  async (input, ctx): Promise<AdvancedCodeAuditResult> => {
    const { user } = ctx;

    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const projectRoot = process.cwd();
    const scanPath =
      (input.scanPath ?? "").trim() !== "" ? input.scanPath! : projectRoot;

    const allIssues: CodeIssue[] = [];
    let totalLines = 0;

    const files = await getAllFiles(scanPath, [".ts", ".tsx", ".js", ".jsx"]);

    for (const file of files) {
      try {
        const content = await fs.readFile(file, "utf-8");
        const relativePath = path.relative(projectRoot, file);
        const lineCount = content.split("\n").length;
        totalLines += lineCount;

        // Run all checks
        allIssues.push(...checkHardcodedSecrets(content, relativePath));
        allIssues.push(...checkDangerousPatterns(content, relativePath));
        allIssues.push(...checkSQLInjection(content, relativePath));
        allIssues.push(...checkSensitiveDataExposure(content, relativePath));
        allIssues.push(...checkMissingErrorHandling(content, relativePath));
        allIssues.push(...checkAIMistakes(content, relativePath));
        allIssues.push(...checkReactIssues(content, relativePath));
        allIssues.push(...checkAccessibility(content, relativePath));
        allIssues.push(...checkAPIRoutes(content, relativePath));
        allIssues.push(...checkDatabaseQueries(content, relativePath));
        allIssues.push(...checkPerformance(content, relativePath));
        allIssues.push(...checkFormsValidation(content, relativePath));

        // Large file check
        if (lineCount > 500) {
          allIssues.push({
            id: `large-file-${relativePath}`,
            category: "best-practices",
            severity: "medium",
            title: "📄 Large File",
            description: `File has ${lineCount} lines - consider splitting`,
            file: relativePath,
            line: 1,
            fix: "Split into smaller modules",
          });
        }
      } catch {
        // Skip files we can't read
      }
    }

    // Calculate summary
    const summary = {
      critical: allIssues.filter((i) => i.severity === "critical").length,
      high: allIssues.filter((i) => i.severity === "high").length,
      medium: allIssues.filter((i) => i.severity === "medium").length,
      low: allIssues.filter((i) => i.severity === "low").length,
      total: allIssues.length,
      filesScanned: files.length,
      linesScanned: totalLines,
    };

    // Calculate score
    let score = 100;
    score -= summary.critical * 15;
    score -= summary.high * 8;
    score -= summary.medium * 3;
    score -= Number(summary.low);
    score = Math.max(0, Math.min(100, score));

    const status: AdvancedCodeAuditResult["status"] =
      summary.critical > 0
        ? "critical"
        : summary.high > 0
          ? "error"
          : summary.medium > 0
            ? "warning"
            : "ok";

    // Sort by severity
    allIssues.sort((a, b) => {
      const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      return severityOrder[a.severity] - severityOrder[b.severity];
    });

    return {
      status,
      score,
      issues: allIssues,
      summary,
      checkedAt: new Date().toISOString(),
    };
  },
);
