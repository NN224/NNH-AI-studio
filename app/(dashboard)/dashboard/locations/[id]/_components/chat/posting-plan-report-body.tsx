"use client";

import { useLocale, useTranslations } from "next-intl";
import { Copy, ImageIcon, Send } from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { copyTextWithToast } from "@/lib/client/clipboard-feedback";
import {
  formatPlanDay,
  planWeekHeading,
  planWeeks,
  type PlanWeek,
} from "@/lib/assistant/reports/posting-plan-text";
import type {
  PostingPlanContent,
  PostingPlanItem,
} from "@/lib/assistant/reports/types";
import { Tile } from "./audit-report-body";

interface PostingPlanReportBodyProps {
  locationId: string;
  reportId: string;
  content: PostingPlanContent;
}

interface PlanRowProps {
  item: PostingPlanItem;
  /** Opens the Posts tab with this item's text in the composer. */
  postHref: string;
}

function DateChip({ day }: { day: string }): React.JSX.Element {
  const locale = useLocale();
  return (
    <span className="flex w-14 shrink-0 flex-col items-center rounded-lg bg-primary/10 py-1.5 text-brand">
      <span className="text-xs font-medium">
        {formatPlanDay(day, locale, { weekday: "short" })}
      </span>
      <span className="text-lg font-semibold leading-tight tabular-nums">
        {formatPlanDay(day, locale, { day: "numeric" })}
      </span>
    </span>
  );
}

function PlanRow({ item, postHref }: PlanRowProps): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  return (
    <li className="flex gap-3 p-3 break-inside-avoid">
      <DateChip day={item.date} />
      <div className="min-w-0 flex-1 space-y-2">
        <p dir="auto" className="text-sm font-medium text-ui-11">
          {item.topic}
        </p>
        <p
          dir="auto"
          className="whitespace-pre-line text-sm leading-relaxed text-ui-8"
        >
          {item.text}
        </p>
        {item.photo !== "" && (
          <p className="flex items-start gap-1.5 text-xs text-ui-6">
            <ImageIcon
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
            <span dir="auto">
              {t("posting_plan_photo", { photo: item.photo })}
            </span>
          </p>
        )}
        <div className="flex flex-wrap gap-2 pt-1 print:hidden">
          <Button asChild variant="soft" size="sm">
            <Link href={postHref}>
              <Send className="rtl:-scale-x-100" aria-hidden="true" />
              {t("posting_plan_review")}
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              void copyTextWithToast(item.text, {
                success: t("copied"),
                error: t("copy_failed"),
              })
            }
          >
            <Copy aria-hidden="true" />
            {t("posting_plan_copy_text")}
          </Button>
        </div>
      </div>
    </li>
  );
}

function WeekSection({
  week,
  hrefOf,
}: {
  week: PlanWeek;
  hrefOf: (item: PostingPlanItem) => string;
}): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const locale = useLocale();
  return (
    <section>
      <h3 dir="auto" className="mb-2 text-base font-semibold text-ui-12">
        {planWeekHeading(week, t, locale)}
      </h3>
      <ul className="divide-y divide-border rounded-xl border border-border">
        {week.items.map((item) => (
          <PlanRow key={item.date} item={item} postHref={hrefOf(item)} />
        ))}
      </ul>
    </section>
  );
}

/** Posting plan: what it is, three tiles, then the posts week by week. */
export function PostingPlanReportBody({
  locationId,
  reportId,
  content,
}: PostingPlanReportBodyProps): React.JSX.Element {
  const t = useTranslations("assistant_reports");
  const locale = useLocale();
  const weeks = planWeeks(content);
  const first = content.items[0];
  // The Posts page reads the text from the saved report, so the URL stays short.
  const hrefOf = (item: PostingPlanItem): string =>
    `/dashboard/locations/${locationId}/posts?plan=${reportId}&item=${content.items.indexOf(item)}`;

  return (
    <div className="space-y-6">
      <p dir="auto" className="text-sm text-ui-8">
        {t("posting_plan_intro")}
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Tile
          value={String(content.items.length)}
          label={t("posting_plan_tile_posts")}
          tone="border-transparent bg-primary/10"
        />
        <Tile
          value={String(weeks.length)}
          label={t("posting_plan_tile_weeks")}
        />
        {first !== undefined && (
          <Tile
            value={formatPlanDay(first.date, locale, {
              day: "numeric",
              month: "short",
            })}
            label={t("posting_plan_tile_first")}
          />
        )}
      </div>
      {weeks.map((week) => (
        <WeekSection key={week.week} week={week} hrefOf={hrefOf} />
      ))}
    </div>
  );
}
