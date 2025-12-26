import fs from 'fs';
import path from 'path';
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

  // Get all TypeScript files in app and lib
  const files = await glob('{app,lib,components,hooks}/**/*.{ts,tsx}', { ignore: 'node_modules/**' });

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf-8');
    const lines = content.split('\n');

    // Rule 1: Safe Action Context (The Critical One)
    // Checks if createSafeAction is used with the old signature (input, user)
    if (file.includes('actions/')) {
      if (content.includes('createSafeAction')) {
        const regexOldSignature = /async\s*\(\s*\w+\s*,\s*user\s*\)/g;
        if (regexOldSignature.test(content)) {
           // Find line number
           lines.forEach((line, idx) => {
             if (regexOldSignature.test(line)) {
               logError(file, idx + 1, "Detected OLD Safe Action signature: `async (input, user)`. MUST use `async (input, ctx)`.");
             }
           });
        }
      }
    }

    // Rule 2: No direct DB imports in Actions (Should use ctx.db)
    if (file.includes('actions/') && !file.includes('sync')) {
      if (content.includes('import { db } from "@/lib/db"')) {
         // Allow only if specific reasons, otherwise warn
         // This is stricter, maybe too strict for now, let's keep it as warning
         logWarning(file, 1, "Direct DB import detected in Action. Prefer using `ctx.db` from SafeAction context.");
      }
    }

    // Rule 3: No console.log in Production Components (app/components)
    if (content.includes('console.log')) {
        // Skip server-side scripts or specific debug files
        if (!file.includes('scripts/') && !file.includes('route.ts')) {
             lines.forEach((line, idx) => {
             if (line.includes('console.log') && !line.trim().startsWith('//')) {
               logWarning(file, idx + 1, "Leftover `console.log` detected. Use a logger or remove.");
             }
           });
        }
    }

    // Rule 4: No Deprecated Functions
    if (content.includes('@deprecated')) {
       // Just info
    }
    
    // Rule 5: Ensure Client Components don't import Server-only modules (Basic check)
    if (content.includes('"use client"') || content.includes("'use client'")) {
        if (content.includes('import { db }')) {
            lines.forEach((line, idx) => {
                if (line.includes('import { db }')) {
                    logError(file, idx + 1, "Client Component importing Server DB directly! This will break build.");
                }
            });
        }
    }
  }

  console.log(`\n${COLORS.blue}========================================${COLORS.reset}`);
  console.log(`Audit Complete.`);
  if (errorCount > 0) {
    console.log(`${COLORS.red}FAILED: ${errorCount} Critical Errors found.${COLORS.reset}`);
    console.log(`${COLORS.yellow}Warnings: ${warningCount}${COLORS.reset}`);
    process.exit(1); // Exit with error code
  } else {
    console.log(`${COLORS.green}✅ PASSED: No critical architectural issues found.${COLORS.reset}`);
    console.log(`${COLORS.yellow}Warnings: ${warningCount}${COLORS.reset}`);
    process.exit(0);
  }
}

scanFiles();