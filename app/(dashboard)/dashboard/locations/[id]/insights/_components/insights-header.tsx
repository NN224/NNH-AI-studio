"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/insights-header.tsx
// Header component for Performance page with title and date range / export controls

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  RefreshCw,
  Calendar as CalendarIcon,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ExportMenu } from "./shared/export-menu";
import type { CachedPerformanceMetrics } from "@/lib/google/types/performance";
import type { InsightsPeriod } from "@/lib/types/insights";

// Re-export for backward compatibility
export type { InsightsPeriod as Period } from "@/lib/types/insights";

export interface InsightsHeaderProps {
  period: InsightsPeriod;
  onPeriodChange: (period: InsightsPeriod) => void;
  onRefresh: () => void;
  isRefreshing?: boolean;
  locationId: string;
  locationName?: string;
  performanceData?: CachedPerformanceMetrics | null;
  /** Optional content between title and actions */
  middleContent?: React.ReactNode;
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
  locationId: _locationId,
  locationName = "Location",
  performanceData = null,
  middleContent,
}: InsightsHeaderProps): React.JSX.Element {
  const t = useTranslations("insights");
  const [pickerOpen, setPickerOpen] = useState(false);

  const activePreset = PRESET_OPTIONS.find((p) => p.value === period);
  const displayText = activePreset
    ? t(activePreset.labelKey)
    : t("last_30_days");

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
        <div className="flex items-center gap-3 shrink-0">
          <h1 className="text-lg sm:text-2xl font-bold truncate">
            {t("performance")}
          </h1>
        </div>
        {middleContent !== null && middleContent !== undefined && (
          <div className="w-full sm:w-auto sm:flex-1 sm:min-w-0 sm:flex sm:justify-center print:hidden">
            {middleContent}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto justify-start sm:justify-end shrink-0 print:hidden">
        {/* Preset Period Selector (7d, 30d, 90d supported by backend) */}
        <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="w-auto justify-start text-start font-normal"
              aria-label={t("select_date_range")}
            >
              <CalendarIcon className="h-4 w-4 shrink-0 me-2" />
              <span className="truncate">{displayText}</span>
              <ChevronDown className="h-3 w-3 opacity-50 ms-2" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-40 p-1" align="start">
            <div className="flex flex-col gap-1">
              {PRESET_OPTIONS.map((preset) => (
                <Button
                  key={preset.value}
                  variant={period === preset.value ? "secondary" : "ghost"}
                  size="sm"
                  className="w-full justify-start font-normal text-start"
                  onClick={() => {
                    onPeriodChange(preset.value);
                    setPickerOpen(false);
                  }}
                >
                  {t(preset.labelKey)}
                </Button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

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
          <span className="sr-only sm:hidden">
            {isRefreshing ? t("refreshing") : t("refresh_data")}
          </span>
        </Button>
      </div>
    </div>
  );
}
