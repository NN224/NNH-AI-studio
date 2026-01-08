#!/usr/bin/env npx ts-node

/**
 * 🌐 NNH AI Studio - i18n String Extractor
 *
 * This script scans the entire codebase and extracts English strings
 * for internationalization purposes.
 *
 * Usage: npx ts-node scripts/extract-i18n-strings.ts
 *
 * Output: messages/en.json
 */

import * as fs from "fs";
import * as path from "path";
import * as readline from "readline";

// ═══════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

const CONFIG = {
  // Directories to scan
  scanDirs: ["app", "components", "lib"],

  // File extensions to process
  extensions: [".tsx", ".ts", ".jsx", ".js"],

  // Directories to skip
  skipDirs: [
    "node_modules",
    ".next",
    ".git",
    "dist",
    "build",
    "__tests__",
    "tests",
  ],

  // Files to skip
  skipFiles: [
    ".d.ts",
    ".test.ts",
    ".test.tsx",
    ".spec.ts",
    ".spec.tsx",
    "schema.ts", // Database schemas
    "types.ts", // Type definitions
  ],

  // Output file
  outputFile: "messages/en.json",

  // Minimum string length to extract
  minStringLength: 2,

  // Maximum string length (skip very long strings like base64, etc.)
  maxStringLength: 500,
};

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

interface ExtractedString {
  key: string;
  value: string;
  file: string;
  line: number;
  context: string;
}

interface CategoryStrings {
  [key: string]: string | CategoryStrings;
}

// ═══════════════════════════════════════════════════════════════════════════
// PATTERNS TO MATCH
// ═══════════════════════════════════════════════════════════════════════════

