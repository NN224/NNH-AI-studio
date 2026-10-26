// Pure split of profile views by where (Maps / Search) and on what (mobile / desktop).

import { percentChange } from "@/lib/google/performance-window";
import type { ViewMetrics } from "@/lib/google/types/performance";

export interface WhereFoundPart {
  key: "maps" | "search" | "mobile" | "desktop";
  value: number;
  /** Share of all views, whole percent. */
  sharePct: number;
  /** Change against the previous period; null when it had no views. */
  changePct: number | null;
}

interface WhereFound {
  total: number;
  sources: [WhereFoundPart, WhereFoundPart];
  devices: [WhereFoundPart, WhereFoundPart];
}

function parts(v: ViewMetrics): Record<WhereFoundPart["key"], number> {
  return {
    maps: v.maps_desktop + v.maps_mobile,
    search: v.search_desktop + v.search_mobile,
    mobile: v.maps_mobile + v.search_mobile,
    desktop: v.maps_desktop + v.search_desktop,
  };
}

/** Null when there are no views to split. Shares are whole percents of that total. */
export function splitWhereFound(
  current: ViewMetrics,
  previous: ViewMetrics | null,
): WhereFound | null {
  const cur = parts(current);
  const prev = previous === null ? null : parts(previous);
  const total = cur.maps + cur.search;
  if (total <= 0) return null;
  const part = (key: WhereFoundPart["key"]): WhereFoundPart => ({
    key,
    value: cur[key],
    sharePct: Math.round((cur[key] / total) * 100),
    changePct: prev === null ? null : percentChange(cur[key], prev[key]),
  });
  return {
    total,
    sources: [part("maps"), part("search")],
    devices: [part("mobile"), part("desktop")],
  };
}
