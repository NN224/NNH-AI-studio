"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/insights-header.tsx
// Header component for Insights page with title, badge, and action buttons

import { useTranslations } from "next-intl";
import { BarChart3, RefreshCw, Plus } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { subDays } from "date-fns";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { ExportMenu } from "./shared/export-menu";
import { ReportSettingsDialog } from "./reports/report-settings-dialog";
import type { CachedPerformanceMetrics } from "@/lib/google/types/performance";
import type { InsightsPeriod } from "@/lib/types/insights";

// Re-export for backward compatibility
export type { InsightsPeriod as Period } from "@/lib/types/insights";

export interface InsightsHeaderProps {
  period: InsightsPeriod;
  onPeriodChange: (period: InsightsPeriod) => void;
  onRefresh: () => void;
  onAddKeyword?: () => void;
  isRefreshing?: boolean;
  locationId: string;
  locationName?: string;
  performanceData?: CachedPerformanceMetrics | null;
  /** Optional content between title and actions (e.g. section tabs) to consolidate into one toolbar row */
  middleContent?: React.ReactNode;
}

// ============================================================================
// Helpers
// ============================================================================

/**
 * Convert Period to DateRange for the picker
 */
function periodToDateRange(period: InsightsPeriod): DateRange | undefined {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const daysMap: Record<InsightsPeriod, number> = {
    "1d": 0, // Yesterday is special case
    "7d": 6,
    "14d": 13,
    "30d": 29,
    "90d": 89,
    thisMonth: -1, // Special case
    lastMonth: -2, // Special case
    thisYear: -3, // Special case
  };

  const days = daysMap[period];

  // Handle yesterday
  if (period === "1d") {
    const yesterday = subDays(today, 1);
    return { from: yesterday, to: yesterday };
  }

  // Handle month/year periods
  if (period === "thisMonth") {
    const from = new Date(today.getFullYear(), today.getMonth(), 1);
    return { from, to: today };
  }
  if (period === "lastMonth") {
    const from = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const to = new Date(today.getFullYear(), today.getMonth(), 0);
    return { from, to };
  }
  if (period === "thisYear") {
    const from = new Date(today.getFullYear(), 0, 1);
    return { from, to: today };
  }

  // Handle day-based periods
  if (days >= 0) {
    const from = new Date(today);
    from.setDate(from.getDate() - days);
    return { from, to: today };
  }

  return undefined;
}

/**
 * Detect period from a date range
 */
function detectPeriodFromRange(range: DateRange): InsightsPeriod {
  if (!range.from || !range.to) return "30d";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const toDate = new Date(range.to);
  toDate.setHours(0, 0, 0, 0);

  const fromDate = new Date(range.from);
  fromDate.setHours(0, 0, 0, 0);

  // Check if it's yesterday (from = to = yesterday)
  const yesterday = subDays(today, 1);
  if (
    fromDate.getTime() === yesterday.getTime() &&
    toDate.getTime() === yesterday.getTime()
  ) {
    return "1d";
  }

  // Check if end date is today
  if (toDate.getTime() !== today.getTime()) return "30d";

  const daysDiff =
    Math.round((today.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24)) +
    1;

  if (daysDiff === 7) return "7d";
  if (daysDiff === 14) return "14d";
  if (daysDiff === 30) return "30d";
  if (daysDiff === 90) return "90d";

  return "30d";
}

// ============================================================================
// Component
// ============================================================================

export function InsightsHeader({
  period,
  onPeriodChange,
  onRefresh,
  onAddKeyword,
  isRefreshing = false,
  locationId,
  locationName = "Location",
  performanceData = null,
  middleContent,
}: InsightsHeaderProps): React.JSX.Element {
  const t = useTranslations("insights");

  // Convert current state to DateRange for the picker
  const dateRangeValue = periodToDateRange(period);

  // Handle date range change from picker
  const handleDateRangeChange = (range: DateRange | undefined): void => {
    if (!range?.from || !range?.to) return;
    const detectedPeriod = detectPeriodFromRange(range);
    onPeriodChange(detectedPeriod);
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
        <div className="flex items-center gap-3 shrink-0">
          <h1 className="text-lg sm:text-2xl font-bold truncate">
            {t("insights_and_rankings")}
          </h1>
          <Badge variant="secondary" className="gap-1.5 hidden sm:inline-flex">
            <BarChart3 className="h-3 w-3" />
            {t("beta")}
          </Badge>
        </div>
        {middleContent !== null && middleContent !== undefined && (
          <div className="w-full sm:w-auto sm:flex-1 sm:min-w-0 sm:flex sm:justify-center">
            {middleContent}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto justify-start sm:justify-end shrink-0">
        {/* Date Range Picker */}
        <DateRangePicker
          value={dateRangeValue}
          onChange={handleDateRangeChange}
        />

        {/* Export Menu */}
        <ExportMenu
          locationName={locationName}
          period={period}
          data={performanceData ?? null}
        />
        <ReportSettingsDialog locationId={locationId} />

        {/* Refresh Button - Icon only on mobile, with text on larger screens */}
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          aria-label={isRefreshing ? t("refreshing") : t("refresh_data")}
          aria-busy={isRefreshing}
          className={cn(isRefreshing && "cursor-wait")}
        >
          <RefreshCw
            className={cn("h-4 w-4 sm:mr-2", isRefreshing && "animate-spin")}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">
            {isRefreshing ? t("refreshing") : t("refresh")}
          </span>
          <span className="sr-only sm:hidden">
            {isRefreshing ? t("refreshing") : t("refresh_data")}
          </span>
        </Button>

        {/* Add Keyword Button */}
        {onAddKeyword && (
          <Button size="sm" onClick={onAddKeyword}>
            <Plus className="h-4 w-4 mr-2" />
            {t("add_keyword")}
          </Button>
        )}
      </div>
    </div>
  );
}
