"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/insights-header.tsx
// Header component for Insights page with title, badge, and action buttons

import { useTranslations } from "next-intl";
import { BarChart3, Download, RefreshCw, Plus, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ============================================================================
// Types
// ============================================================================

export type Period = "7d" | "30d" | "90d";

export interface InsightsHeaderProps {
  period: Period;
  onPeriodChange: (period: Period) => void;
  onRefresh: () => void;
  onExport?: () => void;
  onAddKeyword?: () => void;
  isRefreshing?: boolean;
}

// ============================================================================
// Component
// ============================================================================

export function InsightsHeader({
  period,
  onPeriodChange,
  onRefresh,
  onExport,
  onAddKeyword,
  isRefreshing = false,
}: InsightsHeaderProps) {
  const t = useTranslations("insights");

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold">{t("insights_and_rankings")}</h1>
        <Badge variant="secondary" className="gap-1.5">
          <BarChart3 className="h-3 w-3" />
          {t("beta")}
        </Badge>
      </div>

      <div className="flex items-center gap-3">
        {/* Period Selector */}
        <Select
          value={period}
          onValueChange={(v) => onPeriodChange(v as Period)}
        >
          <SelectTrigger className="w-[140px]">
            <Calendar className="h-4 w-4 mr-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">{t("last_7_days")}</SelectItem>
            <SelectItem value="30d">{t("last_30_days")}</SelectItem>
            <SelectItem value="90d">{t("last_90_days")}</SelectItem>
          </SelectContent>
        </Select>

        {/* Export Button - Icon only on mobile, with text on larger screens */}
        {onExport && (
          <Button
            variant="outline"
            size="sm"
            onClick={onExport}
            aria-label={t("export_data")}
          >
            <Download className="h-4 w-4 sm:mr-2" aria-hidden="true" />
            <span className="hidden sm:inline">{t("export")}</span>
            <span className="sr-only sm:hidden">{t("export")}</span>
          </Button>
        )}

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
