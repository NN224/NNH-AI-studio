// Pure matcher: where does each search term already appear in the profile?

export type TermSource = "description" | "category" | "post";

interface SearchTermInput {
  keyword: string;
  impressions: number;
  isBelowThreshold?: boolean;
}

interface ProfileTexts {
  description: string | null;
  categories: readonly string[];
  postTexts: readonly string[];
}

export interface MatchedSearchTerm extends SearchTermInput {
  foundIn: TermSource[];
}

// Lower-case, drop Arabic diacritics and tatweel, fold alef/ya/ta-marbuta forms,
// turn punctuation into single spaces so "Cafe," matches "cafe".
export function normalizeText(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[ً-ٰٟـ]/g, "")
      .replace(/[آأإ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      // English plural "s" dropped on both sides, so "night clubs" matches "night club".
      .replace(/\b([a-z]{3,})s\b/g, "$1")
      .trim()
  );
}

// shortcut: plain substring match, so Arabic prefixes (ال, و) still count; upgrade if false positives appear.
function contains(haystack: string, needle: string): boolean {
  return needle !== "" && haystack.includes(needle);
}

export function matchSearchTerms(
  terms: readonly SearchTermInput[],
  profile: ProfileTexts,
): MatchedSearchTerm[] {
  const description = normalizeText(profile.description ?? "");
  const categories = profile.categories.map(normalizeText);
  const posts = profile.postTexts.map(normalizeText);

  return terms.map((term) => {
    const needle = normalizeText(term.keyword);
    const foundIn: TermSource[] = [];
    if (contains(description, needle)) foundIn.push("description");
    if (categories.some((c) => contains(c, needle))) foundIn.push("category");
    if (posts.some((p) => contains(p, needle))) foundIn.push("post");
    return { ...term, foundIn };
  });
}
