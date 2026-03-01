#!/usr/bin/env node

/**
 * 🌐 i18n Auto-Translator for NNH AI Studio
 *
 * Finds missing keys in target language files compared to en.json,
 * translates them using OpenAI GPT-4o-mini or Google Translate,
 * and merges them back — preserving existing translations.
 *
 * Usage:
 *   node scripts/translate-i18n.mjs                    # Translate all missing keys
 *   node scripts/translate-i18n.mjs --dry-run          # Show what would be translated
 *   node scripts/translate-i18n.mjs --lang ar,de       # Only specific languages
 *   node scripts/translate-i18n.mjs --engine google     # Use Google instead of OpenAI
 *   node scripts/translate-i18n.mjs --clean             # Also remove extra keys not in en.json
 *   node scripts/translate-i18n.mjs --audit             # Just show missing/extra key report
 *
 * Environment variables:
 *   OPENAI_API_KEY    - Required for OpenAI engine (default)
 *   DEEPL_API_KEY     - Required for DeepL engine
 *   GOOGLE_API_KEY    - Required for Google Cloud engine (not needed for free google)
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── Configuration ───────────────────────────────────────────────────────────

const CONFIG = {
  /** Path to locale files directory (relative to project root) */
  localesDir: path.resolve(__dirname, "../messages"),

  /** Source language */
  sourceLang: "en",

  /** Target languages with their full names (for AI prompts) */
  targetLangs: {
    ar: { name: "Arabic", dir: "rtl", deepl: "AR", google: "ar" },
  },

  /** Translation engine: 'openai' | 'deepl' | 'google' */
  engine: "openai",

  /** OpenAI model */
  openaiModel: "gpt-4o-mini",

  /** Batch size for API calls (keys per request) */
  batchSize: 50,

  /** Placeholder patterns to preserve during translation */
  placeholderPatterns: [
    /\{\{[^}]+\}\}/g, // {{variable}}
    /\{[^}]+\}/g, // {variable}
    /<[^>]+>/g, // <html> tags
    /%[sd]/g, // %s %d printf
  ],
};

// ─── Utility Functions ───────────────────────────────────────────────────────

/**
 * Flatten nested JSON to dot-notation paths
 * { a: { b: "c" } } → { "a.b": "c" }
 */
function flattenKeys(obj, prefix = "") {
  const result = {};
  for (const key in obj) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (
      typeof obj[key] === "object" &&
      obj[key] !== null &&
      !Array.isArray(obj[key])
    ) {
      Object.assign(result, flattenKeys(obj[key], fullKey));
    } else {
      result[fullKey] = obj[key];
    }
  }
  return result;
}

/**
 * Set a nested value by dot-notation path
 * setNested({}, "a.b.c", "val") → { a: { b: { c: "val" } } }
 */
function setNested(obj, path, value) {
  const keys = path.split(".");
  let current = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    // Prevent prototype pollution
    if (key === "__proto__" || key === "constructor" || key === "prototype") {
      return obj;
    }
    if (!Object.hasOwn(current, key) || typeof current[key] !== "object") {
      current[key] = {};
    }
    current = current[key];
  }
  const finalKey = keys[keys.length - 1];
  // Prevent prototype pollution on final key
  if (
    finalKey !== "__proto__" &&
    finalKey !== "constructor" &&
    finalKey !== "prototype"
  ) {
    current[finalKey] = value;
  }
  return obj;
}

/**
 * Get a nested value by dot-notation path
 */
function getNested(obj, path) {
  return path.split(".").reduce((o, k) => o?.[k], obj);
}

/**
 * Delete a nested key by dot-notation path and clean up empty parents
 */
