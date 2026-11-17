"use client";

import { useLocale, useTranslations } from "next-intl";
import { Eye, Newspaper, Search, Star, type LucideIcon } from "lucide-react";
import { IconChip, type IconChipTone } from "@/components/ui/icon-chip";
import { Table } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  formatLongMonth,
  MONTHLY_PERCENT_ROWS,
  monthlyHeading,
  monthlyTermValue,
  monthlyValue,
  reviewsStanding,
} from "@/lib/assistant/reports/monthly-report-text";
import type {
  MonthlyReportContent,
  MonthlyRow,
} from "@/lib/assistant/reports/types";
import { TrendBadge } from "../../insights/_components/stats-cards/trend-badge";

interface MonthlyReportBodyProps {
  content: MonthlyReportContent;
}

// Shown under "Profile views" as its Search / Maps split.
const SUB_ROWS = new Set<MonthlyRow["id"]>(["views_search", "views_maps"]);

// Same threshold as the Performance tab's stat cards: under 5% either way is steady.
function directionOf(changePct: number): "up" | "down" | "stable" {
  if (changePct > 5) return "up";
  return changePct < -5 ? "down" : "stable";
}

function Section({
  icon,
  tone,
  title,
  children,
}: {
  icon: LucideIcon;
  tone: IconChipTone;
  title: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <section className="break-inside-avoid">
      <h4 className="mb-2 flex items-center gap-2 text-base font-semibold text-ui-12">
        <IconChip icon={icon} tone={tone} size="sm" />
        <span dir="auto">{title}</span>
      </h4>
      {children}
    </section>
  );
}

function Note({ text }: { text: string }): React.JSX.Element {
  return (
    <p dir="auto" className="text-sm text-ui-7">
      {text}
    </p>
  );
}

function Row({ row }: { row: MonthlyRow }): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const locale = useLocale();
  const sub = SUB_ROWS.has(row.id);
  return (
    <tr className="border-t border-border">
      <th
        scope="row"
        dir="auto"
        className={cn(
          "py-2 pe-2 text-start font-normal",
          sub ? "ps-4 text-xs text-ui-7" : "text-sm text-ui-10",
        )}
      >
        {t(`monthly_report_row_${row.id}`)}
      </th>
      <td className="px-2 py-2 text-end text-sm font-semibold text-ui-12 tabular-nums">
        {monthlyValue(row.id, row.current, locale)}
      </td>
      <td className="px-2 py-2 text-end text-sm text-ui-7 tabular-nums">
        {row.previous === null
          ? "—"
          : monthlyValue(row.id, row.previous, locale)}
      </td>
      <td className="ps-2 py-2 text-end">
        {MONTHLY_PERCENT_ROWS.has(row.id) && (
          <TrendBadge
            value={row.changePct}
            direction={
              row.changePct === null ? "stable" : directionOf(row.changePct)
            }
          />
        )}
      </td>
    </tr>
  );
}

function RowsTable({
  rows,
}: {
  rows: readonly MonthlyRow[];
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  return (
    <div className="rounded-xl border border-border px-3">
      <Table className="border-collapse">
        <thead>
          <tr className="text-xs text-ui-6">
            <th scope="col" className="py-2 text-start font-normal">
              <span className="sr-only">{t("monthly_report_col_metric")}</span>
            </th>
            <th scope="col" className="px-2 py-2 text-end font-normal">
              {t("monthly_report_col_this")}
            </th>
            <th scope="col" className="px-2 py-2 text-end font-normal">
              {t("monthly_report_col_previous")}
            </th>
            <th scope="col" className="ps-2 py-2 text-end font-normal">
              {t("monthly_report_col_change")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <Row key={row.id} row={row} />
          ))}
        </tbody>
      </Table>
    </div>
  );
}

