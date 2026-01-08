#!/usr/bin/env npx tsx
/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║                                                                          ║
 * ║   🌍 NNH AI STUDIO - Arabic Translation Generator                        ║
 * ║                                                                          ║
 * ║   Reads messages/en.json and uses Google Gemini to translate values      ║
 * ║   to Modern Standard Arabic with a Professional Business Tone.           ║
 * ║                                                                          ║
 * ║   Usage:                                                                  ║
 * ║     npx tsx scripts/generate-arabic.ts                                   ║
 * ║                                                                          ║
 * ║   Environment Variables:                                                  ║
 * ║     GOOGLE_GENERATIVE_AI_API_KEY - Required. Your Gemini API key.        ║
 * ║                                                                          ║
 * ║   Context: Local SEO SaaS platform in Dubai                              ║
 * ║   - "Post" = "منشور"                                                     ║
 * ║   - "Location" = "موقع"                                                  ║
 * ║   - "Sync" = "مزامنة"                                                    ║
 * ║                                                                          ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 */

import fs from "fs";
import path from "path";
import { GoogleGenerativeAI } from "@google/generative-ai";

// ═══════════════════════════════════════════════════════════════════════════
// 🎨 CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

const CONFIG = {
  inputFile: "messages/en.json",
  outputFile: "messages/ar.json",
  model: "gemini-2.0-flash",
  /** Number of keys to translate per batch. Adjust based on API limits. */
  batchSize: 20,
  /** Delay between batches in milliseconds. Adjust for rate limiting. */
  rateLimitDelayMs: 500,
};

// ═══════════════════════════════════════════════════════════════════════════
// 📝 TYPES
// ═══════════════════════════════════════════════════════════════════════════

type JsonValue = string | number | boolean | null | JsonObject | JsonValue[];
interface JsonObject {
  [key: string]: JsonValue;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🛠️ UTILITIES
// ═══════════════════════════════════════════════════════════════════════════

function flattenJson(
  obj: JsonObject,
  prefix: string = "",
): Record<string, string> {
  const result: Record<string, string> = {};

  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}.${key}` : key;

    if (typeof value === "string") {
      result[newKey] = value;
    } else if (
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value)
    ) {
      Object.assign(result, flattenJson(value as JsonObject, newKey));
    }
  }

  return result;
}

function unflattenJson(flatObj: Record<string, string>): JsonObject {
  const result: JsonObject = {};

  for (const [key, value] of Object.entries(flatObj)) {
    const parts = key.split(".");
    let current: JsonObject = result;

    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!(part in current)) {
        current[part] = {};
      }
      current = current[part] as JsonObject;
    }

    current[parts[parts.length - 1]] = value;
  }

  return result;
}

function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

// ═══════════════════════════════════════════════════════════════════════════
// 🌍 TRANSLATION ENGINE
// ═══════════════════════════════════════════════════════════════════════════

async function translateBatch(
  genAI: GoogleGenerativeAI,
  entries: [string, string][],
  batchNum: number,
): Promise<Record<string, string>> {
  const model = genAI.getGenerativeModel({ model: CONFIG.model });

  const prompt = `You are a professional translator specializing in Modern Standard Arabic (فصحى) with a business tone. 
  
Context: This is for a Local SEO SaaS platform based in Dubai that helps businesses manage their Google Business Profiles.

IMPORTANT TERMINOLOGY (use these exact translations):
- "Post" = "منشور"
- "Location" = "موقع" 
- "Sync" = "مزامنة"
- "Review" = "مراجعة"
- "Rating" = "تقييم"
- "Dashboard" = "لوحة التحكم"
- "Analytics" = "التحليلات"
- "Insights" = "الإحصاءات"
- "Profile" = "الملف التجاري"
- "Business" = "النشاط التجاري"
- "AI" = "الذكاء الاصطناعي"
- "Settings" = "الإعدادات"
- "Billing" = "الفوترة"

RULES:
1. Translate ONLY the values, NOT the keys
2. Keep placeholders like {name}, {count}, {time}, {year}, {percent}, {days}, {rating} exactly as they are
3. Use professional, clear Arabic suitable for a business SaaS platform
4. Keep email placeholders (like "name@example.com") unchanged
5. Keep symbols like "•", "••••••••" unchanged
6. Do NOT translate brand names like "Google", "NNH AI Studio", "SOC 2"
7. Return ONLY valid JSON, no markdown formatting

Translate the following JSON values to Arabic:
${JSON.stringify(Object.fromEntries(entries), null, 2)}

Return the translated JSON (same keys, translated values):`;

  try {
    const result = await model.generateContent(prompt);
    const response = result.response.text();

    // Clean up the response - remove markdown code blocks if present
    let cleanResponse = response.trim();
    if (cleanResponse.startsWith("```json")) {
      cleanResponse = cleanResponse.slice(7);
    } else if (cleanResponse.startsWith("```")) {
      cleanResponse = cleanResponse.slice(3);
    }
    if (cleanResponse.endsWith("```")) {
      cleanResponse = cleanResponse.slice(0, -3);
    }
    cleanResponse = cleanResponse.trim();

    const translated = JSON.parse(cleanResponse) as Record<string, string>;
    return translated;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(
      `\n   ⚠️  Batch ${batchNum} translation error: ${errorMessage}`,
    );
    console.error(
      `   ⚠️  Keeping ${entries.length} keys unchanged (fallback to English)`,
    );
    // Return original values on error
    return Object.fromEntries(entries);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 🚀 MAIN FUNCTION
