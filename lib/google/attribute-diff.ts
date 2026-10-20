/**
 * Attribute Diff Helper for Google Business Profile attributes
 *
 * Compares current stored attributes against Google attributes (e.g. from attributes:getGoogleUpdated).
 * Normalizes attribute IDs and values:
 * - Attribute ID: strips any `locations/.../attributes/` or `attributes/` prefix
 * - BOOL: normalizes string 'true'/'false' and native booleans
 * - ENUM: compares trimmed string values
 * - REPEATED_ENUM: compares setValues as sorted unique sets
 * - URL: compares trimmed uriValues
 */

import type { LocationAttribute } from "@/lib/db/schema";

export interface AttributeDiffItem {
  attributeId: string;
  current: LocationAttribute | null;
  google: LocationAttribute | null;
}

/**
 * Strips `locations/.../attributes/` or `attributes/` prefix to extract pure attributeId.
 */
export function extractAttributeId(rawName: string): string {
  let attrId = rawName;
  if (attrId.includes("/attributes/")) {
    attrId = attrId.split("/attributes/").pop() ?? attrId;
  } else if (attrId.startsWith("attributes/")) {
    attrId = attrId.replace("attributes/", "");
  }
  return attrId;
}

function normalizeBool(attr: LocationAttribute): boolean | null {
  const first = attr.values?.[0];
  if (first === undefined || first === null) return null;
  if (typeof first === "boolean") return first;
  const str = String(first).trim().toLowerCase();
  if (str === "true") return true;
  if (str === "false") return false;
  return null;
}

function normalizeEnum(attr: LocationAttribute): string | null {
  const first = attr.values?.[0];
  if (first === undefined || first === null) return null;
  return String(first).trim();
}

function normalizeRepeatedEnum(attr: LocationAttribute): string[] {
  const setValues = attr.repeatedEnumValue?.setValues ?? [];
  return Array.from(new Set(setValues.map((s) => s.trim()))).sort();
}

function normalizeUrl(attr: LocationAttribute): string[] {
  const uris = (attr.uriValues ?? [])
    .map((item) => (item.uri ?? "").trim())
    .filter((uri) => uri.length > 0);
  return uris;
}

export function areAttributeValuesEqual(
  a: LocationAttribute,
  b: LocationAttribute,
): boolean {
  if (a.valueType !== b.valueType) {
    return false;
  }

  switch (a.valueType) {
    case "BOOL":
      return normalizeBool(a) === normalizeBool(b);
    case "ENUM":
      return normalizeEnum(a) === normalizeEnum(b);
    case "REPEATED_ENUM": {
      const setA = normalizeRepeatedEnum(a);
      const setB = normalizeRepeatedEnum(b);
      if (setA.length !== setB.length) return false;
      return setA.every((val, idx) => val === setB[idx]);
    }
    case "URL": {
      const urlsA = normalizeUrl(a);
      const urlsB = normalizeUrl(b);
      if (urlsA.length !== urlsB.length) return false;
      return urlsA.every((val, idx) => val === urlsB[idx]);
    }
    default:
      return false;
  }
}

/**
 * Computes difference between current attributes and Google attributes.
 */
export function diffAttributes(
  current: LocationAttribute[],
  google: LocationAttribute[],
): AttributeDiffItem[] {
  const currentMap = new Map<string, LocationAttribute>();
  for (const attr of current) {
    const id = extractAttributeId(attr.name);
    currentMap.set(id, attr);
  }

  const googleMap = new Map<string, LocationAttribute>();
  for (const attr of google) {
    const id = extractAttributeId(attr.name);
    googleMap.set(id, attr);
  }

  const allIds = new Set<string>([...currentMap.keys(), ...googleMap.keys()]);
  const diffs: AttributeDiffItem[] = [];

  for (const id of allIds) {
    const curr = currentMap.get(id) ?? null;
    const goog = googleMap.get(id) ?? null;

    if (!curr && !goog) continue;

    if (!curr || !goog) {
      diffs.push({ attributeId: id, current: curr, google: goog });
      continue;
    }

    if (!areAttributeValuesEqual(curr, goog)) {
      diffs.push({ attributeId: id, current: curr, google: goog });
    }
  }

  return diffs.sort((a, b) => a.attributeId.localeCompare(b.attributeId));
}

/**
 * getGoogleUpdated only lists attributes Google itself holds a value for; an
 * attribute missing there is not a removal, so only rows where Google has a
 * value count as a suggestion (otherwise "Use Google's" would wipe the owner's value).
 */
export function isGoogleSuggestion(diff: AttributeDiffItem): boolean {
  return diff.google !== null;
}
