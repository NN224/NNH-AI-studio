"use client";

import { useLocale, useTranslations } from "next-intl";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Lightbulb, Star, ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconChip, type IconChipTone } from "@/components/ui/icon-chip";
import {
  formatReportMonth,
  repliedPercent,
  reviewAnalysisScope,
} from "@/lib/assistant/reports/review-analysis-text";
import type {
  ReviewAnalysisContent,
  ReviewTheme,
} from "@/lib/assistant/reports/types";
import { Tile } from "./audit-report-body";

const STARS = ["5", "4", "3", "2", "1"] as const;

interface ReviewAnalysisReportBodyProps {
  locationId: string;
  content: ReviewAnalysisContent;
}

function Distribution({
  counts,
}: {
  counts: ReviewAnalysisContent["stats"]["ratingCounts"];
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  // Share of all reviews, as the Reviews tab draws it.
  const sum = Math.max(
    1,
    STARS.reduce((total, s) => total + counts[s], 0),
  );
  return (
    <section className="break-inside-avoid">
      <h3 dir="auto" className="mb-2 text-sm font-medium text-ui-9">
        {t("review_analysis_distribution")}
      </h3>
      <ul className="space-y-1.5">
        {STARS.map((stars) => (
          <li key={stars} className="flex items-center gap-3">
            <span className="sr-only">
              {t("review_analysis_star_row", {
                stars: Number(stars),
                count: counts[stars],
              })}
            </span>
            <span
              aria-hidden="true"
              className="flex w-8 shrink-0 items-center gap-1 text-xs font-medium tabular-nums text-ui-9"
            >
              {stars}
              <Star className="size-3 shrink-0 fill-warning-bg text-warning-bg" />
            </span>
            <span
              aria-hidden="true"
              className="block h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
            >
              <span
                className="block h-full rounded-full bg-warning-bg"
                style={{ width: `${(counts[stars] / sum) * 100}%` }}
              />
            </span>
            <span
              aria-hidden="true"
              className="w-10 shrink-0 text-end text-xs tabular-nums text-ui-6"
            >
              {counts[stars]}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ThemeRow({
  theme,
  tone,
  icon,
}: {
  theme: ReviewTheme;
  tone: IconChipTone;
  icon: typeof ThumbsUp;
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const locale = useLocale();
  return (
    <li className="flex gap-3 p-3 break-inside-avoid">
      <IconChip icon={icon} tone={tone} size="sm" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <p dir="auto" className="text-sm font-medium text-ui-11">
          {theme.title}
        </p>
        <p className="text-xs text-ui-6">
          {t("review_analysis_mentions", { count: theme.count })}
        </p>
        <p dir="auto" className="text-sm text-ui-8">
          {theme.summary}
        </p>
        {theme.quotes.map((quote) => (
          <blockquote
            key={quote.text}
            className="border-s-2 border-border ps-3 text-sm text-ui-8"
          >
            <p dir="auto">“{quote.text}”</p>
            <footer className="mt-0.5 text-xs text-ui-6">
              {t("review_analysis_quote_meta", {
                rating: quote.rating,
                month: formatReportMonth(quote.month, locale),
              })}
            </footer>
          </blockquote>
        ))}
      </div>
    </li>
  );
}

function ThemeSection({
  heading,
  empty,
  themes,
  tone,
  icon,
}: {
  heading: string;
  empty: string;
  themes: readonly ReviewTheme[];
  tone: IconChipTone;
  icon: typeof ThumbsUp;
}): React.JSX.Element {
  return (
    <section>
      <h3 dir="auto" className="mb-2 text-base font-semibold text-ui-12">
        {heading}
      </h3>
      {themes.length === 0 ? (
        <p dir="auto" className="text-sm text-ui-8">
          {empty}
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {themes.map((theme) => (
            <ThemeRow key={theme.id} theme={theme} tone={tone} icon={icon} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Suggestions({
  locationId,
  content,
}: ReviewAnalysisReportBodyProps): React.JSX.Element | null {
  const t = useTranslations("assistant_reports");
  if (content.suggestions.length === 0) return null;
  const titles = new Map(
    [...content.complaints, ...content.praise].map((th) => [th.id, th.title]),
  );
  return (
    <section>
      <h3 dir="auto" className="mb-2 text-base font-semibold text-ui-12">
        {t("review_analysis_actions")}
      </h3>
      <ul className="divide-y divide-border rounded-xl border border-border">
        {content.suggestions.map((s) => (
          <li key={s.text} className="flex gap-3 p-3 break-inside-avoid">
            <IconChip icon={Lightbulb} tone="brand" size="sm" />
            <div className="min-w-0 flex-1">
              <p dir="auto" className="text-sm font-medium text-ui-11">
                {s.text}
              </p>
              <p dir="auto" className="mt-0.5 text-xs text-ui-6">
                {t("review_analysis_answers", {
                  theme: titles.get(s.theme) ?? "",
                })}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <Button asChild variant="soft" size="sm" className="mt-3 print:hidden">
        <Link href={`/dashboard/locations/${locationId}/reviews`}>
          {t("audit_action_reviews")}
        </Link>
      </Button>
    </section>
  );
}

/** Review analysis: the counts, complaints first, then praise, then what to act on. */
export function ReviewAnalysisReportBody({
  locationId,
  content,
}: ReviewAnalysisReportBodyProps): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const locale = useLocale();
  const { stats } = content;
  const replied = repliedPercent(content);
  const scope = reviewAnalysisScope(content, t, locale);

  return (
    <div className="space-y-6">
      <p dir="auto" className="text-sm text-ui-8">
        {t("review_analysis_intro")}
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Tile
          value={String(stats.read)}
          label={t("review_analysis_tile_read")}
        />
        {stats.rating !== null && (
          <Tile
            value={stats.rating.toFixed(1)}
            label={t("review_analysis_tile_rating")}
            tone="border-transparent bg-warning-bg/10"
          />
        )}
        {replied !== null && (
          <Tile
            value={`${replied}%`}
            label={t("review_analysis_tile_replied")}
            tone="border-transparent bg-success-bg/10"
          />
        )}
      </div>
      {scope !== null && (
        <p dir="auto" className="text-xs text-ui-6">
          {scope}
        </p>
      )}
      <Distribution counts={stats.ratingCounts} />
      <ThemeSection
        heading={t("review_analysis_complaints")}
        empty={t("review_analysis_no_complaints")}
        themes={content.complaints}
        tone="danger"
        icon={ThumbsDown}
      />
      <ThemeSection
        heading={t("review_analysis_praise")}
        empty={t("review_analysis_no_praise")}
        themes={content.praise}
        tone="success"
        icon={ThumbsUp}
      />
      <Suggestions locationId={locationId} content={content} />
    </div>
  );
}
