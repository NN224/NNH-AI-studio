#!/usr/bin/env ts-node
/**
 * 🛡️ NNH AI Studio - Full Audit Translation Checker (Unlimited)
 * * يعرض كل التفاصيل بدون اختصار
 * * يحفظ التقرير في ملف نصي لسهولة المراجعة
 * * يتجاهل المصطلحات البرمجية بدقة أعلى
 */

import * as fs from "fs";
import * as path from "path";

// ═══════════════════════════════════════════════════════════════════════════
// ⚙️ CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

const CONFIG = {
  scanDirs: ["app", "components", "lib"],

  ignorePatterns: [
    "node_modules",
    ".next",
    ".git",
    "dist",
    "tests",
    "__tests__",
    "admin",
    "owner",
    "poster-designs",
    "scripts",
    ".test.",
    ".spec.",
    "layout.tsx",
    "providers.tsx",
    "registry.tsx",
    "route.ts",
    "middleware.ts", // استبعاد ملفات الباك اند البحتة
  ],

  // تم تحديث القائمة لاستبعاد كلمات برمجية ظهرت في تقريرك السابق
  ignoredTerms: [
    "NNH",
    "AI",
    "Studio",
    "Google",
    "SEO",
    "API",
    "URL",
    "ID",
    "UUID",
    "JSON",
    "PDF",
    "CSV",
    "HTML",
    "CSS",
    "JS",
    "TS",
    "Stripe",
    "Supabase",
    "©",
    "2024",
    "2025",
    "2026",
    "v1",
    "v2",
    "beta",
    "pro",
    "free",
    "px",
    "rem",
    "em",
    "vh",
    "vw",
    "gap-",
    "p-",
    "m-",
    "w-",
    "h-",
    "Promise",
    "void",
    "string",
    "number",
    "boolean",
    "any",
    "unknown",
    "React",
    "Next",
    "Metadata",
    "Viewport",
    "undefined",
    "null",
    "true",
    "false",
  ],
};

// ═══════════════════════════════════════════════════════════════════════════
// 🎨 UI HELPERS
// ═══════════════════════════════════════════════════════════════════════════

const c = {
  reset: "\x1b[0m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
  dim: "\x1b[2m",
  bold: "\x1b[1m",
};

// ═══════════════════════════════════════════════════════════════════════════
// 🧠 LOGIC
// ═══════════════════════════════════════════════════════════════════════════

function getAllFiles(dir: string): string[] {
  let results: string[] = [];
  try {
    const list = fs.readdirSync(dir);
    list.forEach((file) => {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);

      const isIgnored = CONFIG.ignorePatterns.some(
        (pattern) =>
          filePath.includes(path.sep + pattern) || file.includes(pattern),
      );

      if (isIgnored) return;

      if (stat && stat.isDirectory()) {
        results = results.concat(getAllFiles(filePath));
      } else {
        if (file.match(/\.(tsx|ts|jsx|js)$/)) {
          results.push(filePath);
        }
      }
    });
  } catch (e) {
    // Ignore errors for non-existent dirs
  }
  return results;
}

