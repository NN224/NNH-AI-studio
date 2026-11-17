// lib/assistant/reports/monthly-report-text.ts
// Words for a saved monthly report, from the assistant_reports messages of the reader's language.
// The body and the plain-text copy both use these, so they always say the same thing.
import { getBcp47Locale } from "@/lib/i18n/locale";
import { formatCount } from "@/lib/insights/format";
import type { AuditTranslate } from "./audit-text";
import type { MonthlyReportContent, MonthlyRow, MonthlyRowId } from "./types";

type SearchTerm = NonNullable<MonthlyReportContent["searchTerms"]>[number];

/** Rows compared in percent; the others show both months side by side only. */
export const MONTHLY_PERCENT_ROWS: ReadonlySet<MonthlyRowId> = new Set([
  "views",
  "views_search",
  "views_maps",
  "calls",
  "directions",
  "website",
  "bookings",
  "reviews_new",
  "posts",
]);

/** "2026-10" as "October 2026" (western digits in Arabic). */
export function formatLongMonth(month: string, locale: string): string {
  return new Intl.DateTimeFormat(getBcp47Locale(locale), {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
}

/** A row's number in the reader's format; the rating keeps one decimal. */
export function monthlyValue(
  id: MonthlyRowId,
  value: number,
  locale: string,
): string {
  return id === "reviews_rating"
    ? value.toLocaleString(getBcp47Locale(locale), {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })
    : formatCount(value, locale);
}

function monthlyChange(changePct: number): string {
  return `${changePct > 0 ? "+" : ""}${changePct}%`;
}

export function monthlyHeading(
  content: MonthlyReportContent,
  t: AuditTranslate,
  locale: string,
): string {
  return t("monthly_report_heading", {
    venue: content.venue,
    month: formatLongMonth(content.month, locale),
  });
}

export function monthlyTermValue(
  term: SearchTerm,
  t: AuditTranslate,
  locale: string,
): string {
  return term.below
    ? t("search_terms_below", { count: term.value })
    : formatCount(term.value, locale);
}

function rowText(row: MonthlyRow, t: AuditTranslate, locale: string): string {
  const previous =
    row.previous === null
      ? ""
      : ` (${t("monthly_report_col_previous")}: ${monthlyValue(row.id, row.previous, locale)})`;
  const change =
    row.changePct === null ? "" : ` ${monthlyChange(row.changePct)}`;
  return `- ${t(`monthly_report_row_${row.id}`)}: ${monthlyValue(row.id, row.current, locale)}${previous}${change}`;
}

function sectionText(
  heading: string,
  lines: readonly string[] | null,
  t: AuditTranslate,
): string {
  return [heading, ...(lines ?? [t("monthly_report_section_failed")])].join(
    "\n",
  );
}

function writtenText(content: MonthlyReportContent, t: AuditTranslate): string {
  const { written } = content;
  if (written === null) {
    return content.writtenMissing === null
      ? ""
      : t(`monthly_report_written_${content.writtenMissing}`);
  }
  const list = (heading: string, items: readonly string[]): string =>
    items.length === 0
      ? ""
      : [heading, ...items.map((i) => `- ${i}`)].join("\n");
  return [
    written.summary,
    list(t("monthly_report_highlights"), written.highlights),
    list(t("monthly_report_next_steps"), written.nextSteps),
  ]
    .filter((part) => part !== "")
    .join("\n\n");
}

function termLines(
  terms: readonly SearchTerm[],
  t: AuditTranslate,
  locale: string,
): string[] {
  return terms.length === 0
    ? [t("monthly_report_terms_none")]
    : terms.map(
        (term) => `- ${term.term}: ${monthlyTermValue(term, t, locale)}`,
      );
}

/** The whole report as plain text, for the viewer's Copy button. */
export function monthlyReportPlainText(
  title: string,
  content: MonthlyReportContent,
  t: AuditTranslate,
  locale: string,
): string {
  const { performance, reviews, posts, searchTerms } = content;
  const rows = (list: readonly MonthlyRow[]): string[] =>
    list.map((row) => rowText(row, t, locale));
  return [
    `${title}\n${monthlyHeading(content, t, locale)}`,
    writtenText(content, t),
    sectionText(
      t("monthly_report_section_performance"),
      performance === null
        ? null
        : [
            ...rows(performance.rows),
            ...(performance.complete ? [] : [t("monthly_report_partial")]),
          ],
      t,
    ),
    sectionText(
      t("monthly_report_section_reviews"),
      reviews === null
        ? null
        : [...rows(reviews.rows), reviewsStanding(reviews, t, locale)],
      t,
    ),
    sectionText(
      t("monthly_report_section_posts"),
      posts === null ? null : rows([posts]),
      t,
    ),
    sectionText(
      t("monthly_report_section_terms"),
      searchTerms === null ? null : termLines(searchTerms, t, locale),
      t,
    ),
  ]
    .filter((part) => part !== "")
    .join("\n\n");
}

/** The location's standing rating and review count, as stored. */
export function reviewsStanding(
  reviews: NonNullable<MonthlyReportContent["reviews"]>,
  t: AuditTranslate,
  locale: string,
): string {
  return reviews.rating === null
    ? t("monthly_report_standing_count", { count: reviews.total })
    : t("monthly_report_standing", {
        rating: monthlyValue("reviews_rating", reviews.rating, locale),
        count: reviews.total,
      });
}