// Patterns that indicate user-facing strings
const USER_FACING_PATTERNS = [
  // JSX text content: >Text here<
  />([^<>{}`$]+)</g,

  // Title, label, placeholder, etc. attributes
  /(?:title|label|placeholder|alt|aria-label|description|message|text|heading|subtitle|hint|tooltip|errorMessage|successMessage)=["'`]([^"'`]+)["'`]/gi,

  // Button text patterns
  /<Button[^>]*>([^<]+)<\/Button>/gi,
  /<button[^>]*>([^<]+)<\/button>/gi,

  // Heading patterns
  /<h[1-6][^>]*>([^<]+)<\/h[1-6]>/gi,

  // Paragraph patterns
  /<p[^>]*>([^<]+)<\/p>/gi,

  // Span with text
  /<span[^>]*>([^<]+)<\/span>/gi,

  // Label patterns
  /<Label[^>]*>([^<]+)<\/Label>/gi,
  /<label[^>]*>([^<]+)<\/label>/gi,

  // Toast messages
  /toast(?:\.success|\.error|\.info|\.warning|\.loading)?\s*\(\s*["'`]([^"'`]+)["'`]/gi,
  /sonner.*["'`]([^"'`]+)["'`]/gi,

  // Error messages
  /throw\s+new\s+Error\s*\(\s*["'`]([^"'`]+)["'`]/gi,
  /error:\s*["'`]([^"'`]+)["'`]/gi,

  // Console messages (for debugging, but might need translation)
  /console\.(log|error|warn|info)\s*\(\s*["'`]([^"'`]+)["'`]/gi,

  // Alert/Confirm dialogs
  /(?:alert|confirm)\s*\(\s*["'`]([^"'`]+)["'`]/gi,

  // Form validation messages
  /(?:message|required|min|max):\s*["'`]([^"'`]+)["'`]/gi,

  // Zod validation messages
  /\.(?:min|max|email|url|regex)\s*\([^,)]*,\s*["'`]([^"'`]+)["'`]/gi,

  // Object properties that are likely labels
  /(?:name|title|label|description|message|text|placeholder|hint):\s*["'`]([^"'`]+)["'`]/gi,
];

// Patterns to SKIP (code, not user-facing)
const SKIP_PATTERNS = [
  // Import/export statements
  /^import\s/,
  /^export\s/,

  // URLs and paths
  /^https?:\/\//i,
  /^\/api\//,
  /^\//,
  /^\.{1,2}\//,

  // CSS classes
  /^[a-z-]+:/, // Tailwind prefixes
  /^bg-|^text-|^flex|^grid|^p-|^m-|^w-|^h-|^border|^rounded|^shadow/,

  // Code identifiers
  /^[a-z]+[A-Z]/, // camelCase
  /^[A-Z][a-z]+[A-Z]/, // PascalCase
  /^[A-Z_]+$/, // CONSTANTS
  /^[a-z_]+$/, // snake_case (short)

  // Database/API identifiers
  /^[a-z]+_[a-z]+/i, // snake_case columns
  /Id$|_id$/,

  // File extensions
  /\.[a-z]{2,4}$/i,

  // JSON keys
  /^[a-z]+$/i, // Single lowercase word (likely a key)

  // Numbers and special
  /^\d+$/,
  /^[^a-zA-Z]+$/,

  // HTML entities
  /^&[a-z]+;$/i,

  // Common code strings
  /^(true|false|null|undefined|string|number|boolean|object|array)$/i,
  /^(GET|POST|PUT|DELETE|PATCH)$/,
  /^(asc|desc)$/i,

  // UUIDs
  /^[a-f0-9-]{36}$/i,

  // Dates
  /^\d{4}-\d{2}-\d{2}/,

  // Environment variables
  /^[A-Z_]+$/,

  // Color codes
  /^#[a-f0-9]{3,8}$/i,
  /^rgb|^hsl/i,
];

// ═══════════════════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

function shouldSkipString(str: string): boolean {
  const trimmed = str.trim();

  // Length checks
  if (trimmed.length < CONFIG.minStringLength) return true;
  if (trimmed.length > CONFIG.maxStringLength) return true;

  // Must contain at least one letter
  if (!/[a-zA-Z]/.test(trimmed)) return true;

  // Check skip patterns
  for (const pattern of SKIP_PATTERNS) {
    if (pattern.test(trimmed)) return true;
  }

  // Skip if it's mostly special characters
  const letterRatio =
    (trimmed.match(/[a-zA-Z]/g) || []).length / trimmed.length;
  if (letterRatio < 0.5) return true;

  return false;
}

function generateKey(str: string, file: string, category: string): string {
  // Create a key from the string
  const cleanStr = str
    .toLowerCase()
    .replace(/[^a-z0-9\s]/gi, "")
    .trim()
    .split(/\s+/)
    .slice(0, 4)
    .join("_");

  return `${category}.${cleanStr || "text"}`;
}

function getCategoryFromFile(filePath: string): string {
  const parts = filePath.split(path.sep);

  // Determine category based on path
  if (filePath.includes("/app/")) {
    const appIndex = parts.indexOf("app");
    if (parts[appIndex + 1] === "(dashboard)") {
      return parts[appIndex + 2] || "dashboard";
    }
    return parts[appIndex + 1]?.replace(/[()]/g, "") || "app";
  }

  if (filePath.includes("/components/")) {
    const compIndex = parts.indexOf("components");
    const subDir = parts[compIndex + 1];
    if (subDir && !subDir.includes(".")) {
      return `components.${subDir}`;
    }
    return "components";
  }

  if (filePath.includes("/lib/")) {
    return "lib";
  }

  return "common";
}

function cleanString(str: string): string {
  return str
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\\n/g, "\n")
    .replace(/\\t/g, "\t")
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'");
}

// ═══════════════════════════════════════════════════════════════════════════
// FILE SCANNER
// ═══════════════════════════════════════════════════════════════════════════

function getAllFiles(dir: string, files: string[] = []): string[] {
  const items = fs.readdirSync(dir);

  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      if (!CONFIG.skipDirs.includes(item)) {
        getAllFiles(fullPath, files);
      }
    } else if (stat.isFile()) {
      const ext = path.extname(item);
      if (CONFIG.extensions.includes(ext)) {
        const shouldSkip = CONFIG.skipFiles.some((skip) => item.endsWith(skip));
        if (!shouldSkip) {
          files.push(fullPath);
        }
      }
    }
  }

  return files;
}

// ═══════════════════════════════════════════════════════════════════════════
// STRING EXTRACTOR
// ═══════════════════════════════════════════════════════════════════════════

function extractStringsFromFile(filePath: string): ExtractedString[] {
  const content = fs.readFileSync(filePath, "utf-8");
  const lines = content.split("\n");
  const extracted: ExtractedString[] = [];
  const seen = new Set<string>();
  const category = getCategoryFromFile(filePath);

  // Process line by line for better context
  lines.forEach((line, index) => {
    // Skip comments
    if (line.trim().startsWith("//") || line.trim().startsWith("*")) return;

    // Extract strings using patterns
    for (const pattern of USER_FACING_PATTERNS) {
      // Reset lastIndex for global patterns
      pattern.lastIndex = 0;

      let match;
      while ((match = pattern.exec(line)) !== null) {
        // Get the captured group (usually group 1 or 2)
        const str = match[1] || match[2];
        if (!str) continue;

        const cleaned = cleanString(str);
        if (shouldSkipString(cleaned)) continue;
        if (seen.has(cleaned)) continue;

        seen.add(cleaned);

        const key = generateKey(cleaned, filePath, category);

        extracted.push({
          key,
          value: cleaned,
          file: filePath,
          line: index + 1,
          context: line.trim().substring(0, 100),
        });
      }
    }

    // Also extract simple quoted strings that look like user-facing text
    const simpleQuotes = line.matchAll(/["'`]([A-Z][^"'`]{2,100})["'`]/g);
    for (const match of simpleQuotes) {
      const str = match[1];
      if (!str) continue;

      const cleaned = cleanString(str);
      if (shouldSkipString(cleaned)) continue;
      if (seen.has(cleaned)) continue;

      // Only include if it starts with a capital letter and has spaces (likely a sentence)
      if (!/^[A-Z]/.test(cleaned) || !/\s/.test(cleaned)) continue;

      seen.add(cleaned);

      const key = generateKey(cleaned, filePath, category);

      extracted.push({
        key,
        value: cleaned,
        file: filePath,
        line: index + 1,
        context: line.trim().substring(0, 100),
      });
    }
  });

  return extracted;
}

// ═══════════════════════════════════════════════════════════════════════════
// JSON GENERATOR
// ═══════════════════════════════════════════════════════════════════════════

function organizeStrings(strings: ExtractedString[]): CategoryStrings {
  const result: CategoryStrings = {};
  const keyCount = new Map<string, number>();

  for (const item of strings) {
    const parts = item.key.split(".");
    let current = result;

    // Handle duplicate keys
    let baseKey = parts[parts.length - 1];
    const count = keyCount.get(item.key) || 0;
    keyCount.set(item.key, count + 1);
    if (count > 0) {
      baseKey = `${baseKey}_${count}`;
      parts[parts.length - 1] = baseKey;
    }

    // Build nested structure
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!current[part]) {
        current[part] = {};
      }
      current = current[part] as CategoryStrings;
    }

    current[parts[parts.length - 1]] = item.value;
  }

  return result;
}

function flattenStrings(strings: ExtractedString[]): Record<string, string> {
  const result: Record<string, string> = {};
  const keyCount = new Map<string, number>();

  for (const item of strings) {
    let key = item.key;

    // Handle duplicate keys
    const count = keyCount.get(key) || 0;
    keyCount.set(key, count + 1);
    if (count > 0) {
      key = `${key}_${count}`;
    }

    result[key] = item.value;
  }

  return result;
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN EXECUTION
// ═══════════════════════════════════════════════════════════════════════════

async function main() {
  console.log("\n🌐 NNH AI Studio - i18n String Extractor");
  console.log("═".repeat(50));

  const rootDir = process.cwd();
  const allStrings: ExtractedString[] = [];
  const fileCount = { scanned: 0, withStrings: 0 };

  // Scan all directories
  for (const scanDir of CONFIG.scanDirs) {
    const dirPath = path.join(rootDir, scanDir);
    if (!fs.existsSync(dirPath)) {
      console.log(`⚠️  Directory not found: ${scanDir}`);
      continue;
    }

    console.log(`\n📁 Scanning: ${scanDir}/`);
    const files = getAllFiles(dirPath);

    for (const file of files) {
      fileCount.scanned++;
      const relativePath = path.relative(rootDir, file);

      const strings = extractStringsFromFile(file);
      if (strings.length > 0) {
        fileCount.withStrings++;
        console.log(`   ✓ ${relativePath} (${strings.length} strings)`);
        allStrings.push(...strings);
      }
    }
  }

  // Generate output
  console.log("\n" + "═".repeat(50));
  console.log(`📊 Summary:`);
  console.log(`   Files scanned: ${fileCount.scanned}`);
  console.log(`   Files with strings: ${fileCount.withStrings}`);
  console.log(`   Total strings extracted: ${allStrings.length}`);

  if (allStrings.length === 0) {
    console.log("\n⚠️  No strings found to extract.");
    return;
  }

  // Create output directory
  const outputDir = path.dirname(CONFIG.outputFile);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
    console.log(`\n📁 Created directory: ${outputDir}/`);
  }

  // Ask user for format preference
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const format = await new Promise<string>((resolve) => {
    rl.question(
      "\n📝 Output format? (1) Nested  (2) Flat  [default: 2]: ",
      (answer) => {
        rl.close();
        resolve(answer.trim() || "2");
      },
    );
  });

  // Generate JSON
  let output: CategoryStrings | Record<string, string>;
  if (format === "1") {
    output = organizeStrings(allStrings);
  } else {
    output = flattenStrings(allStrings);
  }

  // Write output file
  const outputPath = path.join(rootDir, CONFIG.outputFile);
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), "utf-8");

  console.log(`\n✅ Output saved to: ${CONFIG.outputFile}`);
  console.log(`   Total keys: ${Object.keys(output).length}`);

  // Also create a detailed report
  const reportPath = path.join(rootDir, "messages/extraction-report.json");
  fs.writeFileSync(
    reportPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        stats: {
          filesScanned: fileCount.scanned,
          filesWithStrings: fileCount.withStrings,
          totalStrings: allStrings.length,
        },
        strings: allStrings.map((s) => ({
          key: s.key,
          value: s.value,
          file: s.file,
          line: s.line,
        })),
      },
      null,
      2,
    ),
    "utf-8",
  );

  console.log(`📋 Detailed report: messages/extraction-report.json`);
  console.log("\n🎉 Done! You can now use these strings for i18n.\n");
}

main().catch(console.error);
