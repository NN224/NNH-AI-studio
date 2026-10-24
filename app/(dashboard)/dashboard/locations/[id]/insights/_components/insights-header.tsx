"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/insights-header.tsx
// Header component for Performance page with title and date range / export controls

import { useTranslations } from "next-intl";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ExportMenu } from "./shared/export-menu";
import type { CachedPerformanceMetrics } from "@/lib/google/types/performance";
import type { InsightsPeriod } from "@/lib/types/insights";

// Re-export for backward compatibility
export type { InsightsPeriod as Period } from "@/lib/types/insights";

interface InsightsHeaderProps {
  period: InsightsPeriod;
  onPeriodChange: (period: InsightsPeriod) => void;
  onRefresh: () => void;
  isRefreshing?: boolean;
  locationName?: string;
  performanceData?: CachedPerformanceMetrics | null;
}

// ============================================================================
// Presets (Restricted to backend-supported periods)
// ============================================================================

const PRESET_OPTIONS: Array<{
  value: InsightsPeriod;
  labelKey: "last_7_days" | "last_30_days" | "last_90_days";
}> = [
  { value: "7d", labelKey: "last_7_days" },
  { value: "30d", labelKey: "last_30_days" },
  { value: "90d", labelKey: "last_90_days" },
];

// ============================================================================
// Component
// ============================================================================

export function InsightsHeader({
  period,
  onPeriodChange,
  onRefresh,
  isRefreshing = false,
  locationName = "Location",
  performanceData = null,
}: InsightsHeaderProps): React.JSX.Element {
  const t = useTranslations("insights");

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <h1 className="text-lg sm:text-2xl font-bold truncate">
        {t("performance")}
      </h1>

      <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto justify-start sm:justify-end shrink-0 print:hidden">
        {/* Preset Period Selector (7d, 30d, 90d supported by backend) */}
        <Select
          value={period}
          onValueChange={(value) => onPeriodChange(value as InsightsPeriod)}
        >
          <SelectTrigger
            className="h-8 w-auto"
            aria-label={t("select_date_range")}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PRESET_OPTIONS.map((preset) => (
              <SelectItem key={preset.value} value={preset.value}>
                {t(preset.labelKey)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Export Menu */}
        <ExportMenu
          locationName={locationName}
          period={period}
          data={performanceData ?? null}
        />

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
            className={cn("h-4 w-4 sm:me-2", isRefreshing && "animate-spin")}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">
            {isRefreshing ? t("refreshing") : t("refresh")}
          </span>
        </Button>
      </div>
    </div>
  );
}
