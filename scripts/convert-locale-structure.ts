/**
 * Locale Structure Converter
 *
 * Converts flat dot-notation keys in en.json to nested objects
 * matching the structure of ar.json, and ensures both files have
 * the same keys sorted alphabetically.
 */

import * as fs from "fs";
import * as path from "path";

const MESSAGES_DIR = path.join(process.cwd(), "messages");
const AR_PATH = path.join(MESSAGES_DIR, "ar.json");
const EN_PATH = path.join(MESSAGES_DIR, "en.json");

type NestedObject = { [key: string]: string | NestedObject };

/**
 * Convert flat dot-notation object to nested object
 */
function flatToNested(flat: Record<string, string>): NestedObject {
  const result: NestedObject = {};

  for (const [key, value] of Object.entries(flat)) {
    const parts = key.split(".");
    let current: NestedObject = result;

    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!(part in current)) {
        current[part] = {};
      }
      current = current[part] as NestedObject;
    }

    current[parts[parts.length - 1]] = value;
  }

  return result;
}

/**
 * Convert nested object to flat dot-notation object
 */
function nestedToFlat(
  nested: NestedObject,
  prefix = "",
): Record<string, string> {
  const result: Record<string, string> = {};

  for (const [key, value] of Object.entries(nested)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;

    if (typeof value === "string") {
      result[fullKey] = value;
    } else {
      Object.assign(result, nestedToFlat(value as NestedObject, fullKey));
    }
  }

  return result;
}

/**
 * Sort object keys alphabetically (recursively for nested objects)
 */
function sortKeysAlphabetically(obj: NestedObject): NestedObject {
  const sorted: NestedObject = {};
  const keys = Object.keys(obj).sort((a, b) => a.localeCompare(b));

  for (const key of keys) {
    const value = obj[key];
    if (typeof value === "string") {
      sorted[key] = value;
    } else {
      sorted[key] = sortKeysAlphabetically(value as NestedObject);
    }
  }

  return sorted;
}

/**
 * Get all flat keys from a nested object
 */
function getAllFlatKeys(obj: NestedObject, prefix = ""): Set<string> {
  const keys = new Set<string>();

  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;

    if (typeof value === "string") {
      keys.add(fullKey);
    } else {
      const nestedKeys = getAllFlatKeys(value as NestedObject, fullKey);
      nestedKeys.forEach((k) => keys.add(k));
    }
  }

  return keys;
}

/**
 * Main conversion function
 */
async function main() {
  console.log("🔄 Starting locale structure conversion...\n");

  // Read files
  console.log("📖 Reading locale files...");
  const arContent = fs.readFileSync(AR_PATH, "utf-8");
  const enContent = fs.readFileSync(EN_PATH, "utf-8");

  const arJson: NestedObject = JSON.parse(arContent);
  const enJson: Record<string, string> | NestedObject = JSON.parse(enContent);

  // Check if English is already nested or flat
  const firstKey = Object.keys(enJson)[0];
  const isEnFlat = firstKey.includes(".");

  console.log(`   Arabic structure: nested objects`);
  console.log(
    `   English structure: ${isEnFlat ? "flat dot-notation" : "nested objects"}\n`,
  );

  // Convert English to nested if flat
  let enNested: NestedObject;
  if (isEnFlat) {
    console.log("🔧 Converting English from flat to nested structure...");
    enNested = flatToNested(enJson as Record<string, string>);
  } else {
    enNested = enJson as NestedObject;
  }

  // Get all keys from both files
  const arKeys = getAllFlatKeys(arJson);
  const enKeys = getAllFlatKeys(enNested);

  // Find missing keys
  const missingInEn = [...arKeys].filter((k) => !enKeys.has(k));
  const missingInAr = [...enKeys].filter((k) => !arKeys.has(k));

  console.log(`\n📊 Key Analysis:`);
  console.log(`   Arabic keys: ${arKeys.size}`);
  console.log(`   English keys: ${enKeys.size}`);
  console.log(`   Missing in English: ${missingInEn.length}`);
  console.log(`   Missing in Arabic: ${missingInAr.length}`);

  // Report missing keys
  if (missingInEn.length > 0) {
    console.log(`\n⚠️  Keys missing in English (will add placeholders):`);
    missingInEn.slice(0, 10).forEach((k) => console.log(`   - ${k}`));
    if (missingInEn.length > 10) {
      console.log(`   ... and ${missingInEn.length - 10} more`);
    }
  }

  if (missingInAr.length > 0) {
    console.log(`\n⚠️  Keys missing in Arabic (will add placeholders):`);
    missingInAr.slice(0, 10).forEach((k) => console.log(`   - ${k}`));
    if (missingInAr.length > 10) {
      console.log(`   ... and ${missingInAr.length - 10} more`);
    }
  }

  // Add missing keys to English (copy from Arabic as placeholder with [AR] prefix)
  const arFlat = nestedToFlat(arJson);
  const enFlat = nestedToFlat(enNested);

  for (const key of missingInEn) {
    // Use Arabic value as placeholder, marked with [AR]
    enFlat[key] = `[AR] ${arFlat[key]}`;
  }

  // Add missing keys to Arabic (copy from English as placeholder with [EN] prefix)
  for (const key of missingInAr) {
    arFlat[key] = `[EN] ${enFlat[key]}`;
  }

  // Convert back to nested and sort
  console.log("\n🔤 Sorting keys alphabetically...");
  const enFinal = sortKeysAlphabetically(flatToNested(enFlat));
  const arFinal = sortKeysAlphabetically(flatToNested(arFlat));

  // Write files
  console.log("\n💾 Writing updated locale files...");
  fs.writeFileSync(EN_PATH, JSON.stringify(enFinal, null, 2) + "\n", "utf-8");
  fs.writeFileSync(AR_PATH, JSON.stringify(arFinal, null, 2) + "\n", "utf-8");

  // Verify
  const enVerify = JSON.parse(fs.readFileSync(EN_PATH, "utf-8"));
  const arVerify = JSON.parse(fs.readFileSync(AR_PATH, "utf-8"));
  const enVerifyKeys = getAllFlatKeys(enVerify);
  const arVerifyKeys = getAllFlatKeys(arVerify);

  console.log(`\n✅ Conversion complete!`);
  console.log(`   English keys: ${enVerifyKeys.size}`);
  console.log(`   Arabic keys: ${arVerifyKeys.size}`);
  console.log(
    `   Keys match: ${enVerifyKeys.size === arVerifyKeys.size ? "Yes ✓" : "No ✗"}`,
  );

  // Check if first key is nested in English now
  const enFirstKey = Object.keys(enVerify)[0];
  console.log(
    `   English structure: ${enFirstKey.includes(".") ? "flat (unchanged)" : "nested (converted)"}`,
  );
}

main().catch(console.error);
