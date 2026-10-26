"use client";

// Calls, direction requests and website clicks per day: a small chart of their own,
// because actions are far fewer than views and vanish on the views scale.

import { useMemo, memo } from "react";
import { useTranslations, useLocale } from "next-intl";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { Period } from "../insights-header";
import type { ProcessedDailyMetric } from "@/lib/google/types/performance";
import {
  formatAxisDate,
  formatCompact,
  formatCount,
} from "@/lib/insights/format";
import { ChartTooltip } from "./chart-tooltip";

interface ActionsChartProps {
  data: ProcessedDailyMetric[];
  period: Period;
}

export const ActionsChart = memo(function ActionsChart({
  data,
  period,
}: ActionsChartProps): React.JSX.Element {
  const t = useTranslations("insights");
  const locale = useLocale();

  const chartData = useMemo(
    () =>
      data.map((item) => ({
        date: formatAxisDate(item.date, period === "7d", locale),
        fullDate: item.date,
        calls: item.actions.calls,
        directions: item.actions.directions,
        website: item.actions.website,
      })),
    [data, period, locale],
  );

  const total = chartData.reduce(
    (sum, d) => sum + d.calls + d.directions + d.website,
    0,
  );

  return (
    <div
      role="img"
      aria-label={t("actions_chart_aria_label", {
        days: data.length,
        total: formatCount(total, locale),
      })}
      className="h-[200px] w-full min-w-0"
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        minHeight={200}
        minWidth={0}
      >
        <LineChart
          data={chartData}
          margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--color-border)"
            vertical={false}
          />
          <XAxis
            dataKey="date"
            stroke="var(--color-muted-foreground)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            minTickGap={16}
          />
          <YAxis
            stroke="var(--color-muted-foreground)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            width={44}
            allowDecimals={false}
            tickFormatter={(value: number) => formatCompact(value, locale)}
          />
          <Tooltip
            content={<ChartTooltip />}
            cursor={{ stroke: "var(--color-border)" }}
          />
          <Legend
            verticalAlign="top"
            align="right"
            iconType="circle"
            iconSize={8}
            formatter={(value: string) => (
              <span className="text-xs text-muted-foreground">{value}</span>
            )}
          />
          <Line
            type="monotone"
            dataKey="calls"
            name={t("phone_calls")}
            stroke="var(--color-chart-4)"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="directions"
            name={t("direction_requests")}
            stroke="var(--color-chart-3)"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="website"
            name={t("website_clicks")}
            stroke="var(--color-chart-5)"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
});
