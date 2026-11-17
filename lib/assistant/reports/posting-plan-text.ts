// lib/assistant/reports/posting-plan-text.ts
// Weeks, dates and the plain-text copy of a saved posting plan, in the reader's language. The
// body and the Copy button both use these, so they always say the same thing.
import { getBcp47Locale } from "@/lib/i18n/locale";
import type { AuditTranslate } from "./audit-text";
import type { PostingPlanContent, PostingPlanItem } from "./types";

const DAY_MS = 86_400_000;

export interface PlanWeek {
  /** 1-based. */
  week: number;
  from: string;
  to: string;
  items: PostingPlanItem[];
}

const dayNumber = (day: string): number =>
  Math.round(Date.parse(`${day}T00:00:00Z`) / DAY_MS);
const dayOf = (n: number): string =>
  new Date(n * DAY_MS).toISOString().slice(0, 10);

/** The calendar day a number of days after day (YYYY-MM-DD). */
export const addDays = (day: string, days: number): string =>
  dayOf(dayNumber(day) + days);

/** Items grouped in 7-day weeks from the plan's start; weeks without items are left out. */
export function planWeeks(content: PostingPlanContent): PlanWeek[] {
  const start = dayNumber(content.start);
  const weekOf = (item: PostingPlanItem): number =>
    Math.floor((dayNumber(item.date) - start) / 7);
  const indexes = [...new Set(content.items.map(weekOf))].sort((a, b) => a - b);
  return indexes.map((index) => ({
    week: index + 1,
    from: dayOf(start + index * 7),
    to: dayOf(start + index * 7 + 6),
    items: content.items.filter((item) => weekOf(item) === index),
  }));
}

/** "2026-11-18" in the reader's language, western digits in Arabic. */
export function formatPlanDay(
  day: string,
  locale: string,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(getBcp47Locale(locale), {
    ...options,
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

/** "Nov 18 – 24" (one range, as the reader's language writes it). */
export function formatDayRange(
  from: string,
  to: string,
  locale: string,
): string {
  return new Intl.DateTimeFormat(getBcp47Locale(locale), {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).formatRange(new Date(`${from}T00:00:00Z`), new Date(`${to}T00:00:00Z`));
}

/** "Week 1 · Nov 18 – 24". */
export function planWeekHeading(
  week: PlanWeek,
  t: AuditTranslate,
  locale: string,
): string {
  const range = formatDayRange(week.from, week.to, locale);
  return t("posting_plan_week", { week: week.week, range });
}

/** The whole plan as plain text, for the viewer's Copy button. */
export function postingPlanPlainText(
  title: string,
  content: PostingPlanContent,
  t: AuditTranslate,
  locale: string,
): string {
  const weeks = planWeeks(content).map((week) => {
    const items = week.items.map((item) =>
      [
        `${formatPlanDay(item.date, locale, { weekday: "long", day: "numeric", month: "long" })}: ${item.topic}`,
        item.text,
        item.photo === "" ? "" : t("posting_plan_photo", { photo: item.photo }),
      ]
        .filter((line) => line !== "")
        .join("\n"),
    );
    return [planWeekHeading(week, t, locale), ...items].join("\n\n");
  });
  return [title, t("posting_plan_intro"), ...weeks].join("\n\n");
}