// ═══════════════════════════════════════════════════════════════════════════

async function main() {
  console.log(
    "\n╔══════════════════════════════════════════════════════════════╗",
  );
  console.log(
    "║   🌍 NNH AI Studio - Arabic Translation Generator            ║",
  );
  console.log(
    "╚══════════════════════════════════════════════════════════════╝\n",
  );

  // Check for API key - use single, well-documented environment variable
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    console.error(
      "❌ Error: GOOGLE_GENERATIVE_AI_API_KEY environment variable is required",
    );
    console.log(
      "   Set it with: export GOOGLE_GENERATIVE_AI_API_KEY=AIzaSyAYgUJKwqttzLs942gY18R3OcqVZk-svqs",
    );
    process.exit(1);
  }

  // Initialize Gemini
  const genAI = new GoogleGenerativeAI(apiKey);

  // Read source file
  const inputPath = path.join(process.cwd(), CONFIG.inputFile);
  if (!fs.existsSync(inputPath)) {
    console.error(`❌ Error: ${CONFIG.inputFile} not found`);
    process.exit(1);
  }

  console.log(`📖 Reading ${CONFIG.inputFile}...`);
  const sourceJson = JSON.parse(
    fs.readFileSync(inputPath, "utf-8"),
  ) as JsonObject;

  // Flatten the JSON for easier processing
  console.log("🔄 Flattening JSON structure...");
  const flatSource = flattenJson(sourceJson);
  const totalKeys = Object.keys(flatSource).length;
  console.log(`   Found ${totalKeys} translation keys\n`);

  // Split into batches for translation
  const entries = Object.entries(flatSource);
  const batches = chunkArray(entries, CONFIG.batchSize);

  console.log(
    `🌍 Translating to Arabic (${batches.length} batches, ${CONFIG.batchSize} keys/batch)...\n`,
  );

  const translatedFlat: Record<string, string> = {};
  let processedKeys = 0;
  let failedBatches = 0;

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    const batchNum = i + 1;

    process.stdout.write(
      `   Batch ${batchNum}/${batches.length} (${batch.length} keys)... `,
    );

    try {
      const translated = await translateBatch(genAI, batch, batchNum);
      Object.assign(translatedFlat, translated);
      processedKeys += batch.length;
      console.log(`✅`);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      console.log(`❌ Error: ${errorMessage}`);
      failedBatches++;
      // Keep original values on error
      for (const [key, value] of batch) {
        translatedFlat[key] = value;
      }
    }

    // Rate limiting - configurable delay between batches
    if (i < batches.length - 1) {
      await new Promise((resolve) =>
        setTimeout(resolve, CONFIG.rateLimitDelayMs),
      );
    }
  }

  // Unflatten back to nested structure
  console.log("\n🔄 Reconstructing JSON structure...");
  const translatedJson = unflattenJson(translatedFlat);

  // Write output file
  const outputPath = path.join(process.cwd(), CONFIG.outputFile);
  fs.writeFileSync(
    outputPath,
    JSON.stringify(translatedJson, null, 2),
    "utf-8",
  );

  console.log(`\n✅ Successfully generated ${CONFIG.outputFile}`);
  console.log(`   Translated ${processedKeys}/${totalKeys} keys`);
  if (failedBatches > 0) {
    console.log(
      `   ⚠️  ${failedBatches} batch(es) failed and used English fallback`,
    );
  }
  console.log("");

  console.log(
    "═══════════════════════════════════════════════════════════════\n",
  );
}

// Run the script
main().catch(console.error);
