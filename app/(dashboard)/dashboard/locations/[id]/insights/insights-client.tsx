"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/insights-client.tsx
// Main Performance page client component.
// Uses URL search params for shareable state (period).

import { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InsightsHeader, StatsCards, PerformanceSection } from "./_components";
import type { LocationInsightsResult } from "@/app/data/insights";
import { useInsightsState } from "./_hooks/use-insights-state";
import type { InsightsPerformanceResult } from "@/app/actions/insights";
import { toMetricsComparison } from "@/lib/insights/performance-verdict";
import {
  explainMetrics,
  type OverviewFacts,
} from "@/lib/overview/explain-metrics";
import type { AuditSignal } from "@/lib/audit/signals";
import type { KeywordProfileTexts } from "@/app/data/keyword-profile-texts";
import { PerformanceVerdictCard } from "./_components/performance-verdict-card";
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
  places?: string[];
  initialPeriod?: InsightsPeriod;
  isGoogleExpired?: boolean;
  facts: OverviewFacts | null;
  signals: AuditSignal[];
  profileTexts: KeywordProfileTexts;
}

const PERIOD_DAYS: Partial<Record<InsightsPeriod, number>> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
};

// ============================================================================
// Component
// ============================================================================

export function InsightsClient({
  locationId,
  initialData,
  locationName,
  categories,
  places,
  initialPeriod,
  isGoogleExpired = false,
  facts,
  signals,
  profileTexts,
}: InsightsClientProps): React.JSX.Element {
  const { location } = initialData;
  const [currentPerformanceData, setCurrentPerformanceData] =
    useState<InsightsPerformanceResult | null>(initialData.performance ?? null);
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

  // Same reason logic as Overview, fed with the comparison of the selected period.
  const explained = useMemo(
    () =>
      explainMetrics(
        currentPerformanceData === null
          ? null
          : toMetricsComparison(currentPerformanceData),
        facts,
        signals,
        locationId,
      ),
    [currentPerformanceData, facts, signals, locationId],
  );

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

        <div className="shrink-0 space-y-4 px-4 sm:px-6 py-4">
          <PerformanceVerdictCard
            views={explained.views}
            days={PERIOD_DAYS[period] ?? 30}
          />
          <StatsCards
            stats={quickStats}
            performanceData={currentPerformanceData}
            explained={explained}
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
              places={places}
              profileTexts={profileTexts}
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
