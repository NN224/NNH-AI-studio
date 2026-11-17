// lib/assistant/reports/search-terms-text.ts
// Words for a saved search terms report, from the assistant_reports messages of the reader's
// language. The body and the plain-text copy both use these, so they always say the same thing.
import { formatCount } from "@/lib/insights/format";
import type { AuditTranslate } from "./audit-text";
import { formatReportMonth } from "./review-analysis-text";
import type { SearchTermRow, SearchTermsReportContent } from "./types";

/** Google's count, or "fewer than N" for a term under Google's threshold. */
export function searchTermValue(
  row: SearchTermRow,
  t: AuditTranslate,
  locale: string,
): string {
  return row.below
    ? t("search_terms_below", { count: row.value })
    : formatCount(row.value, locale);
}

/** The headline under the title: which month, and what it is compared with. */
export function searchTermsIntro(
  content: SearchTermsReportContent,
  t: AuditTranslate,
  locale: string,
): string {
  const month = formatReportMonth(content.month, locale);
  return content.compared === null
    ? t("search_terms_intro", { month })
    : t("search_terms_intro_compared", {
        month,
        compared: formatReportMonth(content.compared, locale),
      });
}

function rowText(
  row: SearchTermRow,
  t: AuditTranslate,
  locale: string,
): string {
  const parts = [
    searchTermValue(row, t, locale),
    row.move === null ? "" : t(`search_terms_move_${row.move}`),
    row.group === null ? "" : t(`search_terms_group_${row.group}`),
    t(
      row.inProfile ? "search_terms_in_profile" : "search_terms_not_in_profile",
    ),
  ].filter((part) => part !== "");
  return `- ${row.term}: ${parts.join(" · ")}`;
}

/** The whole report as plain text, for the viewer's Copy button. */
export function searchTermsPlainText(
  title: string,
  content: SearchTermsReportContent,
  t: AuditTranslate,
  locale: string,
): string {
  const list = (heading: string, terms: readonly string[]): string =>
    terms.length === 0
      ? ""
      : [heading, ...terms.map((term) => `- ${term}`)].join("\n");
  return [
    title,
    searchTermsIntro(content, t, locale),
    [
      t("search_terms_section_list"),
      ...content.terms.map((row) => rowText(row, t, locale)),
    ].join("\n"),
    list(t("search_terms_section_new"), content.newTerms),
    list(t("search_terms_section_use"), content.toUse),
    [
      t("search_terms_note_meaning"),
      t("search_terms_note_delay"),
      t("search_terms_note_threshold"),
    ].join("\n"),
  ]
    .filter((part) => part !== "")
    .join("\n\n");
}
