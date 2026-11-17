// lib/google/demo-performance.ts
// Deterministic Business Profile performance numbers for the demo account's locations
// (lib/google/demo-responses.ts and scripts/seed-demo-account.ts). The same location and
// day always give the same value, with a weekday rhythm per venue type and no jumps.
import type { GoogleMetricType } from "./types/performance";

const BASE: Record<GoogleMetricType, number> = {
  BUSINESS_IMPRESSIONS_DESKTOP_MAPS: 21,
  BUSINESS_IMPRESSIONS_MOBILE_MAPS: 96,
  BUSINESS_IMPRESSIONS_DESKTOP_SEARCH: 27,
  BUSINESS_IMPRESSIONS_MOBILE_SEARCH: 74,
  CALL_CLICKS: 5,
  WEBSITE_CLICKS: 7,
  BUSINESS_DIRECTION_REQUESTS: 11,
  BUSINESS_BOOKINGS: 2,
  BUSINESS_CONVERSATIONS: 1,
  BUSINESS_FOOD_ORDERS: 1,
  BUSINESS_FOOD_MENU_CLICKS: 3,
};

/** Sunday..Saturday multipliers (getUTCDay order). */
const RHYTHM: Record<string, readonly number[]> = {
  velora: [0.88, 0.6, 0.7, 0.86, 1.18, 1.5, 1.36],
  "olive-ember": [0.95, 0.82, 0.85, 0.9, 1.15, 1.3, 1.25],
  "morning-ritual": [1.1, 0.95, 0.95, 0.98, 1.0, 1.12, 1.25],
  lumiere: [0.9, 0.85, 0.9, 0.95, 1.15, 1.2, 1.25],
  pulse: [1.1, 1.2, 1.18, 1.12, 1.0, 0.7, 0.85],
};
const FLAT_RHYTHM = [1, 1, 1, 1, 1, 1, 1];

const SCALE: Record<string, number> = {
  velora: 1.35,
  "olive-ember": 1.1,
  "morning-ritual": 0.85,
  lumiere: 0.7,
  pulse: 0.6,
};

/** FNV-1a, mapped to [0, 1). */
function unitHash(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) / 4294967296;
}

/** "locations/demo-velora" -> "velora". */
export function demoSlugOf(locationPath: string): string {
  return locationPath.replace(/^.*locations\//, "").replace(/^demo-/, "");
}

/** One metric's value for one day (YYYY-MM-DD) of a demo location. */
export function demoMetricValue(
  slug: string,
  metric: GoogleMetricType,
  date: string,
): number {
  const day = new Date(`${date}T00:00:00.000Z`);
  const rhythm = (RHYTHM[slug] ?? FLAT_RHYTHM)[day.getUTCDay()];
  const dayNumber = Math.floor(day.getTime() / 86_400_000);
  const trend = 1 + 0.14 * Math.sin(dayNumber / 23 + unitHash(slug) * 6);
  const noise = (unitHash(`${slug}|${metric}|${date}`) - 0.5) * 0.36;
  const value =
    BASE[metric] * (SCALE[slug] ?? 1) * rhythm * trend * (1 + noise);
  return Math.max(0, Math.round(value));
}

/** Every day from start to end (both YYYY-MM-DD), inclusive. */
export function demoDays(start: string, end: string): string[] {
  const days: string[] = [];
  const last = new Date(`${end}T00:00:00.000Z`).getTime();
  for (
    let t = new Date(`${start}T00:00:00.000Z`).getTime();
    t <= last && days.length < 1000;
    t += 86_400_000
  ) {
    days.push(new Date(t).toISOString().slice(0, 10));
  }
  return days;
}

const KEYWORDS: Record<string, readonly string[]> = {
  velora: [
    "night club business bay",
    "velora dubai",
    "ladies night dubai",
    "clubs near me",
    "best night club dubai",
    "velora guest list",
  ],
  "olive-ember": [
    "restaurant jumeirah",
    "olive and ember",
    "mediterranean restaurant dubai",
    "dinner near me",
    "wood fired grill dubai",
    "brunch jumeirah",
  ],
  "morning-ritual": [
    "cafe al quoz",
    "morning ritual cafe",
    "specialty coffee dubai",
    "breakfast near me",
    "coffee shop near me",
    "flat white dubai",
  ],
  lumiere: [
    "beauty salon dubai marina",
    "lumiere beauty lounge",
    "nail salon near me",
    "hair salon marina",
    "bridal makeup dubai",
    "lash extensions dubai",
  ],
  pulse: [
    "gym jlt",
    "pulse fitness studio",
    "personal trainer dubai",
    "hiit classes near me",
    "fitness studio jlt",
    "pilates jlt",
  ],
};

/**
 * The monthly search keywords response for a demo location. `month` (for
 * example "2026-10") moves each count a little, the same way every time, so
 * two months differ and the reports have something to compare.
 */
export function demoSearchKeywords(
  slug: string,
  month = "",
): {
  searchKeywordsCounts: Array<{
    searchKeyword: string;
    insightsValue: { value: string };
  }>;
} {
  const base = Math.round(420 * (SCALE[slug] ?? 1));
  return {
    searchKeywordsCounts: (KEYWORDS[slug] ?? []).map((keyword, i) => ({
      searchKeyword: keyword,
      insightsValue: {
        value: String(
          Math.round(
            (base / (i + 1) + unitHash(keyword) * 40) *
              (month === "" ? 1 : 0.85 + unitHash(keyword + month) * 0.3),
          ),
        ),
      },
    })),
  };
}
