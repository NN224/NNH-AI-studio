/**
 * lib/google/performance-window.ts
 * Pure helpers for window calculation, trailing-zero trimming, and percentage change.
 */

export interface DailyPoint {
  date: string;
  viewsTotal?: number;
  actionsTotal?: number;
  views?: { total: number };
  actions?: { total: number };
}

function getItemTotals(item: DailyPoint): { views: number; actions: number } {
  const views = item.viewsTotal ?? item.views?.total ?? 0;
  const actions = item.actionsTotal ?? item.actions?.total ?? 0;
  return { views, actions };
}

/**
 * Find the latest date that is not part of a trailing run of days where both
 * totals are 0. Trailing zeros at the end are treated as not-yet-published by
 * Google; zeros in the middle are real.
 */
export function lastCompleteDate<T extends DailyPoint>(
  daily: T[],
): string | null {
  if (!daily || daily.length === 0) return null;
  for (let i = daily.length - 1; i >= 0; i--) {
    const { views, actions } = getItemTotals(daily[i]);
    if (views > 0 || actions > 0) {
      return daily[i].date;
    }
  }
  return null;
}

/**
 * Return the daily metrics array without the trailing unpublished zero run.
 */
export function trimTrailingUnpublished<T extends DailyPoint>(daily: T[]): T[] {
  if (!daily || daily.length === 0) return [];
  let lastIndex = -1;
  for (let i = daily.length - 1; i >= 0; i--) {
    const { views, actions } = getItemTotals(daily[i]);
    if (views > 0 || actions > 0) {
      lastIndex = i;
      break;
    }
  }
  if (lastIndex === -1) {
    return [];
  }
  return daily.slice(0, lastIndex + 1);
}

function parseDateParts(dateStr: string): {
  year: number;
  month: number;
  day: number;
} {
  const parts = dateStr.split("-").map((p) => parseInt(p, 10));
  return { year: parts[0], month: parts[1], day: parts[2] };
}

function formatDateParts(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDaysToDateStr(dateStr: string, deltaDays: number): string {
  const { year, month, day } = parseDateParts(dateStr);
  const date = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return formatDateParts(date);
}

/**
 * Build comparison periods from the last complete date with equal lengths,
 * using whole calendar dates (YYYY-MM-DD, no times).
 * current = the `days` dates ending at lastComplete.
 * previous = the `days` dates immediately before.
 */
export function comparableWindows(
  lastComplete: string,
  days: number,
): {
  current: { start: string; end: string };
  previous: { start: string; end: string };
} {
  if (days < 1) {
    throw new Error("days must be at least 1");
  }
  const currentEnd = lastComplete;
  const currentStart = addDaysToDateStr(lastComplete, -(days - 1));
  const previousEnd = addDaysToDateStr(currentStart, -1);
  const previousStart = addDaysToDateStr(previousEnd, -(days - 1));

  return {
    current: {
      start: currentStart,
      end: currentEnd,
    },
    previous: {
      start: previousStart,
      end: previousEnd,
    },
  };
}

/**
 * Calculate percentage change between current and previous values.
 * Returns null when previous is 0 so the UI can show 'new' or '-' instead of a fake +100%.
 */
export function percentChange(
  current: number,
  previous: number,
): number | null {
  if (previous === 0) {
    return null;
  }
  return Math.round(((current - previous) / previous) * 100);
}

/**
 * Fill missing middle days with empty metrics so that daily series has continuous dates.
 */
export function fillMissingDays<T extends { date: string }>(
  daily: T[],
  startDate: string,
  endDate: string,
  createEmptyDay: (date: string) => T,
): T[] {
  const map = new Map<string, T>();
  for (const item of daily) {
    map.set(item.date, item);
  }

  const result: T[] = [];
  const { year: sY, month: sM, day: sD } = parseDateParts(startDate);
  const { year: eY, month: eM, day: eD } = parseDateParts(endDate);
  const start = new Date(Date.UTC(sY, sM - 1, sD));
  const end = new Date(Date.UTC(eY, eM - 1, eD));

  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const dateStr = formatDateParts(d);
    const existing = map.get(dateStr);
    if (existing) {
      result.push(existing);
    } else {
      result.push(createEmptyDay(dateStr));
    }
  }

  return result;
}
