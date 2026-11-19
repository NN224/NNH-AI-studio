// Keyword preferences (hidden keywords and tag overrides). The database copy
// is the source of truth; localStorage is only a fast first paint.

import { logError } from "@/lib/logger";
import type { StoredKeywordPreferences } from "@/app/actions/keyword-preferences";
import type { RelevanceTag } from "@/lib/insights/keyword-relevance";
import type { KeywordPreferences } from "./types";

const KEYWORD_PREFS_KEY = "search-keyword-preferences";

// Older versions stored choices by list position ("2026-9-3"), which pointed
// at a different keyword every month; those entries are discarded.
const LEGACY_POSITION_ID = /^\d{4}-\d{1,2}-\d+$/;

/** Preferences are keyed by keyword text so they hold across months. */
export function keywordKey(keyword: string): string {
  return keyword.trim().toLowerCase();
}

function emptyPreferences(): KeywordPreferences {
  return { hiddenKeywords: new Set(), tagOverrides: new Map() };
}

export function isEmptyPreferences(prefs: KeywordPreferences): boolean {
  return prefs.hiddenKeywords.size === 0 && prefs.tagOverrides.size === 0;
}

export function loadKeywordPreferences(locationId: string): KeywordPreferences {
  try {
    if (typeof window === "undefined") return emptyPreferences();
    const stored = localStorage.getItem(`${KEYWORD_PREFS_KEY}-${locationId}`);
    if (stored === null) return emptyPreferences();
    const parsed = JSON.parse(stored) as {
      hiddenKeywords?: string[];
      tagOverrides?: [string, RelevanceTag][];
    };
    const isKeywordText = (key: string): boolean =>
      !LEGACY_POSITION_ID.test(key);
    return {
      hiddenKeywords: new Set(
        (parsed.hiddenKeywords ?? []).filter(isKeywordText),
      ),
      tagOverrides: new Map(
        (parsed.tagOverrides ?? []).filter(([key]) => isKeywordText(key)),
      ),
    };
  } catch {
    return emptyPreferences();
  }
}

export function saveKeywordPreferences(
  locationId: string,
  prefs: KeywordPreferences,
): void {
  try {
    if (typeof window === "undefined") return;
    localStorage.setItem(
      `${KEYWORD_PREFS_KEY}-${locationId}`,
      JSON.stringify({
        hiddenKeywords: Array.from(prefs.hiddenKeywords),
        tagOverrides: Array.from(prefs.tagOverrides.entries()),
      }),
    );
  } catch (err) {
    logError("[SearchKeywords] Failed to save preferences:", err);
  }
}

export function toStoredPreferences(
  prefs: KeywordPreferences,
): StoredKeywordPreferences {
  return {
    hiddenKeywords: Array.from(prefs.hiddenKeywords),
    tagOverrides: Object.fromEntries(prefs.tagOverrides),
  };
}

export function fromStoredPreferences(
  stored: StoredKeywordPreferences,
): KeywordPreferences {
  return {
    hiddenKeywords: new Set(stored.hiddenKeywords),
    tagOverrides: new Map(Object.entries(stored.tagOverrides)),
  };
}
