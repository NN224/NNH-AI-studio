"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/insights-client.tsx
// Main Insights page client component.
// Uses URL search params for shareable state (period).

import { InsightsHeader, StatsCards, PerformanceSection } from "./_components";
import type { LocationInsightsResult } from "@/app/data/insights";
import { useInsightsState } from "./_hooks/use-insights-state";
import type { CachedPerformanceMetrics } from "@/lib/google/types/performance";
import type { InsightsPeriod } from "@/lib/types/insights";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { InsightsErrorBoundary } from "./_components/insights-error-boundary";

// ============================================================================
// Types
// ============================================================================

interface InsightsClientProps {
  locationId: string;
  initialData: LocationInsightsResult;
  locationName?: string;
  categories?: string[];
  initialPeriod?: InsightsPeriod;
}

// ============================================================================
// Component
// ============================================================================

export function InsightsClient({
  locationId,
  initialData,
  locationName,
  categories,
  initialPeriod,
}: InsightsClientProps): React.JSX.Element {
  const { location } = initialData;
  const [currentPerformanceData, setCurrentPerformanceData] =
    useState<CachedPerformanceMetrics | null>(
      initialData.performance
        ? {
            views: initialData.performance.views,
            actions: initialData.performance.actions,
            dailyBreakdown: initialData.performance.dailyBreakdown,
          }
        : null,
    );
  const tCommon = useTranslations("common");

  const resolvedLocationName = locationName ?? location?.name ?? "Location";

  const {
    period,
    quickStats,
    isStatsLoading,
    lastStatsUpdatedAt,
    isAnyRefreshing,
    refreshedPerformanceData,
    refreshKey,
    handlePeriodChange,
    refresh,
  } = useInsightsState({
    locationId,
    initialStats: initialData.quickStats ?? null,
    initialPeriod,
  });

  return (
    <div
      className="flex flex-col h-full overflow-auto bg-background"
      id="insights-dashboard-content"
    >
      {/* Insights toolbar: title + period selector + actions */}
      <div className="shrink-0 px-4 sm:px-6 py-4 sm:py-5 border-b border-white/5">
        <InsightsHeader
          period={period}
          onPeriodChange={handlePeriodChange}
          onRefresh={() => {
            void refresh();
          }}
          locationId={locationId}
          locationName={resolvedLocationName}
          performanceData={currentPerformanceData}
          isRefreshing={isAnyRefreshing}
        />
      </div>

      <div className="shrink-0 px-4 sm:px-6 py-4">
        <StatsCards
          stats={quickStats}
          isLoading={isStatsLoading}
          lastUpdatedAt={lastStatsUpdatedAt}
          isRefreshing={isAnyRefreshing}
        />
      </div>

      <div className="flex-1 px-4 sm:px-6 pb-6 overflow-auto">
        <InsightsErrorBoundary
          sectionName="Performance"
          translations={{
            somethingWentWrong: tCommon("something_went_wrong"),
            errorDescription: tCommon("unexpected_error"),
            tryAgain: tCommon("try_again"),
          }}
          onReset={() => void refresh()}
        >
          <PerformanceSection
            locationId={locationId}
            period={period}
            locationName={resolvedLocationName}
            categories={categories}
            initialData={initialData.performance ?? null}
            initialPeriod={initialPeriod}
            refreshedData={refreshedPerformanceData}
            refreshKey={refreshKey}
            onDataLoaded={setCurrentPerformanceData}
          />
        </InsightsErrorBoundary>
      </div>
    </div>
  );
}