function deleteNested(obj, path) {
  const keys = path.split(".");
  const stack = [obj];
  let current = obj;

  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    // Prevent prototype pollution
    if (key === "__proto__" || key === "constructor" || key === "prototype") {
      return;
    }
    if (!Object.hasOwn(current, key)) return;
    current = current[key];
    stack.push(current);
  }

  const finalKey = keys[keys.length - 1];
  // Prevent prototype pollution on final key
  if (
    finalKey === "__proto__" ||
    finalKey === "constructor" ||
    finalKey === "prototype"
  ) {
    return;
  }
  delete current[finalKey];

  // Clean up empty parent objects
  for (let i = keys.length - 2; i >= 0; i--) {
    if (Object.keys(stack[i + 1]).length === 0) {
      delete stack[i][keys[i]];
    }
  }
}

/**
 * Deep sort object keys to match source structure
 */
function sortKeysLike(target, source) {
  if (typeof source !== "object" || source === null) return target;
  if (typeof target !== "object" || target === null) return target;

  const result = {};
  // First, add keys in source order
  for (const key of Object.keys(source)) {
    if (key in target) {
      if (
        typeof source[key] === "object" &&
        source[key] !== null &&
        !Array.isArray(source[key])
      ) {
        result[key] = sortKeysLike(target[key] || {}, source[key]);
      } else {
        result[key] = target[key];
      }
    }
  }
  // Then, add any extra keys in target (shouldn't exist if cleaned)
  for (const key of Object.keys(target)) {
    if (!(key in result)) {
      result[key] = target[key];
    }
  }
  return result;
}

/**
 * Extract and protect placeholders before translation
 */
function protectPlaceholders(text) {
  const replacements = [];
  let protected_ = text;
  let index = 0;

  for (const pattern of CONFIG.placeholderPatterns) {
    protected_ = protected_.replace(pattern, (match) => {
      const token = `__PH${index}__`;
      replacements.push({ token, original: match });
      index++;
      return token;
    });
  }

  return { text: protected_, replacements };
}

/**
 * Restore placeholders after translation
 */
function restorePlaceholders(text, replacements) {
  let restored = text;
  for (const { token, original } of replacements) {
    restored = restored.replace(token, original);
  }
  return restored;
}

// ─── Translation Engines ─────────────────────────────────────────────────────

/**
 * Translate using OpenAI GPT-4o-mini (best quality/price for all languages)
 */
async function translateWithOpenAI(texts, targetLang, langConfig) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey)
    throw new Error("OPENAI_API_KEY environment variable is required");

  // Protect placeholders
  const protected_ = texts.map((t) => {
    if (typeof t !== "string") return { text: String(t), replacements: [] };
    return protectPlaceholders(t);
  });

  const keysAndValues = protected_.map((p, i) => `[${i}] ${p.text}`).join("\n");

  const systemPrompt = `You are a professional translator for a web application called "NNH AI Studio" (a Local SEO SaaS platform for Google Business Profile management).
Translate the following UI strings from English to ${langConfig.name}.

CRITICAL RULES:
1. Translate ONLY the text. Keep all __PH0__, __PH1__ etc. tokens EXACTLY as-is.
2. Keep technical terms (JSON, PDF, API, URL, SEO, AI, etc.) in English.
3. Keep brand names unchanged.
4. Use formal but friendly tone suitable for a web app UI.
5. For Arabic: use Modern Standard Arabic (فصحى) for UI consistency.
6. Return ONLY a JSON object mapping index numbers to translated strings.
7. Do NOT add explanations or markdown formatting.

Example input:
[0] Upload your file
[1] Processing __PH0__...

Example output for Arabic:
{"0": "ارفع ملفك", "1": "جارٍ معالجة __PH0__..."}`;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: CONFIG.openaiModel,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: keysAndValues },
      ],
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenAI API error ${response.status}: ${error}`);
  }

  const data = await response.json();
  const translated = JSON.parse(data.choices[0].message.content);

  // Restore placeholders
  return texts.map((_, i) => {
    const raw = translated[String(i)] || protected_[i].text;
    return restorePlaceholders(raw, protected_[i].replacements);
  });
}

/**
 * Translate using DeepL API (best for European languages)
 */
async function translateWithDeepL(texts, targetLang, langConfig) {
  const apiKey = process.env.DEEPL_API_KEY;
  if (!apiKey)
    throw new Error("DEEPL_API_KEY environment variable is required");

  const baseUrl = apiKey.endsWith(":fx")
    ? "https://api-free.deepl.com/v2/translate"
    : "https://api.deepl.com/v2/translate";

  const params = new URLSearchParams();
  params.append("target_lang", langConfig.deepl);
  params.append("source_lang", "EN");
  params.append("tag_handling", "xml");
  texts.forEach((t) =>
    params.append("text", typeof t === "string" ? t : String(t)),
  );

  const response = await fetch(baseUrl, {
    method: "POST",
    headers: {
      Authorization: `DeepL-Auth-Key ${apiKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`DeepL API error ${response.status}: ${error}`);
  }

  const data = await response.json();
  return data.translations.map((t) => t.text);
}

