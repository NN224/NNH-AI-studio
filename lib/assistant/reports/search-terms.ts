// lib/assistant/reports/search-terms.ts
// The "Search terms guests use" report: Google's monthly search terms for the venue, the latest
// month with data, each term marked as written in the profile or not and compared with the month
// before. Pure, no AI. Hidden terms, groups and the profile match are the Performance tab's own.
import {
  matchSearchTerms,
  type ProfileTexts,
} from "@/lib/insights/match-search-terms";
import type {
  SearchTermGroup,
  SearchTermMove,
  SearchTermRow,
  SearchTermsReportContent,
} from "./types";

export const SEARCH_TERMS_LIMITS = {
  /** Months loaded, the last full calendar months. */
  months: 3,
  maxTerms: 25,
  maxNew: 10,
  maxToUse: 10,
} as const;

interface MonthKeyword {
  keyword: string;
  impressions: number;
  isBelowThreshold?: boolean;
  /** The Performance tab's effective tag (user override first); absent when untagged. */
  group?: SearchTermGroup;
}

export interface SearchTermsInput {
  /** Only the months Google returned terms for, in any order ("YYYY-MM"). */
  months: ReadonlyArray<{ month: string; keywords: readonly MonthKeyword[] }>;
  /** keyword_preferences.hiddenKeywords. */
  hidden: readonly string[];
  profile: ProfileTexts;
}

// Same key as keywordKey() on the Performance tab.
const termKey = (keyword: string): string => keyword.trim().toLowerCase();

/** The full calendar months before `now` (UTC), newest first. */
export function lastFullMonths(
  now: Date,
  count: number,
): Array<{ year: number; month: number }> {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1 - i, 1),
    );
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
  });
}

function monthBefore(month: string): string {
  const [year, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(year, m - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

// Presence decides "new"; up, down and same need a real count in both months.
function moveOf(
  current: MonthKeyword,
  previous: ReadonlyMap<string, MonthKeyword> | null,
): SearchTermMove | null {
  if (previous === null) return null;
  const before = previous.get(termKey(current.keyword));
  if (before === undefined) return "new";
  if (current.isBelowThreshold === true || before.isBelowThreshold === true) {
    return null;
  }
  if (current.impressions === before.impressions) return "same";
  return current.impressions > before.impressions ? "up" : "down";
}

// The venue's own name is never advice: people who type it already know the venue.
const suggestable = (row: SearchTermRow): boolean =>
  !row.inProfile &&
  row.group !== "brand" &&
  row.group !== "competitor" &&
  row.group !== "irrelevant";

/** The report, or null when no month has a term left after the hidden ones. */
export function buildSearchTerms(
  input: SearchTermsInput,
): SearchTermsReportContent | null {
  const hidden = new Set(input.hidden.map(termKey));
  const visible = input.months
    .map((m) => ({
      month: m.month,
      keywords: m.keywords.filter((k) => !hidden.has(termKey(k.keyword))),
    }))
    .filter((m) => m.keywords.length > 0)
    .sort((a, b) => b.month.localeCompare(a.month));
  const latest = visible[0];
  if (latest === undefined) return null;

  const compared = monthBefore(latest.month);
  const prior = visible.find((m) => m.month === compared);
  const previous =
    prior === undefined
      ? null
      : new Map(prior.keywords.map((k) => [termKey(k.keyword), k]));

  const top = [...latest.keywords]
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, SEARCH_TERMS_LIMITS.maxTerms);
  const terms: SearchTermRow[] = matchSearchTerms(top, input.profile).map(
    (m, i) => ({
      term: m.keyword,
      value: m.impressions,
      below: m.isBelowThreshold === true,
      inProfile: m.foundIn.length > 0,
      group: top[i].group ?? null,
      move: moveOf(top[i], previous),
    }),
  );

  return {
    month: latest.month,
    compared: previous === null ? null : compared,
    terms,
    newTerms: latest.keywords
      .filter((k) => moveOf(k, previous) === "new")
      .slice(0, SEARCH_TERMS_LIMITS.maxNew)
      .map((k) => k.keyword),
    toUse: terms
      .filter(suggestable)
      .slice(0, SEARCH_TERMS_LIMITS.maxToUse)
      .map((row) => row.term),
  };
}