function WrittenPart({
  content,
}: {
  content: MonthlyReportContent;
}): React.JSX.Element | null {
  const t = useTranslations("assistant_reports");
  const { written, writtenMissing } = content;
  if (written === null) {
    return writtenMissing === null ? null : (
      <p dir="auto" className="text-xs text-ui-6">
        {t(`monthly_report_written_${writtenMissing}`)}
      </p>
    );
  }
  const list = (title: string, items: readonly string[]): React.ReactNode =>
    items.length > 0 && (
      <div>
        <p dir="auto" className="text-sm font-semibold text-ui-11">
          {title}
        </p>
        <ul className="mt-1 list-disc space-y-1 ps-5 text-sm text-ui-9">
          {items.map((item) => (
            <li key={item} dir="auto">
              {item}
            </li>
          ))}
        </ul>
      </div>
    );
  return (
    <div className="space-y-3 break-inside-avoid">
      <p dir="auto" className="text-base leading-relaxed text-ui-11">
        {written.summary}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {list(t("monthly_report_highlights"), written.highlights)}
        {list(t("monthly_report_next_steps"), written.nextSteps)}
      </div>
    </div>
  );
}

function PerformanceSection({
  section,
}: {
  section: MonthlyReportContent["performance"];
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  return (
    <Section
      icon={Eye}
      tone="info"
      title={t("monthly_report_section_performance")}
    >
      {section === null ? (
        <Note text={t("monthly_report_section_failed")} />
      ) : (
        <>
          <RowsTable rows={section.rows} />
          {!section.complete && (
            <p dir="auto" className="mt-2 text-xs text-ui-6">
              {t("monthly_report_partial")}
            </p>
          )}
        </>
      )}
    </Section>
  );
}

function ReviewsSection({
  section,
}: {
  section: MonthlyReportContent["reviews"];
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const locale = useLocale();
  return (
    <Section
      icon={Star}
      tone="warning"
      title={t("monthly_report_section_reviews")}
    >
      {section === null ? (
        <Note text={t("monthly_report_section_failed")} />
      ) : (
        <>
          <RowsTable rows={section.rows} />
          <p dir="auto" className="mt-2 text-xs text-ui-6">
            {reviewsStanding(section, t, locale)}
          </p>
        </>
      )}
    </Section>
  );
}

function TermsSection({
  terms,
}: {
  terms: MonthlyReportContent["searchTerms"];
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const locale = useLocale();
  return (
    <Section
      icon={Search}
      tone="info"
      title={t("monthly_report_section_terms")}
    >
      {terms === null || terms.length === 0 ? (
        <Note
          text={t(
            terms === null
              ? "monthly_report_section_failed"
              : "monthly_report_terms_none",
          )}
        />
      ) : (
        <ol className="divide-y divide-border rounded-xl border border-border">
          {terms.map((term) => (
            <li key={term.term} className="flex items-center gap-3 px-3 py-2">
              <span
                dir="auto"
                className="min-w-0 flex-1 text-sm break-words text-ui-10"
              >
                {term.term}
              </span>
              <span className="text-sm font-semibold text-ui-12 tabular-nums">
                {monthlyTermValue(term, t, locale)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}

/** Monthly report: a document to hand over. Summary first, then the numbers per section. */
export function MonthlyReportBody({
  content,
}: MonthlyReportBodyProps): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const locale = useLocale();
  return (
    <div className="space-y-6">
      <header className="break-inside-avoid">
        <h3 dir="auto" className="text-xl font-semibold text-ui-12">
          {monthlyHeading(content, t, locale)}
        </h3>
        <p dir="auto" className="mt-0.5 text-sm text-ui-7">
          {t("monthly_report_compared", {
            month: formatLongMonth(content.previousMonth, locale),
          })}
        </p>
      </header>
      <WrittenPart content={content} />
      <PerformanceSection section={content.performance} />
      <ReviewsSection section={content.reviews} />
      <Section
        icon={Newspaper}
        tone="info"
        title={t("monthly_report_section_posts")}
      >
        {content.posts === null ? (
          <Note text={t("monthly_report_section_failed")} />
        ) : (
          <RowsTable rows={[content.posts]} />
        )}
      </Section>
      <TermsSection terms={content.searchTerms} />
    </div>
  );
}
