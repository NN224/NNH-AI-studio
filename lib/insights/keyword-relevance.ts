// lib/insights/keyword-relevance.ts
// Pure relevance evaluation and stop-word helpers for search keywords. Shared by the
// Performance tab and the assistant's search terms and audit reports.

import type { LocationAddress } from "@/lib/types/location";

/** Relevance tag of a search term; brand = the venue's own name. */
export type RelevanceTag =
  | "relevant"
  | "location"
  | "irrelevant"
  | "competitor"
  | "brand";

/** Stop words ignored during keyword-to-category/business matching */
const KEYWORD_STOP_WORDS = new Set([
  "and",
  "the",
  "for",
  "with",
  "from",
  "into",
  "during",
  "including",
  "until",
  "against",
  "among",
  "throughout",
  "despite",
  "towards",
  "upon",
  "concerning",
  "to",
  "in",
  "on",
  "by",
  "about",
  "like",
  "through",
  "over",
  "before",
  "between",
  "after",
  "since",
  "without",
  "under",
  "within",
  "along",
  "following",
  "across",
  "behind",
  "beyond",
  "plus",
  "except",
  "but",
  "up",
  "out",
  "around",
  "down",
  "off",
  "above",
  "near",
  "co",
  "llc",
  "ltd",
  "inc",
  "&",
  "-",
  "•",
]);

/**
 * Normalizes a word for matching (lowercased, trimmed)
 */
function normalizeWord(word: string): string {
  return word.toLowerCase().trim();
}

/**
 * Checks if two words match case-insensitively, handling singular/plural forms:
 * - exact match: "restaurant" === "restaurant"
 * - standard plural (+s / -s): "restaurants" vs "restaurant"
 * - es plural (+es / -es): "sandwiches" vs "sandwich"
 * - ies plural: "bakeries" vs "bakery"
 */
function wordsMatchSingularPlural(w1: string, w2: string): boolean {
  const a = normalizeWord(w1);
  const b = normalizeWord(w2);

  if (a === b) return true;
  if (a.length < 3 || b.length < 3) return false;

  // Check standard +s
  if (a + "s" === b || b + "s" === a) return true;

  // Check +es
  if (a + "es" === b || b + "es" === a) return true;

  // Check ies -> y (e.g. bakeries <-> bakery)
  if (a.endsWith("ies") && a.slice(0, -3) + "y" === b) return true;
  if (b.endsWith("ies") && b.slice(0, -3) + "y" === a) return true;

  return false;
}

/**
 * Extracts meaningful tokens (words >= 3 characters, non-stop-words)
 */
function extractMeaningfulWords(text: string): string[] {
  return text
    .split(/[\s,\-/&|•·]+/)
    .map(normalizeWord)
    .filter((w) => w.length >= 3 && !KEYWORD_STOP_WORDS.has(w));
}

/**
 * Checks if a keyword matches any word in the business name or categories (case-insensitive, singular/plural)
 */
function keywordMatchesBusinessOrCategories(
  keyword: string,
  businessName?: string,
  categories?: string[],
): boolean {
  const kwWords = extractMeaningfulWords(keyword);
  if (kwWords.length === 0) return false;

  const targetSources: string[] = [];
  if (businessName) targetSources.push(businessName);
  if (Array.isArray(categories)) {
    targetSources.push(...categories);
  }

  const targetWords = targetSources.flatMap(extractMeaningfulWords);

  for (const kwWord of kwWords) {
    for (const targetWord of targetWords) {
      if (wordsMatchSingularPlural(kwWord, targetWord)) {
        return true;
      }
    }
  }

  return false;
}

const foldAccents = (text: string): string =>
  text.normalize("NFD").replace(/\p{M}/gu, "");

const foldedWords = (text: string): string[] =>
  extractMeaningfulWords(foldAccents(text));

const hasWord = (words: readonly string[], word: string): boolean =>
  words.some((w) => wordsMatchSingularPlural(w, word));

/** The locality and area of an address, the words "Dubai Night Club" shares with its city. */
export function addressPlaces(
  address: Pick<LocationAddress, "locality" | "administrativeArea"> | null,
): string[] {
  return [address?.locality, address?.administrativeArea].filter(
    (p): p is string => typeof p === "string" && p.trim() !== "",
  );
}

/**
 * A term is the venue's name when it carries every distinctive word of the name: the name's
 * words minus category words, the address's area and stop words. No such words, no brand.
 */
function isBrandTerm(
  keyword: string,
  businessName: string | undefined,
  categories: readonly string[],
  places: readonly string[],
): boolean {
  if (businessName === undefined) return false;
  const generic = [...categories, ...places].flatMap(foldedWords);
  const nameWords = foldedWords(businessName).filter(
    (w) => !hasWord(generic, w),
  );
  if (nameWords.length === 0) return false;
  const kwWords = foldedWords(keyword);
  return nameWords.every((w) => hasWord(kwWords, w));
}

/**
 * Resolves effective relevance tag: user override, then brand, then category and name matches
 */
export function resolveEffectiveRelevance(
  keywordId: string,
  keywordText: string,
  rawRelevance: string | undefined,
  tagOverrides: Map<string, RelevanceTag>,
  businessName?: string,
  categories?: string[],
  places: readonly string[] = [],
): RelevanceTag | undefined {
  const override = tagOverrides.get(keywordId);
  if (override !== undefined) return override;
  if (isBrandTerm(keywordText, businessName, categories ?? [], places)) {
    return "brand";
  }

  const typedRawRelevance = rawRelevance as RelevanceTag | undefined;

  // Rule: a keyword must NOT be tagged Irrelevant when it matches a word in
  // the location's primary or additional category names or business name
  // (case-insensitive, singular/plural).
  const matches = keywordMatchesBusinessOrCategories(
    keywordText,
    businessName,
    categories,
  );

  if (matches) {
    if (typedRawRelevance === "irrelevant" || typedRawRelevance === undefined) {
      return "relevant";
    }
  }

  return typedRawRelevance;
}
