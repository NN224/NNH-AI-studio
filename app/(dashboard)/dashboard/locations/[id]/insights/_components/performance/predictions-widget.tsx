"use client";

import { useEffect, useState, useMemo } from "react";
import { useTranslations } from "next-intl";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  TrendingUp,
  TrendingDown,
  Minus,
  Loader2,
  Clock3,
} from "lucide-react";
import { toast } from "sonner";
import { getPredictions } from "@/app/actions/predictions";
import {
  ResponsiveContainer,
  ComposedChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Area,
} from "recharts";
import type { InsightPrediction } from "@/lib/db/schema";
import { logError } from "@/lib/logger";

interface PredictionsWidgetProps {
  locationId: string;
}

interface PredictionRow {
  date: string;
  value: number;
  low?: number;
  high?: number;
}

/**
 * Parse YYYY-MM-DD date string to local Date object
 * Avoids timezone issues where new Date("2024-11-25") is interpreted as UTC midnight,
 * causing off-by-one day errors in negative UTC timezones (e.g., America GMT-4)
 */
function parseDateString(dateString: string | Date): Date {
  if (dateString instanceof Date) return dateString;
  const parts = dateString.split("-");
  if (parts.length !== 3) return new Date(dateString);
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1; // JS months are 0-indexed
  const day = parseInt(parts[2], 10);
  return new Date(year, month, day);
}

/**
 * Calculate linear regression slope to determine overall trend direction
 * This is more accurate than comparing first/last points, as it considers
 * the entire dataset and is resistant to outliers at endpoints.
 *
 * Formula: slope = (n * Σ(xy) - Σx * Σy) / (n * Σ(x²) - (Σx)²)
 * Where x = index (0, 1, 2, ...) and y = value
 *
 * @returns normalized slope (-1 to 1 range for comparison)
 */
function calculateTrendSlope(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;

  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumX2 += i * i;
  }

  const denominator = n * sumX2 - sumX * sumX;
  if (denominator === 0) return 0;

  const slope = (n * sumXY - sumX * sumY) / denominator;

  // Normalize slope relative to average value to get percentage change per period
  const avgValue = sumY / n;
  if (avgValue === 0) return 0;

  return slope / avgValue;
}