/**
 * Translate using Google Translate free (no API key, rate limited)
 */
async function translateWithGoogle(texts, targetLang, langConfig) {
  // Use the unofficial free endpoint (rate limited but works for small batches)
  const results = [];

  for (const text of texts) {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${langConfig.google}&dt=t&q=${encodeURIComponent(text)}`;

    const response = await fetch(url);
    if (!response.ok)
      throw new Error(`Google Translate error: ${response.status}`);

    const data = await response.json();
    const translated = data[0].map((s) => s[0]).join("");
    results.push(translated);

    // Small delay to avoid rate limiting
    await new Promise((r) => setTimeout(r, 100));
  }

  return results;
}

// ─── Engine Router ───────────────────────────────────────────────────────────

const ENGINES = {
  openai: translateWithOpenAI,
  deepl: translateWithDeepL,
  google: translateWithGoogle,
};

async function translateBatch(texts, targetLang, langConfig, engine) {
  const translateFn = ENGINES[engine];
  if (!translateFn) throw new Error(`Unknown engine: ${engine}`);

  const batches = [];
  for (let i = 0; i < texts.length; i += CONFIG.batchSize) {
    batches.push(texts.slice(i, i + CONFIG.batchSize));
  }

  const results = [];
  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    console.log(
      `    📡 Batch ${i + 1}/${batches.length} (${batch.length} strings) via ${engine}...`,
    );

    try {
      const translated = await translateFn(batch, targetLang, langConfig);
      results.push(...translated);
    } catch (error) {
      console.error(`    ❌ Batch ${i + 1} failed: ${error.message}`);
      // Push original texts as fallback
      results.push(...batch);
    }

    // Rate limiting pause between batches
    if (i < batches.length - 1) {
      await new Promise((r) => setTimeout(r, 500));
    }
  }

  return results;
}

// ─── Main Logic ──────────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const audit = args.includes("--audit");
  const clean = args.includes("--clean");
  const langArg = args.find((a) => a.startsWith("--lang="));
  const engineArg = args.find((a) => a.startsWith("--engine="));

  const engine = engineArg ? engineArg.split("=")[1] : CONFIG.engine;
  const selectedLangs = langArg
    ? langArg.split("=")[1].split(",")
    : Object.keys(CONFIG.targetLangs);

  console.log("\n🌐 NNH AI Studio i18n Auto-Translator");
  console.log("━".repeat(50));
  console.log(`📂 Locales: ${CONFIG.localesDir}`);
  console.log(`🔤 Source: ${CONFIG.sourceLang}`);
  console.log(`🎯 Targets: ${selectedLangs.join(", ")}`);
  console.log(`⚙️  Engine: ${engine}`);
  if (dryRun) console.log("🔍 DRY RUN - no files will be modified");
  console.log("━".repeat(50));

  // Load source
  const sourcePath = path.join(CONFIG.localesDir, `${CONFIG.sourceLang}.json`);
  if (!fs.existsSync(sourcePath)) {
    console.error(`❌ Source file not found: ${sourcePath}`);
    process.exit(1);
  }

  const sourceData = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
  const sourceFlat = flattenKeys(sourceData);
  const sourceKeySet = new Set(Object.keys(sourceFlat));

  console.log(`📊 Source keys: ${sourceKeySet.size}\n`);

  let totalMissing = 0;
  let totalExtra = 0;
  let totalTranslated = 0;

  for (const lang of selectedLangs) {
    const langConfig = CONFIG.targetLangs[lang];
    if (!langConfig) {
      console.warn(`⚠️  Unknown language: ${lang}, skipping`);
      continue;
    }

    const targetPath = path.join(CONFIG.localesDir, `${lang}.json`);
    let targetData = {};

    if (fs.existsSync(targetPath)) {
      targetData = JSON.parse(fs.readFileSync(targetPath, "utf8"));
    }

    const targetFlat = flattenKeys(targetData);
    const targetKeySet = new Set(Object.keys(targetFlat));

    // Find missing and extra keys
    const missingKeys = [...sourceKeySet].filter((k) => !targetKeySet.has(k));
    const extraKeys = [...targetKeySet].filter((k) => !sourceKeySet.has(k));

    console.log(`\n🔹 ${langConfig.name} (${lang}.json)`);
    console.log(`   ✅ Matched: ${sourceKeySet.size - missingKeys.length}`);
    console.log(`   ❌ Missing: ${missingKeys.length}`);
    console.log(`   ➕ Extra:   ${extraKeys.length}`);

    totalMissing += missingKeys.length;
    totalExtra += extraKeys.length;

    if (audit) {
      if (missingKeys.length > 0) {
        console.log(`   Missing keys:`);
        missingKeys.forEach((k) => console.log(`     - ${k}`));
      }
      if (extraKeys.length > 0) {
        console.log(`   Extra keys:`);
        extraKeys.forEach((k) => console.log(`     - ${k}`));
      }
      continue;
    }

    // Clean extra keys
    if (clean && extraKeys.length > 0 && !dryRun) {
      console.log(`   🧹 Removing ${extraKeys.length} extra keys...`);
      for (const key of extraKeys) {
        deleteNested(targetData, key);
      }
    }

    // Translate missing keys
    if (missingKeys.length > 0) {
      const textsToTranslate = missingKeys.map((k) => sourceFlat[k]);

      if (dryRun) {
        console.log(`   📝 Would translate ${missingKeys.length} keys:`);
        missingKeys.slice(0, 5).forEach((k) => {
          console.log(`     "${k}": "${sourceFlat[k]}"`);
        });
        if (missingKeys.length > 5) {
          console.log(`     ... and ${missingKeys.length - 5} more`);
        }
        continue;
      }

      console.log(`   🔄 Translating ${missingKeys.length} keys...`);
      const translated = await translateBatch(
        textsToTranslate,
        lang,
        langConfig,
        engine,
      );

      // Merge translations into target
      for (let i = 0; i < missingKeys.length; i++) {
        setNested(targetData, missingKeys[i], translated[i]);
      }

      totalTranslated += translated.length;
    }

    if (
      !dryRun &&
      !audit &&
      (missingKeys.length > 0 || (clean && extraKeys.length > 0))
    ) {
      // Sort keys to match en.json structure
      const sorted = sortKeysLike(targetData, sourceData);
      fs.writeFileSync(
        targetPath,
        JSON.stringify(sorted, null, 2) + "\n",
        "utf8",
      );
      console.log(`   💾 Saved ${targetPath}`);
    }
  }

  console.log("\n" + "━".repeat(50));
  console.log("📊 Summary:");
  console.log(`   Missing keys found: ${totalMissing}`);
  console.log(`   Extra keys found:   ${totalExtra}`);
  if (!audit && !dryRun) {
    console.log(`   Keys translated:    ${totalTranslated}`);
  }
  console.log("━".repeat(50) + "\n");
}

main().catch((error) => {
  console.error("❌ Fatal error:", error.message);
  process.exit(1);
});
