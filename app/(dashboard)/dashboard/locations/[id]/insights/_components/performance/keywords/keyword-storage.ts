// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/keywords/keyword-storage.ts
// LocalStorage persistence for user keyword preferences (hidden keywords and tag overrides)

import { logError } from "@/lib/logger";
import type { KeywordPreferences, RelevanceTag } from "./types";

const KEYWORD_PREFS_KEY = "search-keyword-preferences";

/**
 * Load keyword preferences from localStorage
 */
export function loadKeywordPreferences(locationId: string): KeywordPreferences {
  try {
    if (typeof window === "undefined") {
      return { hiddenKeywords: new Set(), tagOverrides: new Map() };
    }
    const stored = localStorage.getItem(`${KEYWORD_PREFS_KEY}-${locationId}`);
    if (stored === null) {
      return { hiddenKeywords: new Set(), tagOverrides: new Map() };
    }
    const parsed = JSON.parse(stored) as {
      hiddenKeywords?: string[];
      tagOverrides?: [string, RelevanceTag][];
    };
    return {
      hiddenKeywords: new Set(parsed.hiddenKeywords ?? []),
      tagOverrides: new Map(parsed.tagOverrides ?? []),
    };
  } catch {
    return { hiddenKeywords: new Set(), tagOverrides: new Map() };
  }
}

/**
 * Save keyword preferences to localStorage
 */
export function saveKeywordPreferences(
  locationId: string,
  prefs: KeywordPreferences,
): void {
  try {
    if (typeof window === "undefined") return;
    const data = {
      hiddenKeywords: Array.from(prefs.hiddenKeywords),
      tagOverrides: Array.from(prefs.tagOverrides.entries()),
    };
    localStorage.setItem(
      `${KEYWORD_PREFS_KEY}-${locationId}`,
      JSON.stringify(data),
    );
  } catch (err) {
    logError("[SearchKeywords] Failed to save preferences:", err);
  }
}
