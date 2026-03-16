"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/insights-client.tsx
// Main Insights page client component with tab navigation
// Uses URL search params for shareable state (tab & period)

import {
  InsightsHeader,
  SectionTabs,
  StatsCards,
  PerformanceSection,
  RankTrackingSection,
  CompetitorsSection,
} from "./_components";
import { AddKeywordDialog } from "./_components/rank-tracking/add-keyword-dialog";
import type { LocationInsightsResult } from "@/app/data/insights";
import { getCompetitors } from "@/app/actions/competitors";
import { useInsightsState } from "./_hooks/use-insights-state";
import type { CachedPerformanceMetrics } from "@/lib/google/types/performance";
import { useState, useCallback, useRef, useEffect, useTransition } from "react";
import { useTranslations } from "next-intl";
import { CompetitorsSectionErrorBoundary } from "./_components/competitors/competitors-error-boundary";
import { InsightsErrorBoundary } from "./_components/insights-error-boundary";
import { logError } from "@/lib/logger";

// ============================================================================
// Types
// ============================================================================

interface InsightsClientProps {
  locationId: string;
  initialData: LocationInsightsResult;
}

// ============================================================================
// Component
// ============================================================================

export function InsightsClient({
  locationId,
  initialData,
}: InsightsClientProps): React.JSX.Element {
  // Extract data from initialData
  const { keywords, location } = initialData;
  const [currentPerformanceData, setCurrentPerformanceData] =
    useState<CachedPerformanceMetrics | null>(null);
  const [addKeywordOpen, setAddKeywordOpen] = useState(false);
  const tCommon = useTranslations("common");

  const {
    period,
    activeSection,
    quickStats,
    isStatsLoading,
    lastStatsUpdatedAt,
    isAnyRefreshing,
    handlePeriodChange,
    handleSectionChange,
    refresh,
  } = useInsightsState({ locationId });

  const handleAddKeyword = useCallback((): void => {
    setAddKeywordOpen(true);
  }, []);

  const hasPrefetchedCompetitors = useRef(false);
  const [, startTransition] = useTransition();

  useEffect(() => {
    hasPrefetchedCompetitors.current = false;
  }, [locationId]);

  const handleSectionHover = useCallback(
    (section: "performance" | "rankings" | "competitors") => {
      if (section === "competitors" && !hasPrefetchedCompetitors.current) {
        hasPrefetchedCompetitors.current = true;
        startTransition(() => {
          getCompetitors({ locationId }).catch((error) => {
            logError("Failed to prefetch competitors:", error);
            hasPrefetchedCompetitors.current = false;
          });
        });
      }
    },
    [locationId],
  );

  return (
    <div
      className="flex flex-col h-full overflow-auto bg-background"
      id="insights-dashboard-content"
    >
      {/* Insights toolbar: title + section tabs + actions (single row, 3 nav bars total) */}
      <div className="shrink-0 px-4 sm:px-6 py-4 sm:py-5 border-b border-white/5">
        <InsightsHeader
          period={period}
          onPeriodChange={handlePeriodChange}
          onRefresh={() => {
            void refresh();
          }}
          locationId={locationId}
          locationName={location?.name ?? "Location"}
          performanceData={currentPerformanceData}
          onAddKeyword={
            activeSection === "rankings" ? handleAddKeyword : undefined
          }
          isRefreshing={isAnyRefreshing}
          middleContent={
            <SectionTabs
              activeSection={activeSection}
              onSectionChange={handleSectionChange}
              keywordsCount={keywords.length}
              onSectionHover={handleSectionHover}
            />
          }
        />
      </div>

      {/* Stats Cards - Only show on Performance tab */}
      {activeSection === "performance" && (
        <div className="shrink-0 px-4 sm:px-6 py-4">
          <StatsCards
            stats={quickStats}
            isLoading={isStatsLoading}
            lastUpdatedAt={lastStatsUpdatedAt}
            isRefreshing={isAnyRefreshing}
          />
        </div>
      )}

      {/* Main Content Area - key forces remount on section change for clean state */}
      <div
        key={activeSection}
        className="flex-1 px-4 sm:px-6 pb-6 overflow-auto"
      >
        {activeSection === "performance" && (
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
              onDataLoaded={setCurrentPerformanceData}
            />
          </InsightsErrorBoundary>
        )}
        {activeSection === "rankings" && (
          <InsightsErrorBoundary
            sectionName="RankTracking"
            translations={{
              somethingWentWrong: tCommon("something_went_wrong"),
              errorDescription: tCommon("unexpected_error"),
              tryAgain: tCommon("try_again"),
            }}
            onReset={() => void refresh()}
          >
            <RankTrackingSection
              locationId={locationId}
              keywords={keywords}
              mapsUri={location?.mapsUri ?? null}
              locationCenter={
                location?.latitude !== null &&
                location?.latitude !== undefined &&
                location.latitude !== "" &&
                location?.longitude !== null &&
                location?.longitude !== undefined &&
                location.longitude !== ""
                  ? {
                      lat: parseFloat(location.latitude),
                      lng: parseFloat(location.longitude),
                    }
                  : undefined
              }
              onAddKeyword={handleAddKeyword}
              onRefreshAll={async () => {
                await refresh();
              }}
            />
          </InsightsErrorBoundary>
        )}
        {activeSection === "competitors" && (
          <CompetitorsSectionErrorBoundary
            translations={{
              somethingWentWrong: tCommon("something_went_wrong"),
              unexpectedError: tCommon("unexpected_error"),
              tryAgain: tCommon("try_again"),
            }}
          >
            <CompetitorsSection locationId={locationId} />
          </CompetitorsSectionErrorBoundary>
        )}
      </div>

      {/* Add Keyword Dialog */}
      <AddKeywordDialog
        locationId={locationId}
        open={addKeywordOpen}
        onOpenChange={setAddKeywordOpen}
        onKeywordAdded={() => {
          void refresh();
        }}
      />
    </div>
  );
}
