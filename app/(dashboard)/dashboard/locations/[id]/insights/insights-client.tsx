"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/insights-client.tsx
// Main Performance page client component.
// Uses URL search params for shareable state (period).

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InsightsHeader, StatsCards, PerformanceSection } from "./_components";
import type { LocationInsightsResult } from "@/app/data/insights";
import { useInsightsState } from "./_hooks/use-insights-state";
import type { CachedPerformanceMetrics } from "@/lib/google/types/performance";
import type { InsightsPeriod } from "@/lib/types/insights";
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
  isGoogleExpired?: boolean;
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
  isGoogleExpired = false,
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
  const tInsights = useTranslations("insights");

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
      className="flex flex-col h-full overflow-auto bg-background print:h-auto print:overflow-visible print:bg-background print:text-foreground"
      id="insights-dashboard-content"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col">
        {/* Expired Google warning banner */}
        {isGoogleExpired && (
          <div className="shrink-0 px-4 sm:px-6 pt-4 print:hidden">
            <div
              role="alert"
              className="flex items-center justify-between gap-3 p-4 rounded-lg bg-warning-bg/10 border border-warning-border/20 text-warning text-sm"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <AlertTriangle className="size-4 text-warning shrink-0" />
                <span dir="auto" className="truncate">
                  {tInsights("expired_banner_title")}
                </span>
              </div>
              <Button variant="outline" size="sm" asChild className="shrink-0">
                <Link href="/dashboard/settings?tab=connected">
                  {tInsights("reconnect")}
                </Link>
              </Button>
            </div>
          </div>
        )}

        {/* Performance toolbar: title + period selector + actions */}
        <div className="shrink-0 px-4 sm:px-6 py-4 sm:py-5 border-b border-border/40 print:border-none print:p-0">
          <InsightsHeader
            period={period}
            onPeriodChange={handlePeriodChange}
            onRefresh={() => {
              void refresh();
            }}
            locationName={resolvedLocationName}
            performanceData={currentPerformanceData}
            isRefreshing={isAnyRefreshing}
          />
        </div>

        <div className="shrink-0 px-4 sm:px-6 py-4">
          <StatsCards
            stats={quickStats}
            performanceData={currentPerformanceData}
            isLoading={isStatsLoading}
            lastUpdatedAt={lastStatsUpdatedAt}
            isRefreshing={isAnyRefreshing}
          />
        </div>

        <div className="flex-1 px-4 sm:px-6 pb-6 print:pb-0">
          <InsightsErrorBoundary
            sectionName="Performance"
            translations={{
              somethingWentWrong: tCommon("something_went_wrong"),
              errorDescription: tCommon("unexpected_error"),
              tryAgain: tCommon("try_again"),
              requestTimeout: tInsights("request_timeout"),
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
    </div>
  );
}
