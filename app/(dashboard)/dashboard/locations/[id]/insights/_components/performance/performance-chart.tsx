"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/performance-chart.tsx
// Interactive line chart showing views and actions over time

import { useMemo, memo } from "react";
import { useTranslations, useLocale } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import type { Period } from "../insights-header";
import type {
  ViewMetrics,
  ActionMetrics,
} from "@/lib/google/types/performance";
import { getBcp47Locale } from "@/lib/i18n/locale";
import { logError } from "@/lib/logger";

// ============================================================================
// Types
// ============================================================================

interface DailyData {
  date: string;
  views: ViewMetrics;
  actions: ActionMetrics;
}

interface PerformanceChartProps {
  data: DailyData[];
  period: Period;
}

// ============================================================================
// Component
// ============================================================================

export const PerformanceChart = memo(function PerformanceChart({
  data,
  period,
}: PerformanceChartProps): React.JSX.Element {
  const t = useTranslations("insights");
  const locale = useLocale(); // "en" or "ar"

  // Cached date formatter to avoid repeated formatting of same values
  const dateFormatter = useMemo((): ((
    dateString: string,
    periodValue: Period,
  ) => string) => {
    const cache = new Map<string, string>();
    const MAX_CACHE_SIZE = 200;

    return (dateString: string, periodValue: Period) => {
      const cacheKey = `${dateString}-${periodValue}-${locale}`;

      if (cache.has(cacheKey)) {
        return cache.get(cacheKey)!;
      }

      const formatted = formatDate(dateString, periodValue, locale);
      cache.set(cacheKey, formatted);
      if (cache.size > MAX_CACHE_SIZE) {
        const oldestKey = cache.keys().next().value;
        if (oldestKey !== undefined) {
          cache.delete(oldestKey);
        }
      }
      return formatted;
    };
  }, [locale]);

  // Transform data for chart with early return for empty data
  const chartData = useMemo(() => {
    if (data.length === 0) return [];

    return data.map((item, index) => {
      const mapsViews =
        (item.views.maps_desktop || 0) + (item.views.maps_mobile || 0);
      const searchViews =
        (item.views.search_desktop || 0) + (item.views.search_mobile || 0);

      return {
        date: dateFormatter(item.date, period),
        fullDate: item.date,
        views: item.views.total,
        mapsViews,
        searchViews,
        actions: item.actions.total,
        index, // For stable rendering
      };
    });
  }, [data, period, dateFormatter]);

  // Calculate min/max for accessibility label
  const viewsRange = useMemo(() => {
    if (chartData.length === 0) return { min: 0, max: 0 };
    const views = chartData.map((d) => d.views);
    return { min: Math.min(...views), max: Math.max(...views) };
  }, [chartData]);

  return (
    <div
      role="img"
      aria-label={t("chart_aria_label", {
        days: data.length,
        minViews: viewsRange.min.toLocaleString(),
        maxViews: viewsRange.max.toLocaleString(),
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
              stroke="rgba(255,255,255,0.05)"
              vertical={false}
            />
            <XAxis
              dataKey="date"
              stroke="#71717a"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              minTickGap={16}
            />
            <YAxis
              stroke="#71717a"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              width={44}
              tickFormatter={(value) => formatNumber(value)}
            />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ stroke: "rgba(255,255,255,0.1)" }}
            />
            <Legend
              verticalAlign="top"
              align="right"
              iconType="circle"
              iconSize={8}
              formatter={(value) => (
                <span className="text-xs text-zinc-400">{value}</span>
              )}
            />
            <Line
              type="monotone"
              dataKey="views"
              name={t("views")}
              stroke="#6366f1"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: "#6366f1" }}
            />
            <Line
              type="monotone"
              dataKey="actions"
              name={t("actions")}
              stroke="#10b981"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: "#10b981" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Screen reader only table for accessibility */}
      <table className="sr-only">
        <caption>{t("performance_data_table")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("date")}</th>
            <th scope="col">{t("views")}</th>
            <th scope="col">{t("actions")}</th>
          </tr>
        </thead>
        <tbody>
          {chartData.map((item) => (
            <tr key={item.index}>
              <td>{item.fullDate}</td>
              <td>{item.views.toLocaleString()}</td>
              <td>{item.actions.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});

// ============================================================================
// Custom Tooltip Component
// ============================================================================

interface TooltipPayload {
  value: number;
  name: string;
  color: string;
  payload: {
    fullDate: string;
    mapsViews: number;
    searchViews: number;
  };
}

const CustomTooltip = memo(function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
}): React.JSX.Element {
  const t = useTranslations("insights");

  const hasPayload = Array.isArray(payload) && payload.length > 0;
  const isVisible = active === true && hasPayload;
  const data = isVisible ? payload[0].payload : null;

  return (
    <AnimatePresence>
      {isVisible && data !== null && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="bg-zinc-900 border border-zinc-800 rounded-lg p-3 shadow-xl"
        >
          <p className="text-xs text-zinc-400 mb-2">{data.fullDate}</p>
          <div className="space-y-1">
            {payload.map((item, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span className="text-xs text-zinc-300">{item.name}</span>
                </div>
                <span className="text-xs font-medium text-white">
                  {item.value.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
          {/* Show breakdown for views */}
          <div className="mt-2 pt-2 border-t border-zinc-800">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs text-zinc-500">{t("maps")}</span>
              <span className="text-xs text-zinc-400">
                {data.mapsViews.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs text-zinc-500">{t("search")}</span>
              <span className="text-xs text-zinc-400">
                {data.searchViews.toLocaleString()}
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
});

// ============================================================================
// Helper Functions
// ============================================================================

function formatDate(
  dateString: string,
  period: Period,
  locale: string,
): string {
  // Parse date manually to avoid timezone issues
  // new Date("2023-10-25") is interpreted as UTC, causing off-by-one errors
  // in timezones behind UTC. Manual parsing ensures local timezone.
  const parts = dateString.split("-");
  if (parts.length !== 3) {
    logError(`[PerformanceChart] Invalid date format: ${dateString}`);
    return dateString;
  }

  const [year, month, day] = parts.map(Number);
  const date = new Date(year, month - 1, day); // month is 0-indexed

  // Validate date - check for Invalid Date
  if (isNaN(date.getTime())) {
    logError(`[PerformanceChart] Invalid date: ${dateString}`);
    return dateString; // Fallback to original string
  }

  // Map next-intl locale to BCP 47 format
  const bcp47Locale = getBcp47Locale(locale);

  try {
    if (period === "7d") {
      // Show day name for 7 days (e.g., "Mon" or "الاثنين")
      return date.toLocaleDateString(bcp47Locale, { weekday: "short" });
    } else if (period === "30d" || period === "90d") {
      // Show day/month for 30 days (e.g., "Jan 15" or "15 يناير")
      return date.toLocaleDateString(bcp47Locale, {
        month: "short",
        day: "numeric",
      });
    }
    return dateString;
  } catch (error) {
    logError(`[PerformanceChart] Date formatting error:`, error);
    return dateString; // Fallback to original string
  }
}

function formatNumber(value: number): string {
  if (value >= 1000) {
    const v = value / 1000;
    // Strip trailing ".0" for whole numbers
    return `${Number.isInteger(v) ? v.toString() : v.toFixed(1)}k`;
  }
  return value.toString();
}
