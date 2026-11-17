"use client";

// The Performance tab's main card: views chart, actions chart and the "updated on" date.

import { useLocale, useTranslations } from "next-intl";
import { BarChart3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IconChip } from "@/components/ui/icon-chip";
import type { InsightsPerformanceResult } from "@/app/actions/insights";
import { formatFullDate } from "@/lib/insights/format";
import type { Period } from "../insights-header";
import { ActionsChart } from "./actions-chart";
import { PerformanceChart } from "./performance-chart";

export function TrendsCard({
  data,
  period,
}: {
  data: InsightsPerformanceResult;
  period: Period;
}): React.JSX.Element {
  const t = useTranslations("insights");
  const locale = useLocale();

  return (
    <Card className="print:break-inside-avoid print:break-after-page">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <IconChip icon={BarChart3} tone="info" size="sm" />
              {t("performance_trends")}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {t("views_and_actions_over_time")}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              {t("updated_on", {
                date: formatFullDate(data.periodEnd, locale),
              })}
            </p>
          </div>
          {data.cached === true && (
            <Badge variant="outline" className="text-xs">
              {t("cached")}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="min-w-0 space-y-6">
        <PerformanceChart data={data.dailyBreakdown} period={period} />
        <div className="space-y-2 border-t border-border pt-4">
          <p className="text-sm font-medium text-foreground">
            {t("actions_chart_title")}
          </p>
          <ActionsChart data={data.dailyBreakdown} period={period} />
        </div>
      </CardContent>
    </Card>
  );
}
