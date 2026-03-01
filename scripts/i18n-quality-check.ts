#!/usr/bin/env npx tsx
/**
 * 🔍 i18n Quality Check for NNH AI Studio
 *
 * Checks for issues that translate-i18n.mjs doesn't catch:
 * 1. Placeholder mismatches ({name}, {count}, etc.)
 * 2. Empty or whitespace-only translations
 * 3. Untranslated text (English in Arabic file)
 * 4. ICU format errors (malformed plurals)
 *
 * Usage:
 *   npx tsx scripts/i18n-quality-check.ts           # Full check
 *   npx tsx scripts/i18n-quality-check.ts --fix     # Fix empty translations
 *   npx tsx scripts/i18n-quality-check.ts --json    # Output as JSON
 */

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Issue {
  type: "error" | "warning";
  category: "placeholder" | "empty" | "untranslated" | "icu_format";
  key: string;
  message: string;
  enValue?: string;
  arValue?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function flattenObject(
  obj: Record<string, unknown>,
  prefix = "",
): Map<string, string> {
  const result = new Map<string, string>();

  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;

    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      const nested = flattenObject(value as Record<string, unknown>, fullKey);
      for (const [k, v] of nested) {
        result.set(k, v);
      }
    } else if (typeof value === "string") {
      result.set(fullKey, value);
    }
  }

  return result;
}

