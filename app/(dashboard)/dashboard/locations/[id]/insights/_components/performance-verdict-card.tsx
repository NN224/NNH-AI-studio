"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance-verdict-card.tsx
// Top-of-tab verdict: did profile views drop in the selected period, and the likely reason.

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatCount } from "@/lib/insights/format";
import { performanceVerdict } from "@/lib/overview/hub-verdicts";
import type { ExplainedMetric } from "@/lib/overview/explain-metrics";
import {
  getActionLabel,
  getReasonText,
} from "../../overview/_components/metric-reasons";

interface PerformanceVerdictCardProps {
  views: ExplainedMetric;
  /** Length of the selected period in days. */
  days: number;
}

export function PerformanceVerdictCard({
  views,
  days,
}: PerformanceVerdictCardProps): React.JSX.Element | null {
  const t = useTranslations("insights");
  const tReasons = useTranslations("overview_reasons");
  const locale = useLocale();
  if (views.value === null) return null;

  const pct = views.changePct;
  const needsYou = performanceVerdict(pct) === "attention";
  const count = formatCount(views.value, locale);
  const sentence = needsYou
    ? t("verdict_drop", { percent: Math.abs(pct ?? 0), days })
    : pct === null
      ? t("verdict_no_previous", { views: count, days })
      : pct > 10
        ? t("verdict_up", { percent: pct, days })
        : t("verdict_steady", { views: count, days });

  return (
    <Card size="compact" className="gap-3 tabular-nums print:hidden">
      <Badge
        variant="outline"
        className={
          needsYou
            ? "w-fit border-warning-border/40 bg-warning-bg/15 font-medium text-warning"
            : "w-fit border-success-border/40 bg-success-bg/15 font-medium text-success"
        }
      >
        {needsYou ? t("verdict_needs_you") : t("verdict_all_good")}
      </Badge>
      <p className="max-w-xl text-sm font-medium text-foreground">{sentence}</p>
      {needsYou && views.reason !== undefined && views.action !== undefined && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-xl text-xs text-muted-foreground">
            {getReasonText(tReasons, views.reason)}
          </p>
          <Button variant="outline" size="sm" asChild>
            <Link href={views.action.href}>
              {getActionLabel(tReasons, views.action.labelKey)}
            </Link>
          </Button>
        </div>
      )}
    </Card>
  );
}
