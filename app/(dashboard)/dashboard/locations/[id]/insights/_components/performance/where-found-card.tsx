"use client";

// "Where customers found you": profile views by Google Maps / Search and by mobile / desktop,
// with the change against the previous period. Real numbers only.

import { useLocale, useTranslations } from "next-intl";
import { Smartphone } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IconChip } from "@/components/ui/icon-chip";
import { formatCount } from "@/lib/insights/format";
import {
  splitWhereFound,
  type WhereFoundPart,
} from "@/lib/insights/where-found";
import type { ViewMetrics } from "@/lib/google/types/performance";

function Change({ pct }: { pct: number | null }): React.JSX.Element {
  const t = useTranslations("insights");
  if (pct === null) {
    return (
      <span
        className="text-xs text-muted-foreground"
        title={t("trend_no_previous")}
        aria-label={t("trend_no_previous")}
      >
        —
      </span>
    );
  }
  const tone =
    pct === 0
      ? "text-muted-foreground"
      : pct > 0
        ? "text-success"
        : "text-danger";
  return (
    <span dir="ltr" className={`text-xs ${tone}`}>
      {pct > 0 ? "+" : pct < 0 ? "−" : ""}
      {Math.abs(pct)}%
    </span>
  );
}

function Bars({
  parts,
  labels,
}: {
  parts: readonly WhereFoundPart[];
  labels: Record<WhereFoundPart["key"], string>;
}): React.JSX.Element {
  const locale = useLocale();
  return (
    <ul className="space-y-3">
      {parts.map((part) => (
        <li key={part.key} className="space-y-1.5">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-foreground">{labels[part.key]}</span>
            <span className="flex items-baseline gap-3 tabular-nums">
              <span className="font-medium text-foreground">
                {formatCount(part.value, locale)}
              </span>
              <span className="w-10 text-end text-xs text-muted-foreground">
                {part.sharePct}%
              </span>
              <span className="w-12 text-end">
                <Change pct={part.changePct} />
              </span>
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-info-bg"
              style={{ width: `${part.sharePct}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function WhereFoundCard({
  views,
  previous,
}: {
  views: ViewMetrics;
  previous: ViewMetrics | null;
}): React.JSX.Element | null {
  const t = useTranslations("insights");
  const split = splitWhereFound(views, previous);
  if (split === null) return null;
  const labels = {
    maps: t("where_maps"),
    search: t("where_search"),
    mobile: t("where_mobile"),
    desktop: t("where_desktop"),
  };

  return (
    <Card className="print:break-inside-avoid">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconChip icon={Smartphone} tone="info" size="sm" />
          {t("where_found_title")}
        </CardTitle>
        <p className="text-sm text-muted-foreground">{t("where_found_desc")}</p>
      </CardHeader>
      <CardContent className="grid gap-6 sm:grid-cols-2">
        <Bars parts={split.sources} labels={labels} />
        <Bars parts={split.devices} labels={labels} />
      </CardContent>
    </Card>
  );
}
