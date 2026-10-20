// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/keywords/keyword-relevance.ts
// Pure relevance evaluation and stop-word helpers for search keywords

import type { RelevanceTag } from "./types";

/** Stop words ignored during keyword-to-category/business matching */
export const KEYWORD_STOP_WORDS = new Set([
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
export function normalizeWord(word: string): string {
  return word.toLowerCase().trim();
}

/**
 * Checks if two words match case-insensitively, handling singular/plural forms:
 * - exact match: "restaurant" === "restaurant"
 * - standard plural (+s / -s): "restaurants" vs "restaurant"
 * - es plural (+es / -es): "sandwiches" vs "sandwich"
 * - ies plural: "bakeries" vs "bakery"
 */
export function wordsMatchSingularPlural(w1: string, w2: string): boolean {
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
export function extractMeaningfulWords(text: string): string[] {
  return text
    .split(/[\s,\-/&|•·]+/)
    .map(normalizeWord)
    .filter((w) => w.length >= 3 && !KEYWORD_STOP_WORDS.has(w));
}

/**
 * Checks if a keyword matches any word in the business name or categories (case-insensitive, singular/plural)
 */
export function keywordMatchesBusinessOrCategories(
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

/**
 * Resolves effective relevance tag considering user overrides and category matches
 */
export function resolveEffectiveRelevance(
  keywordId: string,
  keywordText: string,
  rawRelevance: string | undefined,
  tagOverrides: Map<string, RelevanceTag>,
  businessName?: string,
  categories?: string[],
): RelevanceTag | undefined {
  const override = tagOverrides.get(keywordId);
  if (override !== undefined) return override;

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
