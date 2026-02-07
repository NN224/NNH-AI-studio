"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/insights-header.tsx
// Header component for Insights page with title, badge, and action buttons

import { useTranslations } from "next-intl";
import { BarChart3, RefreshCw, Plus, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ExportMenu } from "./shared/export-menu";
import { ReportSettingsDialog } from "./reports/report-settings-dialog";
import type { CachedPerformanceMetrics } from "@/lib/google/types/performance";

// ============================================================================
// Types
// ============================================================================

export type Period = "7d" | "30d" | "90d";

/**
 * Type guard to check if a string is a valid Period
 */
function isPeriod(value: string): value is Period {
  return ["7d", "30d", "90d"].includes(value);
}

export interface InsightsHeaderProps {
  period: Period;
  onPeriodChange: (period: Period) => void;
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
// Component
// ============================================================================

const periodOptions: { value: Period; labelKey: string }[] = [
  { value: "7d", labelKey: "last_7_days" },
  { value: "30d", labelKey: "last_30_days" },
  { value: "90d", labelKey: "last_90_days" },
];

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
        {/* Period Selector */}
        <Select
          value={period}
          onValueChange={(v) => {
            if (isPeriod(v)) onPeriodChange(v);
          }}
        >
          <SelectTrigger className="w-[120px] sm:w-[140px]">
            <Calendar className="h-4 w-4 mr-2" />
            <SelectValue />
          </SelectTrigger>
          <CustomSelectContent>
            {periodOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {t(option.labelKey)}
              </SelectItem>
            ))}
          </CustomSelectContent>
        </Select>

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
