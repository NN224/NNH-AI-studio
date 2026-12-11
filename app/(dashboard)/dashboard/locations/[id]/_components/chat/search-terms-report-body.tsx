"use client";

import { useLocale, useTranslations } from "next-intl";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatReportMonth } from "@/lib/assistant/reports/review-analysis-text";
import {
  searchTermsIntro,
  searchTermValue,
} from "@/lib/assistant/reports/search-terms-text";
import type {
  SearchTermMove,
  SearchTermRow,
  SearchTermsReportContent,
} from "@/lib/assistant/reports/types";
import { Tile } from "./audit-report-body";

// Trend chips are tinted green or red (2026-11-17 colour decision); new is info, same neutral.
const MOVE_LOOK: Record<SearchTermMove, string> = {
  up: "bg-success-bg/10 text-success",
  down: "bg-danger-bg/10 text-danger",
  new: "bg-info-bg/10 text-info",
  same: "bg-muted text-ui-7",
};

interface SearchTermsReportBodyProps {
  locationId: string;
  content: SearchTermsReportContent;
}

function TermRow({ row }: { row: SearchTermRow }): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const locale = useLocale();
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 break-inside-avoid">
      <div className="min-w-40 flex-1">
        <p dir="auto" className="text-sm font-medium break-words text-ui-11">
          {row.term}
        </p>
        {row.group !== null && (
          <p className="text-xs text-ui-6">
            {t(`search_terms_group_${row.group}`)}
          </p>
        )}
      </div>
      <span className="text-sm font-semibold text-ui-12 tabular-nums">
        {searchTermValue(row, t, locale)}
      </span>
      {row.move !== null && (
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-medium",
            MOVE_LOOK[row.move],
          )}
        >
          {t(`search_terms_move_${row.move}`)}
        </span>
      )}
      {/* The venue's own name is never something to add, so it carries no profile mark. */}
      {row.group === "brand" ? null : row.inProfile ? (
        <span className="inline-flex items-center gap-1 text-xs text-success">
          <Check aria-hidden="true" className="size-3.5" />
          {t("search_terms_in_profile")}
        </span>
      ) : (
        <span className="text-xs text-ui-6">
          {t("search_terms_not_in_profile")}
        </span>
      )}
    </li>
  );
}

function UseRow({
  term,
  base,
}: {
  term: string;
  base: string;
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  // The chat's ?prompt= fills the composer without sending (prompt-param.ts).
  const prompt = encodeURIComponent(t("search_terms_post_prompt", { term }));
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 p-3 break-inside-avoid">
      <p dir="auto" className="min-w-40 flex-1 text-sm font-medium text-ui-11">
        {term}
      </p>
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button asChild variant="outline" size="sm">
          <Link href={`${base}/profile#description`}>
            {t("search_terms_action_profile")}
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={`${base}/assistant?prompt=${prompt}`}>
            {t("search_terms_action_post")}
          </Link>
        </Button>
      </div>
    </li>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <section>
      <h3 dir="auto" className="mb-2 text-base font-semibold text-ui-12">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Tiles({
  content,
}: {
  content: SearchTermsReportContent;
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const locale = useLocale();
  // The venue's own name is not a missing term.
  const missing = content.terms.filter(
    (row) => !row.inProfile && row.group !== "brand",
  ).length;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <Tile
        value={String(content.terms.length)}
        label={t("search_terms_tile_listed")}
      />
      <Tile
        value={formatReportMonth(content.month, locale)}
        label={t("search_terms_tile_month")}
      />
      <Tile value={String(missing)} label={t("search_terms_tile_missing")} />
    </div>
  );
}

/** "Where to use them": terms not in the profile, each with the two places to write it. */
function UseSection({
  terms,
  base,
}: {
  terms: readonly string[];
  base: string;
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  return (
    <Section title={t("search_terms_section_use")}>
      {terms.length === 0 ? (
        <p dir="auto" className="text-sm text-ui-8">
          {t("search_terms_use_none")}
        </p>
      ) : (
        <>
          <p dir="auto" className="mb-2 text-sm text-ui-8">
            {t("search_terms_use_intro")}
          </p>
          <ul className="divide-y divide-border rounded-xl border border-border">
            {terms.map((term) => (
              <UseRow key={term} term={term} base={base} />
            ))}
          </ul>
        </>
      )}
    </Section>
  );
}

/** Search terms: tiles, every listed term with its number, then where the missing ones fit. */
export function SearchTermsReportBody({
  locationId,
  content,
}: SearchTermsReportBodyProps): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const locale = useLocale();
  const base = `/dashboard/locations/${locationId}`;

  return (
    <div className="space-y-6">
      <p dir="auto" className="text-sm text-ui-8">
        {searchTermsIntro(content, t, locale)}
      </p>
      <Tiles content={content} />

      <Section title={t("search_terms_section_list")}>
        <ul className="divide-y divide-border rounded-xl border border-border">
          {content.terms.map((row) => (
            <TermRow key={row.term} row={row} />
          ))}
        </ul>
      </Section>

      {content.newTerms.length > 0 && (
        <Section title={t("search_terms_section_new")}>
          <ul className="flex flex-wrap gap-2">
            {content.newTerms.map((term) => (
              <li
                key={term}
                dir="auto"
                className="rounded-full border border-border px-2.5 py-1 text-xs text-ui-9"
              >
                {term}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <UseSection terms={content.toUse} base={base} />

      <ul className="space-y-1 text-xs text-ui-6">
        <li dir="auto">{t("search_terms_note_meaning")}</li>
        <li dir="auto">{t("search_terms_note_delay")}</li>
        <li dir="auto">{t("search_terms_note_threshold")}</li>
      </ul>
    </div>
  );
}