function extractPlaceholders(text: string): Set<string> {
  const placeholders = new Set<string>();

  // Check if text contains ICU plural/select format
  const hasICU = /\{\w+,\s*(?:plural|select|selectordinal)\s*,/.test(text);

  if (hasICU) {
    // For ICU format, only extract the ICU variable names (before the comma)
    // e.g., {count, plural, =1 {item} other {items}} -> extract only "count"
    // The words inside {item} and {items} are labels, NOT placeholders
    const icuVarMatches = text.matchAll(
      /\{(\w+),\s*(?:plural|select|selectordinal)\s*,/g,
    );
    for (const match of icuVarMatches) {
      placeholders.add(match[1]);
    }
  } else {
    // Simple case: no ICU format, just extract {variable} placeholders
    const simpleMatches = text.matchAll(/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g);
    for (const match of simpleMatches) {
      placeholders.add(match[1]);
    }
  }

  return placeholders;
}

function hasICUPlural(text: string): boolean {
  return /\{[^}]+,\s*plural\s*,/.test(text);
}

function isValidICUPlural(text: string): boolean {
  // Basic check: matching braces
  let depth = 0;
  for (const char of text) {
    if (char === "{") depth++;
    if (char === "}") depth--;
    if (depth < 0) return false;
  }
  return depth === 0;
}

function containsEnglishWords(text: string): boolean {
  // Skip if it's mostly placeholders or short
  if (text.length < 10) return false;

  // Skip if it contains Arabic characters
  const arabicPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
  if (arabicPattern.test(text)) return false;

  // Check for common English words (case insensitive)
  const englishWords = [
    /\bthe\b/i,
    /\band\b/i,
    /\bor\b/i,
    /\bis\b/i,
    /\bare\b/i,
    /\bto\b/i,
    /\bfor\b/i,
    /\bwith\b/i,
    /\byour\b/i,
    /\byou\b/i,
    /\bthis\b/i,
    /\bthat\b/i,
    /\bwill\b/i,
    /\bcan\b/i,
    /\bnot\b/i,
    /\bhave\b/i,
    /\bhas\b/i,
    /\bbeen\b/i,
    /\bwas\b/i,
    /\bwere\b/i,
    /\bplease\b/i,
    /\bclick\b/i,
    /\benter\b/i,
    /\bselect\b/i,
    /\bsave\b/i,
    /\bcancel\b/i,
    /\bdelete\b/i,
    /\bedit\b/i,
    /\bsubmit\b/i,
    /\bsearch\b/i,
    /\bloading\b/i,
    /\berror\b/i,
    /\bsuccess\b/i,
    /\bfailed\b/i,
    /\bwarning\b/i,
  ];

  // Count English word matches
  let englishCount = 0;
  for (const pattern of englishWords) {
    if (pattern.test(text)) {
      englishCount++;
    }
  }

  // If 2+ common English words found, likely untranslated
  return englishCount >= 2;
}

// ─── Main Check ──────────────────────────────────────────────────────────────

function runQualityCheck(): { issues: Issue[]; stats: Record<string, number> } {
  const issues: Issue[] = [];
  const stats = {
    totalKeys: 0,
    checkedKeys: 0,
    placeholderErrors: 0,
    emptyErrors: 0,
    untranslatedWarnings: 0,
    icuErrors: 0,
  };

  // Load files
  const enPath = join(process.cwd(), "messages", "en.json");
  const arPath = join(process.cwd(), "messages", "ar.json");

  const enData = JSON.parse(readFileSync(enPath, "utf-8"));
  const arData = JSON.parse(readFileSync(arPath, "utf-8"));

  const enKeys = flattenObject(enData);
  const arKeys = flattenObject(arData);

  stats.totalKeys = enKeys.size;

  // Check each key
  for (const [key, enValue] of enKeys) {
    const arValue = arKeys.get(key);
    stats.checkedKeys++;

    // Skip if ar doesn't have this key (handled by translate-i18n)
    if (arValue === undefined) continue;

    // 1. Check for empty translations
    if (arValue.trim() === "") {
      issues.push({
        type: "error",
        category: "empty",
        key,
        message: "الترجمة فارغة",
        enValue,
        arValue,
      });
      stats.emptyErrors++;
      continue;
    }

    // 2. Check placeholder mismatches
    const enPlaceholders = extractPlaceholders(enValue);
    const arPlaceholders = extractPlaceholders(arValue);

    for (const placeholder of enPlaceholders) {
      if (!arPlaceholders.has(placeholder)) {
        issues.push({
          type: "error",
          category: "placeholder",
          key,
          message: `Placeholder {${placeholder}} مفقود بالترجمة العربية`,
          enValue,
          arValue,
        });
        stats.placeholderErrors++;
      }
    }

    // 3. Check ICU format validity
    if (hasICUPlural(enValue)) {
      if (!isValidICUPlural(arValue)) {
        issues.push({
          type: "error",
          category: "icu_format",
          key,
          message: "خطأ بصيغة ICU plural (أقواس غير متطابقة)",
          enValue,
          arValue,
        });
        stats.icuErrors++;
      }
    }

    // 4. Check for untranslated text (English in Arabic)
    if (containsEnglishWords(arValue)) {
      // Skip if en and ar are identical (might be intentional like brand names)
      if (enValue !== arValue) {
        issues.push({
          type: "warning",
          category: "untranslated",
          key,
          message: "يبدو أن النص غير مترجم (يحتوي كلمات إنجليزية)",
          enValue,
          arValue,
        });
        stats.untranslatedWarnings++;
      }
    }
  }

  return { issues, stats };
}

// ─── Output ──────────────────────────────────────────────────────────────────

function printReport(issues: Issue[], stats: Record<string, number>): void {
  console.log("\n🔍 i18n Quality Check");
  console.log("━".repeat(50));
  console.log(`📊 Checked: ${stats.checkedKeys} / ${stats.totalKeys} keys\n`);

  // Group by category
  const byCategory = new Map<string, Issue[]>();
  for (const issue of issues) {
    if (!byCategory.has(issue.category)) {
      byCategory.set(issue.category, []);
    }
    byCategory.get(issue.category)!.push(issue);
  }

  const categoryLabels: Record<string, string> = {
    placeholder: "❌ Placeholder مفقود",
    empty: "📭 ترجمة فارغة",
    untranslated: "🔤 نص غير مترجم (إنجليزي)",
    icu_format: "⚠️ خطأ ICU Format",
  };

  let hasErrors = false;

  for (const [category, categoryIssues] of byCategory) {
    const errors = categoryIssues.filter((i) => i.type === "error");
    const warnings = categoryIssues.filter((i) => i.type === "warning");

    if (errors.length > 0) hasErrors = true;

    console.log(`\n${categoryLabels[category]} (${categoryIssues.length}):`);

    // Show first 5 issues
    const toShow = categoryIssues.slice(0, 5);
    for (const issue of toShow) {
      const icon = issue.type === "error" ? "  ❌" : "  ⚠️";
      console.log(`${icon} ${issue.key}`);
      console.log(`     ${issue.message}`);
      if (issue.enValue && issue.enValue.length < 60) {
        console.log(`     EN: "${issue.enValue}"`);
      }
      if (issue.arValue && issue.arValue.length < 60) {
        console.log(`     AR: "${issue.arValue}"`);
      }
    }

    if (categoryIssues.length > 5) {
      console.log(`   ... و ${categoryIssues.length - 5} أخرى`);
    }
  }

  // Summary
  console.log("\n" + "━".repeat(50));
  console.log("📊 ملخص:");
  console.log(`   Placeholder مفقود:    ${stats.placeholderErrors}`);
  console.log(`   ترجمات فارغة:         ${stats.emptyErrors}`);
  console.log(`   نص غير مترجم:         ${stats.untranslatedWarnings}`);
  console.log(`   أخطاء ICU:            ${stats.icuErrors}`);

  const totalErrors =
    stats.placeholderErrors + stats.emptyErrors + stats.icuErrors;
  const totalWarnings = stats.untranslatedWarnings;

  console.log("━".repeat(50));
  if (totalErrors === 0 && totalWarnings === 0) {
    console.log("✅ لا توجد مشاكل! الترجمات بجودة عالية.");
  } else if (totalErrors === 0) {
    console.log(`⚠️ ${totalWarnings} تحذير (مراجعة مستحسنة)`);
  } else {
    console.log(`❌ ${totalErrors} خطأ + ${totalWarnings} تحذير`);
  }
  console.log("━".repeat(50) + "\n");
}

// ─── CLI ─────────────────────────────────────────────────────────────────────

function main(): void {
  const args = process.argv.slice(2);
  const jsonOutput = args.includes("--json");

  const { issues, stats } = runQualityCheck();

  if (jsonOutput) {
    console.log(JSON.stringify({ issues, stats }, null, 2));
  } else {
    printReport(issues, stats);
  }

  // Exit with error if there are errors (not warnings)
  const hasErrors = issues.some((i) => i.type === "error");
  process.exit(hasErrors ? 1 : 0);
}

main();
