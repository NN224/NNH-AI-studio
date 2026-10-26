"use client";

import type React from "react";
import { useLocale, useTranslations } from "next-intl";
import type { ChangelogEntry, ChangelogItem } from "@/config/changelog";
import { cn } from "@/lib/utils";
import { formatReleaseDate, pickText } from "./localize";

interface TimelineItemProps {
  entry: ChangelogEntry;
  index: number;
  isLast: boolean;
}

const CHANGE_BADGE_STYLES: Record<
  ChangelogItem["type"],
  { pill: string; dot: string; labelKey: string }
> = {
  new: {
    pill: "border-success-border/30 bg-success-bg/10 text-success",
    dot: "bg-success-bg",
    labelKey: "type_feat",
  },
  improved: {
    pill: "border-info-border/30 bg-info-bg/10 text-info",
    dot: "bg-info-bg",
    labelKey: "type_improve",
  },
  fix: {
    pill: "border-warning-border/30 bg-warning-bg/10 text-warning",
    dot: "bg-warning-bg",
    labelKey: "type_fix",
  },
  breaking: {
    pill: "border-danger-border/30 bg-danger-bg/10 text-danger",
    dot: "bg-danger-bg",
    labelKey: "type_breaking",
  },
};

export function TimelineItem({
  entry,
  index: _index,
  isLast,
}: TimelineItemProps): React.JSX.Element {
  const t = useTranslations("changelog");
  const locale = useLocale();
  const stats = {
    new: entry.changes.filter((c) => c.type === "new").length,
    improved: entry.changes.filter((c) => c.type === "improved").length,
    fix: entry.changes.filter((c) => c.type === "fix").length,
  };

  return (
    <article
      className={cn(
        "grid grid-cols-1 gap-8 py-12 first:pt-0 lg:grid-cols-12 lg:items-start",
        !isLast && "border-b border-dashed border-border",
      )}
    >
      <div className="flex flex-col items-start gap-3 lg:sticky lg:top-24 lg:col-span-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="font-mono text-2xl font-semibold tracking-tight text-foreground">
            {entry.version}
          </h2>
          {entry.isCurrent === true ? (
            <span className="inline-flex items-center gap-1.5 rounded-sm border border-success-border/40 bg-success-bg/10 px-2 py-0.5 text-xs font-medium text-success">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-success-bg"
              />
              {t("current")}
            </span>
          ) : null}
        </div>

        <p className="text-base font-medium text-foreground">
          {pickText(entry.title, locale)}
        </p>

        <p className="text-xs tabular-nums text-muted-foreground">
          {formatReleaseDate(entry.date, locale)}
        </p>

        <div className="mt-1 flex w-full flex-wrap gap-x-4 gap-y-2 border-t border-border pt-4 text-xs tabular-nums text-muted-foreground">
          {stats.new > 0 ? (
            <span>
              <strong className="font-semibold text-foreground">
                {stats.new}
              </strong>{" "}
              {t("new_features", { count: stats.new })}
            </span>
          ) : null}
          {stats.improved > 0 ? (
            <span>
              <strong className="font-semibold text-foreground">
                {stats.improved}
              </strong>{" "}
              {t("improvements", { count: stats.improved })}
            </span>
          ) : null}
          {stats.fix > 0 ? (
            <span>
              <strong className="font-semibold text-foreground">
                {stats.fix}
              </strong>{" "}
              {t("bug_fixes", { count: stats.fix })}
            </span>
          ) : null}
        </div>
      </div>

      <div className="border-t border-border pt-6 lg:col-span-8 lg:border-s lg:border-t-0 lg:ps-10 lg:pt-0">
        {entry.changes.map((change, changeIndex) => {
          const style = CHANGE_BADGE_STYLES[change.type];
          return (
            <div
              key={changeIndex}
              className="grid grid-cols-1 gap-2 border-b border-border py-4 first:pt-0 last:border-b-0 last:pb-0 sm:grid-cols-[110px_1fr] sm:items-start sm:gap-5"
            >
              <span
                className={cn(
                  "inline-flex w-fit items-center gap-1.5 rounded-sm border px-2 py-0.5 text-2xs font-medium",
                  style.pill,
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn("size-1.5 rounded-full", style.dot)}
                />
                {t(style.labelKey)}
              </span>

              <div>
                <h3 className="font-medium text-foreground">
                  {pickText(change.title, locale)}
                </h3>
                {change.description !== undefined ? (
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {pickText(change.description, locale)}
                  </p>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}
