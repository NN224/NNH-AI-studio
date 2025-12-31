import fs from 'fs';
import { glob } from 'glob';

// ==========================================
// 🛡️ NNH AI STUDIO - ARCHITECTURE AUDITOR
// ==========================================

const COLORS = {
  reset: "\x1b[0m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
};

let errorCount = 0;
let warningCount = 0;

function logError(file: string, line: number, message: string) {
  console.log(`${COLORS.red}❌ ERROR in ${file}:${line}${COLORS.reset}`);
  console.log(`   ${message}`);
  errorCount++;
}

function logWarning(file: string, line: number, message: string) {
  console.log(`${COLORS.yellow}⚠️  WARNING in ${file}:${line}${COLORS.reset}`);
  console.log(`   ${message}`);
  warningCount++;
}

async function scanFiles() {
  console.log(`${COLORS.blue}🔍 Starting Architecture Audit...${COLORS.reset}\n`);

  const files = await glob('{app,lib,components,hooks}/**/*.{ts,tsx}', { ignore: 'node_modules/**' });

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf-8');
    const lines = content.split('\n');
    const isClientComponent = content.includes('"use client"') || content.includes("'use client'");

    // ---------------------------------------------------------
    // Rule 1: Safe Action Context (Strict Mode)
    // ---------------------------------------------------------
    if (file.includes('actions/')) {
      if (content.includes('createSafeAction')) {
        const regexOldSignature = /async\s*\(\s*\w+\s*,\s*user\s*\)/g;
        if (regexOldSignature.test(content)) {
           lines.forEach((line, idx) => {
             if (regexOldSignature.test(line)) {
               logError(file, idx + 1, "Detected OLD Safe Action signature: `async (input, user)`. MUST use `async (input, ctx)`.");
             }
           });
        }
      }
    }

    // ---------------------------------------------------------
    // Rule 2: Anti-Duplication in Locations Actions (NEW 🌟)
    // ---------------------------------------------------------
    // Ensure locations action doesn't try to read Google API data directly (should use Inngest for reads)
    if (file.includes('app/actions/locations.ts')) {
        // Check for direct googleapis library imports (not API URLs or legitimate writes)
        const hasGoogleApiImports = content.includes('import.*googleapis') ||
            (content.includes('fetch(') && content.includes('GET') && !content.includes('inngest'));
        if (hasGoogleApiImports) {
            logError(file, 1, "Architecture Violation: `app/actions/locations.ts` should NOT read data directly from Google API. Trigger an Inngest event instead.");
        }
    }

    // ---------------------------------------------------------
    // Rule 3: Vector Dimensions Safety (NEW 🌟)
    // ---------------------------------------------------------
    // Prevent accidental usage of OpenAI dimensions (1536) when we use Gemini (768)
    if (file.includes('lib/db/schema.ts')) {
        lines.forEach((line, idx) => {
            if (line.includes('1536')) {
                logWarning(file, idx + 1, "Vector dimension '1536' detected. Ensure this is intentional. Our Gemini model uses 768.");
            }
        });
    }

    // ---------------------------------------------------------
    // Rule 4: Client Component Purity
    // ---------------------------------------------------------
    if (isClientComponent) {
        if (content.includes('import { db }')) {
            lines.forEach((line, idx) => {
                if (line.includes('import { db }')) {
                    logError(file, idx + 1, "Client Component importing Server DB directly! This will break the build.");
                }
            });
        }
        // Check for exposing secrets
        if (content.includes('process.env.') && !content.includes('NEXT_PUBLIC_')) {
             lines.forEach((line, idx) => {
                // Ignore standard NODE_ENV checks
                if (line.includes('process.env.') && !line.includes('NEXT_PUBLIC_') && !line.includes('NODE_ENV')) {
                    logWarning(file, idx + 1, "Potential Secret Leak: Client component accessing non-public env var.");
                }
            });
        }
    }

    // ---------------------------------------------------------
    // Rule 5: No 'any' usage (Code Quality)
    // ---------------------------------------------------------
    // We want to be strict about types
    // Skip audit/scanner files that contain patterns as strings (not actual usage)
    if (!file.includes('code-quality') && !file.includes('code-audit') && !file.includes('audit.ts')) {
      lines.forEach((line, idx) => {
          // Skip if it's inside a string (grep command, message, etc.)
          const isInString = (line.includes('"') && (line.includes('": any') || line.includes('"as any'))) ||
                            (line.includes("'") && (line.includes("': any") || line.includes("'as any"))) ||
                            line.includes('`') && (line.includes('`: any') || line.includes('`as any'));
          if ((line.includes(': any') || line.includes('as any')) &&
              !line.trim().startsWith('//') &&
              !isInString) {
               logWarning(file, idx + 1, "Usage of `any` detected. Try to use `unknown` or a specific type.");
          }
      });
    }

    // ---------------------------------------------------------
    // Rule 6: No console.log in Production
    // ---------------------------------------------------------
    if (content.includes('console.log')) {
        // Skip: scripts, routes (API logs are ok), inngest, audit/scanner files
        if (!file.includes('scripts/') && !file.includes('route.ts') && !file.includes('inngest') &&
            !file.includes('code-quality') && !file.includes('code-audit') && !file.includes('audit.ts')) {
             lines.forEach((line, idx) => {
             // Skip if it's inside a string (message, grep pattern, etc.)
             const isInString = line.includes('"console.log') || line.includes("'console.log") || line.includes('`console.log');
             if (line.includes('console.log') && !line.trim().startsWith('//') && !isInString) {
               logWarning(file, idx + 1, "Leftover `console.log` detected. Use a logger or remove.");
             }
           });
        }
    }
  }

  console.log(`\n${COLORS.blue}========================================${COLORS.reset}`);
  if (errorCount > 0) {
    console.log(`${COLORS.red}❌ FAILED: ${errorCount} Critical Errors found.${COLORS.reset}`);
    console.log(`${COLORS.yellow}⚠️  Warnings: ${warningCount}${COLORS.reset}`);
    process.exit(1);
  } else {
    console.log(`${COLORS.green}✅ PASSED: Architecture is sound.${COLORS.reset}`);
    if (warningCount > 0) console.log(`${COLORS.yellow}⚠️  Warnings: ${warningCount}${COLORS.reset}`);
    process.exit(0);
  }
}

scanFiles().catch(console.error);