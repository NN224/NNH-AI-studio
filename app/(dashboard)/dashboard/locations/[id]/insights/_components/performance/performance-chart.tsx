"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/performance-chart.tsx
// Line chart of profile views over time (actions have their own chart below it).

import { useMemo, memo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useTranslations, useLocale } from "next-intl";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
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

interface PerformanceChartProps {
  data: ProcessedDailyMetric[];
  period: Period;
}

export const PerformanceChart = memo(function PerformanceChart({
  data,
  period,
}: PerformanceChartProps): React.JSX.Element {
  const t = useTranslations("insights");
  const locale = useLocale();

  const chartData = useMemo(
    () =>
      data.map((item) => ({
        date: formatAxisDate(item.date, period === "7d", locale),
        fullDate: item.date,
        views: item.views.total,
        mapsViews: item.views.maps_desktop + item.views.maps_mobile,
        searchViews: item.views.search_desktop + item.views.search_mobile,
      })),
    [data, period, locale],
  );

  const viewsRange = useMemo(() => {
    const views = chartData.map((d) => d.views);
    return views.length === 0
      ? { min: 0, max: 0 }
      : { min: Math.min(...views), max: Math.max(...views) };
  }, [chartData]);

  return (
    <div
      role="img"
      aria-label={t("chart_aria_label", {
        days: data.length,
        minViews: formatCount(viewsRange.min, locale),
        maxViews: formatCount(viewsRange.max, locale),
      })}
    >
      <div className="h-[250px] sm:h-[300px] w-full min-h-[250px] sm:min-h-[300px] min-w-0">
        <ResponsiveContainer
          width="100%"
          height="100%"
          minHeight={250}
          minWidth={0}
        >
          <LineChart
            data={chartData}
            margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
            accessibilityLayer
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
              tickFormatter={(value: number) => formatCompact(value, locale)}
            />
            <Tooltip
              content={
                <ChartTooltip
                  breakdown={(day) => [
                    { label: t("maps"), value: Number(day.mapsViews) },
                    { label: t("search"), value: Number(day.searchViews) },
                  ]}
                />
              }
              cursor={{ stroke: "var(--color-border)" }}
            />
            <Line
              type="monotone"
              dataKey="views"
              name={t("views")}
              stroke="var(--color-info)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: "var(--color-info)" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Screen reader only table. sr-only sits on a div: a table ignores the 1px height
          and stretched the page far past the footer. */}
      <div className="sr-only">
        <Table>
          <caption>{t("performance_data_table")}</caption>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">{t("date")}</TableHead>
              <TableHead scope="col">{t("views")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {chartData.map((item) => (
              <TableRow key={item.fullDate}>
                <TableCell>
                  {formatAxisDate(item.fullDate, false, locale)}
                </TableCell>
                <TableCell>{formatCount(item.views, locale)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
});