export function PredictionsWidget({
  locationId,
}: PredictionsWidgetProps): React.JSX.Element {
  const t = useTranslations("insights");
  const [data, setData] = useState<PredictionRow[]>([]);
  const [metric, setMetric] = useState<"views" | "actions">("views");
  const [loading, setLoading] = useState(true);

  // Calculate trend using linear regression slope for accurate direction
  // This considers the entire dataset, not just first/last points
  const trend = useMemo<"up" | "down" | "stable">(() => {
    if (data.length < 2) return "stable";

    const values = data.map((d) => d.value);
    const slope = calculateTrendSlope(values);

    // Threshold: ~1% change per period is considered significant
    const TREND_THRESHOLD = 0.01;

    if (slope > TREND_THRESHOLD) return "up";
    if (slope < -TREND_THRESHOLD) return "down";
    return "stable";
  }, [data]);

  useEffect((): (() => void) => {
    let mounted = true;
    const controller = new AbortController();

    const fetchData = async (): Promise<void> => {
      setLoading(true);
      try {
        const result = await getPredictions({ locationId, metric });

        // Guard against stale/aborted requests
        if (!mounted || controller.signal.aborted) return;

        if (
          result.success &&
          result.data !== null &&
          result.data !== undefined
        ) {
          const predictions = (result.data ?? []) as InsightPrediction[];
          const rows = predictions.map((p) => ({
            date: parseDateString(p.predictionDate).toLocaleDateString(
              undefined,
              {
                month: "short",
                day: "numeric",
              },
            ),
            value: Number(p.predictedValue),
            low:
              p.confidenceIntervalLow !== null &&
              p.confidenceIntervalLow !== undefined
                ? Number(p.confidenceIntervalLow)
                : undefined,
            high:
              p.confidenceIntervalHigh !== null &&
              p.confidenceIntervalHigh !== undefined
                ? Number(p.confidenceIntervalHigh)
                : undefined,
          }));
          setData(rows);
        } else {
          toast.error(t("predictions_load_failed"));
          setData([]);
        }
      } catch (error) {
        if (!mounted || controller.signal.aborted) return;
        logError("[PredictionsWidget] load error", error);
        toast.error(t("predictions_load_failed"));
        setData([]);
      } finally {
        if (mounted && !controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchData();

    return () => {
      mounted = false;
      controller.abort();
    };
  }, [locationId, metric, t]);

  return (
    <Card className="border-indigo-500/20 bg-indigo-500/5">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-500" />
            <CardTitle className="text-lg">{t("ai_forecast")}</CardTitle>
          </div>
          <div className="flex gap-1 bg-background/50 p-1 rounded-lg">
            <Button
              variant={metric === "views" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 text-xs"
              onClick={() => {
                setMetric("views");
              }}
            >
              {t("views_label")}
            </Button>
            <Button
              variant={metric === "actions" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 text-xs"
              onClick={() => setMetric("actions")}
            >
              {t("actions_label")}
            </Button>
          </div>
        </div>
        <CardDescription>{t("ai_forecast_desc")}</CardDescription>
      </CardHeader>

      <CardContent className="min-w-0">
        {loading ? (
          <div className="h-[200px] flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : data.length === 0 ? (
          <div className="h-[200px] flex flex-col items-center justify-center text-muted-foreground text-sm">
            <div className="flex items-center gap-2 text-indigo-400">
              <Sparkles className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wide">
                {t("forecast_coming_soon_badge")}
              </span>
            </div>
            <p className="mt-2 text-sm font-medium text-white/90">
              {t("forecast_coming_soon_title")}
            </p>
            <p className="text-xs mt-1 text-muted-foreground text-center max-w-[260px]">
              {t("forecast_coming_soon_desc")}
            </p>
            <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <Clock3 className="h-3.5 w-3.5" />
              {t("forecast_eta")}
            </div>
          </div>
        ) : (
          <div className="h-[200px] w-full min-h-[200px] min-w-0">
            <ResponsiveContainer
              width="100%"
              height="100%"
              minHeight={200}
              minWidth={0}
            >
              <ComposedChart data={data}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(255,255,255,0.1)"
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={30}
                />
                <YAxis
                  tick={{ fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1f2937",
                    border: "none",
                    borderRadius: "8px",
                  }}
                  itemStyle={{ color: "#fff", fontSize: "12px" }}
                  labelStyle={{ color: "#9ca3af", marginBottom: "4px" }}
                />
                {data.some(
                  (d) => d.high !== undefined || d.low !== undefined,
                ) && (
                  <>
                    <Area
                      type="monotone"
                      dataKey="high"
                      stroke="none"
                      fill="#6366f1"
                      fillOpacity={0.12}
                    />
                    <Area
                      type="monotone"
                      dataKey="low"
                      stroke="none"
                      fill="#6366f1"
                      fillOpacity={0.12}
                    />
                  </>
                )}
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fill="url(#colorValue)"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}

        {!loading && data.length > 0 && (
          <div className="mt-4 flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">{t("trend_label")}:</span>
            {trend === "up" && (
              <span className="text-emerald-500 flex items-center">
                <TrendingUp className="h-4 w-4 mr-1" />
                {t("trend_increasing")}
              </span>
            )}
            {trend === "down" && (
              <span className="text-red-500 flex items-center">
                <TrendingDown className="h-4 w-4 mr-1" />
                {t("trend_decreasing")}
              </span>
            )}
            {trend === "stable" && (
              <span className="text-muted-foreground flex items-center">
                <Minus className="h-4 w-4 mr-1" />
                {t("trend_stable_label")}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
