import type React from "react";
import Link from "next/link";
import { ChartNoAxesColumn } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type {
  ExplainedMetrics,
  MetricKey,
} from "@/lib/overview/explain-metrics";
import type { DailyPoint } from "@/lib/overview/performance-series";
import { performanceVerdict } from "@/lib/overview/hub-verdicts";
import { formatLocaleNumber } from "@/lib/utils";
import {
  getActionLabel,
  getMetricLabel,
  getReasonText,
} from "./metric-reasons";
import { OverviewCard } from "./overview-card";
import { PerformanceChart } from "./performance-chart";

const ORDER: readonly MetricKey[] = [
  "views",
  "searches",
  "calls",
  "directions",
];

interface PerformanceCardProps {
  href: string;
  metrics: ExplainedMetrics | null;
  series: DailyPoint[];
}

function Change({ pct }: { pct: number | null }): React.JSX.Element {
  if (pct === null) return <span className="w-10" />;
  const tone =
    pct === 0
      ? "text-muted-foreground"
      : pct > 0
        ? "text-success"
        : "text-danger";
  return (
    <span dir="ltr" className={`w-10 text-end text-xs ${tone}`}>
      {pct > 0 ? "+" : pct < 0 ? "−" : ""}
      {Math.abs(pct)}%
    </span>
  );
}

export function PerformanceCard({
  href,
  metrics,
  series,
}: PerformanceCardProps): React.JSX.Element {
  const t = useTranslations("overview_hub");
  const tReasons = useTranslations("overview_reasons");
  const locale = useLocale();
  const viewsPct = metrics?.views.changePct ?? null;
  const hasData = metrics !== null && metrics.views.value !== null;
  const sentence = !hasData
    ? t("performance_no_data")
    : viewsPct !== null && viewsPct > 10
      ? t("performance_up", { percent: viewsPct })
      : viewsPct !== null && viewsPct < -10
        ? t("performance_down", { percent: Math.abs(viewsPct) })
        : t("performance_steady");

  return (
    <OverviewCard
      icon={ChartNoAxesColumn}
      tone="brand"
      title={t("performance_title")}
      verdict={hasData ? performanceVerdict(viewsPct) : undefined}
      sentence={sentence}
      buttonLabel={t("performance_button")}
      href={href}
    >
      {series.length > 0 ? (
        <PerformanceChart
          data={series}
          viewsLabel={tReasons("metric_views")}
          actionsLabel={t("performance_actions")}
          ariaLabel={t("performance_chart_aria", { days: series.length })}
        />
      ) : null}
      {metrics !== null ? (
        <ul className="space-y-1.5">
          {ORDER.map((key) => {
            const m = metrics[key];
            return (
              <li key={key} className="text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-muted-foreground">
                    {getMetricLabel(tReasons, key)}
                  </span>
                  <span className="flex items-baseline gap-3 tabular-nums">
                    <span className="font-medium">
                      {m.value !== null
                        ? formatLocaleNumber(m.value, locale)
                        : "—"}
                    </span>
                    <Change pct={m.changePct} />
                  </span>
                </div>
                {m.reason !== undefined && m.action !== undefined ? (
                  <p className="text-xs text-muted-foreground">
                    {getReasonText(tReasons, m.reason)}{" "}
                    <Link
                      href={m.action.href}
                      className="font-medium text-brand underline-offset-2 hover:underline"
                    >
                      {getActionLabel(tReasons, m.action.labelKey)}
                    </Link>
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </OverviewCard>
  );
}
