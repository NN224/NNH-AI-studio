// lib/assistant/reports/review-analysis-text.ts
// Words for a saved review analysis in the reader's language. The body and the plain-text copy
// both use these, so they always say the same thing.
import { getBcp47Locale } from "@/lib/i18n/locale";
import type { AuditTranslate } from "./audit-text";
import type { ReviewAnalysisContent, ReviewTheme } from "./types";

const STARS = ["5", "4", "3", "2", "1"] as const;

/** "2026-10" as "Oct 2026" in the reader's language (western digits in Arabic). */
export function formatReportMonth(month: string, locale: string): string {
  const [year, m] = month.split("-").map(Number);
  return new Intl.DateTimeFormat(getBcp47Locale(locale), {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, m - 1, 1)));
}

function formatReportDay(day: string, locale: string): string {
  return new Intl.DateTimeFormat(getBcp47Locale(locale), {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

export function repliedPercent(content: ReviewAnalysisContent): number | null {
  const { replied, total } = content.stats;
  return total === 0 ? null : Math.round((replied / total) * 100);
}

/** The sentence saying what was read, or null when nothing was. */
export function reviewAnalysisScope(
  content: ReviewAnalysisContent,
  t: AuditTranslate,
  locale: string,
): string | null {
  const { read, total, from, to } = content.stats;
  if (from === null || to === null) return null;
  return t("review_analysis_scope", {
    read,
    total,
    from: formatReportDay(from, locale),
    to: formatReportDay(to, locale),
  });
}

function themeText(
  theme: ReviewTheme,
  t: AuditTranslate,
  locale: string,
): string {
  const quotes = theme.quotes.map(
    (q) =>
      `  "${q.text}" (${t("review_analysis_quote_meta", { rating: q.rating, month: formatReportMonth(q.month, locale) })})`,
  );
  const head = `- ${theme.title} (${t("review_analysis_mentions", { count: theme.count })})`;
  return [head, `  ${theme.summary}`, ...quotes].join("\n");
}

function section(
  heading: string,
  themes: readonly ReviewTheme[],
  empty: string,
  t: AuditTranslate,
  locale: string,
): string {
  const rows =
    themes.length === 0
      ? [empty]
      : themes.map((th) => themeText(th, t, locale));
  return [heading, ...rows].join("\n");
}

function figuresLine(
  content: ReviewAnalysisContent,
  t: AuditTranslate,
): string {
  const { rating } = content.stats;
  const replied = repliedPercent(content);
  return [
    rating === null
      ? null
      : `${t("review_analysis_tile_rating")}: ${rating.toFixed(1)}`,
    replied === null
      ? null
      : `${t("review_analysis_tile_replied")}: ${replied}%`,
  ]
    .filter((part): part is string => part !== null)
    .join(" · ");
}

function distributionText(
  content: ReviewAnalysisContent,
  t: AuditTranslate,
): string {
  const rows = STARS.map((s) =>
    t("review_analysis_star_row", {
      stars: Number(s),
      count: content.stats.ratingCounts[s],
    }),
  );
  return [t("review_analysis_distribution"), ...rows].join("\n");
}

function actionsText(
  content: ReviewAnalysisContent,
  t: AuditTranslate,
): string {
  if (content.suggestions.length === 0) return "";
  const titles = new Map(
    [...content.complaints, ...content.praise].map((th) => [th.id, th.title]),
  );
  const rows = content.suggestions.map(
    (s) =>
      `- ${s.text} (${t("review_analysis_answers", { theme: titles.get(s.theme) ?? "" })})`,
  );
  return [t("review_analysis_actions"), ...rows].join("\n");
}

/** The whole analysis as plain text, for the viewer's Copy button. */
export function reviewAnalysisPlainText(
  title: string,
  content: ReviewAnalysisContent,
  t: AuditTranslate,
  locale: string,
): string {
  return [
    title,
    reviewAnalysisScope(content, t, locale) ?? "",
    figuresLine(content, t),
    distributionText(content, t),
    section(
      t("review_analysis_complaints"),
      content.complaints,
      t("review_analysis_no_complaints"),
      t,
      locale,
    ),
    section(
      t("review_analysis_praise"),
      content.praise,
      t("review_analysis_no_praise"),
      t,
      locale,
    ),
    actionsText(content, t),
  ]
    .filter((part) => part !== "")
    .join("\n\n");
}
