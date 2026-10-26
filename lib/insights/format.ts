// Number and date formatting for the Performance tab: western digits and Gregorian
// dates in Arabic too (see getBcp47Locale), e.g. "22 أكتوبر 2026".

import { getBcp47Locale } from "@/lib/i18n/locale";

export function formatCount(value: number, locale: string): string {
  return value.toLocaleString(getBcp47Locale(locale));
}

/** 12400 -> "12.4K" (en) or "12.4 ألف" (ar); short enough for a chart axis. */
export function formatCompact(value: number, locale: string): string {
  return new Intl.NumberFormat(getBcp47Locale(locale), {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

/** Accepts "YYYY-MM-DD" or an ISO timestamp; calendar dates are read as UTC so they never shift a day. */
export function formatFullDate(value: string | Date, locale: string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(getBcp47Locale(locale), {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Chart axis label for a "YYYY-MM-DD" day: weekday for short periods, day and month otherwise. */
export function formatAxisDate(
  day: string,
  weekday: boolean,
  locale: string,
): string {
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return day;
  return new Intl.DateTimeFormat(
    getBcp47Locale(locale),
    weekday
      ? { weekday: "short", timeZone: "UTC" }
      : { month: "short", day: "numeric", timeZone: "UTC" },
  ).format(date);
}
