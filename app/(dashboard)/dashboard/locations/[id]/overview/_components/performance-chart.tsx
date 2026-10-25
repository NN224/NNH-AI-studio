"use client";

import type React from "react";
import { useLocale } from "next-intl";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
} from "recharts";
import type { DailyPoint } from "@/lib/overview/performance-series";

interface PerformanceChartProps {
  data: DailyPoint[];
  viewsLabel: string;
  actionsLabel: string;
  ariaLabel: string;
}

export function PerformanceChart({
  data,
  viewsLabel,
  actionsLabel,
  ariaLabel,
}: PerformanceChartProps): React.JSX.Element {
  const locale = useLocale();
  const formatDay = (date: string): string =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString(locale, {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });

  return (
    <div role="img" aria-label={ariaLabel} className="h-[140px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart
          data={data}
          margin={{ top: 0, right: 20, left: 20, bottom: 0 }}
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
            interval={2}
            tickFormatter={formatDay}
          />
          <Legend
            verticalAlign="top"
            align="right"
            iconType="circle"
            iconSize={8}
            formatter={(value) => (
              <span className="text-xs text-muted-foreground">{value}</span>
            )}
          />
          <Line
            type="monotone"
            dataKey="views"
            name={viewsLabel}
            stroke="var(--color-info)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="actions"
            name={actionsLabel}
            stroke="var(--color-success)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
