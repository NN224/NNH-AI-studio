"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Eye, Phone, MapPin, Globe, TrendingUp } from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { cn } from "@/lib/utils";

// ============================================================================
// Types & Constants
// ============================================================================

type RangeOption = "7d" | "30d" | "90d";
type MetricKey = "views" | "calls" | "directions" | "website";

interface MetricConfig {
  id: MetricKey;
  base: number;
  seed: number;
  icon: typeof Eye;
}

const METRICS: Record<MetricKey, MetricConfig> = {
  views: { id: "views", base: 420, seed: 1, icon: Eye },
  calls: { id: "calls", base: 22, seed: 4, icon: Phone },
  directions: { id: "directions", base: 64, seed: 2, icon: MapPin },
  website: { id: "website", base: 38, seed: 3, icon: Globe },
};

// Fixed UTC timestamp anchor (Oct 20, 2024 - Sunday) to eliminate server/client drift
const BASE_TIMESTAMP = Date.UTC(2024, 9, 20);
const DAY_MS = 86_400_000;

// Lounge traffic profile in Dubai: peaks on Thursday night and Friday night
const DOW_MULTIPLIERS = [
  1.15, // Sun
  0.85, // Mon
  0.88, // Tue
  1.05, // Wed
  1.65, // Thu (Dubai weekend kickoff - prominent night out)
  1.85, // Fri (Friday peak weekend)
  1.40, // Sat (Saturday night)
];

// Pure pseudo-random seed helper (deterministic, zero Math.random)
function seededFraction(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function getDeterministicDailyValue(
  offset: number,
  metricSeed: number,
  base: number,
  isPreviousPeriod = false,
): number {
  const date = new Date(BASE_TIMESTAMP - offset * DAY_MS);
  const dow = date.getUTCDay();
  const s = offset * 13 + metricSeed * 37;
  const variation = (seededFraction(s) - 0.5) * 0.22;
  const baseMultiplier = isPreviousPeriod ? 0.89 : 1.0;
  return Math.max(
    1,
    Math.round(base * baseMultiplier * DOW_MULTIPLIERS[dow] * (1 + variation)),
  );
}

/** Totals and change vs the previous period; shared with the Overview tab so both show the same numbers. */
export function getDemoMetricSummary(
  daysCount: number,
): Record<MetricKey, { total: number; change: string }> {
  const summary: Record<MetricKey, { total: number; change: string }> = {
    views: { total: 0, change: "+0.0%" },
    calls: { total: 0, change: "+0.0%" },
    directions: { total: 0, change: "+0.0%" },
    website: { total: 0, change: "+0.0%" },
  };

  (Object.keys(METRICS) as MetricKey[]).forEach((key) => {
    const config = METRICS[key];
    let currentTotal = 0;
    for (let i = 0; i < daysCount; i++) {
      const offset = daysCount - 1 - i;
      currentTotal += getDeterministicDailyValue(
        offset,
        config.seed,
        config.base,
        false,
      );
    }

    let previousTotal = 0;
    for (let i = 0; i < daysCount; i++) {
      const offset = 2 * daysCount - 1 - i;
      previousTotal += getDeterministicDailyValue(
        offset,
        config.seed,
        config.base,
        true,
      );
    }

    const changePct = (
      ((currentTotal - previousTotal) / previousTotal) *
      100
    ).toFixed(1);

    summary[key] = {
      total: currentTotal,
      change: `+${changePct}%`,
    };
  });

  return summary;
}

const SEARCH_TERMS = [
  { id: "term_1", defaultTerm: "shisha lounge downtown", impressions: 420 },
  { id: "term_2", defaultTerm: "lounge near burj khalifa", impressions: 310 },
  { id: "term_3", defaultTerm: "شيشة دبي", impressions: 280 },
  { id: "term_4", defaultTerm: "best rooftop lounge dubai", impressions: 160 },
  { id: "term_5", defaultTerm: "zaytouna lounge menu", impressions: 85 },
  {
    id: "term_6",
    defaultTerm: "late night cafe downtown dubai",
    impressions: 12,
    isBelowThreshold: true,
  },
] as const;

const FALLBACK_STRINGS: Record<string, Record<string, string>> = {
  en: {
    range_7d: "7 days",
    range_30d: "30 days",
    range_90d: "90 days",
    views: "Profile views",
    calls: "Calls",
    directions: "Direction requests",
    website: "Website clicks",
    vs_previous: "vs. previous {days} days",
    chart_title: "Daily performance",
    top_searches_title: "Top search terms",
    top_searches_subtitle:
      "Terms customers searched on Google to find Zaytouna Lounge",
    searches_per_month: "searches / mo",
    below_threshold: "< 15",
    term_1: "shisha lounge downtown",
    term_2: "lounge near burj khalifa",
    term_3: "شيشة دبي",
    term_4: "best rooftop lounge dubai",
    term_5: "zaytouna lounge menu",
    term_6: "late night cafe downtown dubai",
    time_range_aria: "Time range",
  },
  ar: {
    time_range_aria: "النطاق الزمني",
    range_7d: "7 أيام",
    range_30d: "30 يوماً",
    range_90d: "90 يوماً",
    views: "مشاهدات الملف الشخصي",
    calls: "المكالمات",
    directions: "طلبات الاتجاهات",
    website: "نقرات الموقع",
    vs_previous: "مقارنة بـ {days} يوماً السابقة",
    chart_title: "الأداء اليومي",
    top_searches_title: "أهم عبارات البحث",
    top_searches_subtitle:
      "العبارات التي بحث عنها العملاء على Google للعثور على زيتونة لاونج",
    searches_per_month: "بحث / شهرياً",
    below_threshold: "< 15",
    term_1: "لاونج شيشة داون تاون",
    term_2: "لاونج بالقرب من برج خليفة",
    term_3: "شيشة دبي",
    term_4: "أفضل روف توب لاونج دبي",
    term_5: "منيو زيتونة لاونج",
    term_6: "مقهى سهرة داون تاون دبي",
  },
};

// ============================================================================
// Tooltip Component
// ============================================================================

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    payload: {
      label: string;
      fullDate: string;
      value: number;
    };
  }>;
  metricLabel: string;
  locale: string;
}