function getJsonKeys(obj: any, prefix = ""): string[] {
  let keys: string[] = [];
  for (const key in obj) {
    if (typeof obj[key] === "object" && obj[key] !== null) {
      keys = keys.concat(
        getJsonKeys(obj[key], prefix ? `${prefix}.${key}` : key),
      );
    } else {
      keys.push(prefix ? `${prefix}.${key}` : key);
    }
  }
  return keys;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🚀 MAIN EXECUTION
// ═══════════════════════════════════════════════════════════════════════════

async function main() {
  console.log(
    `\n${c.bold}${c.cyan}🕵️  FULL TRANSLATION AUDIT (NO LIMITS)...${c.reset}\n`,
  );

  // 1. Load Translation Files
  const enPath = path.join(process.cwd(), "messages", "en.json");
  const arPath = path.join(process.cwd(), "messages", "ar.json");

  if (!fs.existsSync(enPath) || !fs.existsSync(arPath)) {
    console.error(`${c.red}❌ Translation files missing.${c.reset}`);
    process.exit(1);
  }

  const enJson = JSON.parse(fs.readFileSync(enPath, "utf8"));
  const enKeys = new Set(getJsonKeys(enJson));

  // 2. Scan Codebase
  let filesScanned = 0;
  const hardcodedStrings: { text: string; file: string; line: number }[] = [];

  const files = CONFIG.scanDirs.flatMap((dir) =>
    getAllFiles(path.join(process.cwd(), dir)),
  );

  files.forEach((filePath) => {
    filesScanned++;
    const content = fs.readFileSync(filePath, "utf8");
    const lines = content.split("\n");
    const relPath = path.relative(process.cwd(), filePath);

    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (
        trimmed.startsWith("//") ||
        trimmed.startsWith("import") ||
        trimmed.includes("console.")
      )
        return;

      // Regex to find text between tags
      const jsxTextRegex = />\s*([^<>{}\n]+)\s*</g;
      let textMatch;
      while ((textMatch = jsxTextRegex.exec(line)) !== null) {
        const text = textMatch[1].trim();

        if (
          text.length > 2 &&
          !/^\d+$/.test(text) &&
          !/^[^\w]+$/.test(text) &&
          !CONFIG.ignoredTerms.some(
            (term) => text === term || text.startsWith(term),
          )
        ) {
          hardcodedStrings.push({ text, file: relPath, line: idx + 1 });
        }
      }

      // Regex for placeholders
      const placeholderRegex = /placeholder=["']([^"'{}\n]+)["']/g;
      while ((textMatch = placeholderRegex.exec(line)) !== null) {
        const text = textMatch[1].trim();
        if (text.length > 3 && !CONFIG.ignoredTerms.includes(text)) {
          hardcodedStrings.push({
            text: `[Placeholder] ${text}`,
            file: relPath,
            line: idx + 1,
          });
        }
      }
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // 📝 REPORT GENERATION
  // ═══════════════════════════════════════════════════════════════════════════

  // Group by file
  const byFile = hardcodedStrings.reduce(
    (acc, curr) => {
      acc[curr.file] = acc[curr.file] || [];
      acc[curr.file].push(curr);
      return acc;
    },
    {} as Record<string, typeof hardcodedStrings>,
  );

  let outputBuffer = `TRANSLATION AUDIT REPORT\nGenerated at: ${new Date().toLocaleString()}\n\n`;
  outputBuffer += `Total Files Scanned: ${filesScanned}\n`;
  outputBuffer += `Files with Issues: ${Object.keys(byFile).length}\n`;
  outputBuffer += `Total Untranslated Strings: ${hardcodedStrings.length}\n`;
  outputBuffer += `=================================================\n\n`;

  // Print to Console (ALL DETAILS) & Buffer
  if (hardcodedStrings.length > 0) {
    console.log(
      `${c.bold}Found ${hardcodedStrings.length} untranslated strings in ${Object.keys(byFile).length} files:${c.reset}\n`,
    );

    Object.entries(byFile).forEach(([file, items]) => {
      const fileHeader = `📄 ${file} (${items.length} items)`;
      console.log(`${c.yellow}${fileHeader}${c.reset}`);
      outputBuffer += `${file}\n`;

      items.forEach((i) => {
        const lineInfo = `   LINE ${i.line}: "${i.text}"`;
        console.log(lineInfo);
        outputBuffer += `${lineInfo}\n`;
      });
      console.log(""); // Empty line between files
      outputBuffer += "\n";
    });

    // Save to file
    fs.writeFileSync("translation-audit.txt", outputBuffer);
    console.log(
      `${c.green}${c.bold}✅ Full report saved to 'translation-audit.txt'${c.reset}`,
    );
    process.exit(1); // Exit 1 to indicate work needed
  } else {
    console.log(`${c.green}✅ CLEAN! No hardcoded strings found.${c.reset}`);
    process.exit(0);
  }
}

main().catch(console.error);