function CustomTooltip({
  active,
  payload,
  metricLabel,
  locale,
}: CustomTooltipProps): React.JSX.Element | null {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const point = payload[0].payload;
  const bcp47 = locale === "ar" ? "ar-AE" : "en-US";

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 shadow-xl text-xs space-y-1 z-50">
      <p className="text-zinc-400 font-medium">{point.fullDate}</p>
      <div className="flex items-center gap-2">
        <span
          className="w-2 h-2 rounded-full bg-[#FF6B00] shrink-0"
          aria-hidden="true"
        />
        <span className="text-zinc-300">{metricLabel}:</span>
        <span className="font-semibold text-white tabular-nums">
          {point.value.toLocaleString(bcp47)}
        </span>
      </div>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function PerformancePanel(): React.JSX.Element {
  const t = useTranslations("landing_demo.performance");
  const locale = useLocale();
  const bcp47 = locale === "ar" ? "ar-AE" : "en-US";

  const [range, setRange] = useState<RangeOption>("30d");
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>("views");

  // Translation helper with inline fallback dictionary
  const safeT = (
    key: string,
    values?: Record<string, string | number>,
  ): string => {
    try {
      const res = t(key as never, values as never);
      if (res && res !== `landing_demo.performance.${key}` && res !== key) {
        return res;
      }
    } catch {
      // Keep going to fallback strings
    }
    const dict = FALLBACK_STRINGS[locale] || FALLBACK_STRINGS.en;
    let str = dict[key] || key;
    if (values) {
      for (const [vKey, val] of Object.entries(values)) {
        str = str.replace(`{${vKey}}`, String(val));
      }
    }
    return str;
  };

  const daysCount = range === "7d" ? 7 : range === "30d" ? 30 : 90;

  // Formatters with UTC to prevent hydration differences
  const xAxisDateFormatter = useMemo(() => {
    return new Intl.DateTimeFormat(bcp47, {
      timeZone: "UTC",
      ...(range === "7d"
        ? { weekday: "short" }
        : { month: "short", day: "numeric" }),
    });
  }, [bcp47, range]);

  const fullDateFormatter = useMemo(() => {
    return new Intl.DateTimeFormat(bcp47, {
      timeZone: "UTC",
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }, [bcp47]);

  // Generate deterministic chart series for selected metric
  const chartData = useMemo(() => {
    const points = [];
    const metric = METRICS[selectedMetric];

    for (let i = 0; i < daysCount; i++) {
      const offset = daysCount - 1 - i;
      const date = new Date(BASE_TIMESTAMP - offset * DAY_MS);
      const val = getDeterministicDailyValue(offset, metric.seed, metric.base);

      points.push({
        dateStr: date.toISOString().slice(0, 10),
        label: xAxisDateFormatter.format(date),
        fullDate: fullDateFormatter.format(date),
        value: val,
      });
    }
    return points;
  }, [daysCount, selectedMetric, xAxisDateFormatter, fullDateFormatter]);

  // Compute card totals and change versus previous period
  const metricsSummary = useMemo(
    () => getDemoMetricSummary(daysCount),
    [daysCount],
  );

  const formatYAxisNumber = (value: number): string => {
    if (value >= 1000) {
      const k = value / 1000;
      const formatted = Number.isInteger(k) ? k.toFixed(0) : k.toFixed(1);
      return `${formatted}k`;
    }
    return value.toLocaleString(bcp47);
  };

  const metricCards: MetricKey[] = ["views", "calls", "directions", "website"];

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-5 space-y-4 sm:space-y-5">
      {/* Top Bar: Range Selector */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            {safeT("chart_title")}
          </h2>
        </div>

        {/* Range Switcher (Real buttons, calm theme: orange for selected only) */}
        <div
          role="group"
          aria-label={safeT("time_range_aria")}
          className="inline-flex items-center p-1 rounded-lg bg-zinc-900/60 border border-border"
        >
          {(["7d", "30d", "90d"] as const).map((r) => {
            const isSelected = range === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                aria-pressed={isSelected}
                className={cn(
                  "px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                  isSelected
                    ? "bg-[#FF6B00] text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {safeT(`range_${r}`)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Metric Cards (Clickable real buttons) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {metricCards.map((key) => {
          const config = METRICS[key];
          const Icon = config.icon;
          const isSelected = selectedMetric === key;
          const stat = metricsSummary[key];

          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedMetric(key)}
              aria-pressed={isSelected}
              className={cn(
                "group relative flex flex-col p-3 sm:p-3.5 rounded-xl border text-start transition-all cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                isSelected
                  ? "bg-card border-zinc-400 dark:border-zinc-500 shadow-sm"
                  : "bg-card/60 border-border hover:bg-card hover:border-zinc-700/60",
              )}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs font-medium text-muted-foreground truncate">
                  {safeT(key)}
                </span>
                <Icon
                  className="w-4 h-4 text-muted-foreground group-hover:text-foreground shrink-0 transition-colors"
                  aria-hidden="true"
                />
              </div>

              <div className="text-lg sm:text-2xl font-bold text-foreground tabular-nums tracking-tight">
                {stat.total.toLocaleString(bcp47)}
              </div>

              <div className="flex items-center gap-1.5 mt-1.5 text-xs">
                <span className="inline-flex items-center gap-0.5 text-emerald-500 font-medium">
                  <TrendingUp className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">{stat.change}</span>
                </span>
                <span className="text-[11px] text-muted-foreground truncate">
                  {safeT("vs_previous", { days: daysCount })}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Area Chart Card */}
      <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full bg-[#FF6B00]"
              aria-hidden="true"
            />
            <span className="text-sm font-semibold text-foreground">
              {safeT(selectedMetric)}
            </span>
          </div>
          <span className="text-xs text-muted-foreground">
            {safeT(`range_${range}`)}
          </span>
        </div>

        <div className="h-[210px] sm:h-[240px] w-full min-w-0">
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            minHeight={180}
          >
            <AreaChart
              data={chartData}
              margin={{ top: 8, right: 10, left: -6, bottom: 0 }}
            >
              <defs>
                <linearGradient
                  id="perfMetricGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor="#FF6B00" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#FF6B00" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255, 255, 255, 0.06)"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                stroke="#71717a"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                minTickGap={20}
              />
              <YAxis
                stroke="#71717a"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                width={44}
                tickFormatter={formatYAxisNumber}
              />
              <Tooltip
                content={
                  <CustomTooltip
                    metricLabel={safeT(selectedMetric)}
                    locale={locale}
                  />
                }
                cursor={{ stroke: "rgba(255, 107, 0, 0.25)", strokeWidth: 1 }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#FF6B00"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#perfMetricGradient)"
                activeDot={{
                  r: 4,
                  fill: "#FF6B00",
                  stroke: "#18181b",
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Search Terms List */}
      <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-foreground">
            {safeT("top_searches_title")}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {safeT("top_searches_subtitle")}
          </p>
        </div>

        <div className="divide-y divide-border/40">
          {SEARCH_TERMS.map((term, index) => {
            const isBelow = "isBelowThreshold" in term && term.isBelowThreshold;
            const rank = index + 1;
            // Proportion against highest search volume (420)
            const percentWidth = isBelow ? 0 : (term.impressions / 420) * 100;

            return (
              <div
                key={term.id}
                className="py-2.5 first:pt-1 last:pb-1 flex items-center gap-3"
              >
                {/* Rank Badge */}
                <span className="w-5 h-5 rounded-md bg-muted/60 text-muted-foreground text-[11px] font-semibold flex items-center justify-center shrink-0">
                  {rank}
                </span>

                {/* Term title and volume bar */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs sm:text-sm font-medium text-foreground truncate"
                      title={safeT(term.id)}
                    >
                      {safeT(term.id)}
                    </span>
                    <span className="text-xs font-semibold text-foreground tabular-nums shrink-0">
                      {isBelow
                        ? safeT("below_threshold")
                        : term.impressions.toLocaleString(bcp47)}
                    </span>
                  </div>

                  <div className="h-1.5 w-full bg-muted/40 rounded-full overflow-hidden mt-1.5">
                    <div
                      className="h-full bg-muted-foreground/30 rounded-full transition-all duration-300"
                      style={{ width: `${percentWidth}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
