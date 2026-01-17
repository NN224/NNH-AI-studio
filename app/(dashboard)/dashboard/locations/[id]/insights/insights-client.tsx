"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/insights-client.tsx
// Main Insights page client component with tab navigation
// Uses URL search params for shareable state (tab & period)

import { useState, useCallback, useRef, useEffect, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  InsightsHeader,
  SectionTabs,
  StatsCards,
  PerformanceSection,
  RankTrackingSection,
  CompetitorsSection,
  type Period,
  type InsightsSection,
} from "./_components";
import { getQuickStats, type QuickStats } from "@/app/actions/insights";
import { useThrottledAction } from "@/hooks/use-throttled-action";
import type { LocationInsightsResult } from "@/app/data/insights";

// ============================================================================
// Constants
// ============================================================================

/** Minimum delay between refresh actions (prevents rapid clicking) */
const REFRESH_THROTTLE_MS = 2000;

/** Valid section values for URL param */
const VALID_SECTIONS: InsightsSection[] = [
  "performance",
  "rankings",
  "competitors",
];

/** Valid period values for URL param */
const VALID_PERIODS: Period[] = ["7d", "30d", "90d"];

/** Default values */
const DEFAULT_SECTION: InsightsSection = "performance";
const DEFAULT_PERIOD: Period = "30d";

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
}: InsightsClientProps) {
  const t = useTranslations("insights");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // ============================================================================
  // URL-Based State (Shareable & Persistent)
  // ============================================================================

  // Read section from URL, fallback to default
  const tabParam = searchParams.get("tab");
  const activeSection: InsightsSection = VALID_SECTIONS.includes(
    tabParam as InsightsSection,
  )
    ? (tabParam as InsightsSection)
    : DEFAULT_SECTION;

  // Read period from URL, fallback to default
  const periodParam = searchParams.get("period");
  const period: Period = VALID_PERIODS.includes(periodParam as Period)
    ? (periodParam as Period)
    : DEFAULT_PERIOD;

  // Helper to update URL params without full navigation
  const updateSearchParams = useCallback(
    (updates: { tab?: InsightsSection; period?: Period }) => {
      const params = new URLSearchParams(searchParams.toString());

      if (updates.tab) {
        params.set("tab", updates.tab);
      }
      if (updates.period) {
        params.set("period", updates.period);
      }

      // Use replace to avoid adding to history for every change
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  // ============================================================================
  // Local State (Non-URL)
  // ============================================================================

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [quickStats, setQuickStats] = useState<QuickStats | null>(null);
  const [isStatsLoading, setIsStatsLoading] = useState(false);

  // useTransition for router.refresh() - keeps isPending true until server update completes
  const [isServerRefreshing, startServerTransition] = useTransition();

  // Combined loading state: true while either client fetch OR server refresh is pending
  const isAnyRefreshing = isRefreshing || isServerRefreshing;

  // Ref for quickStats to avoid dependency loop in handleRefresh
  const quickStatsRef = useRef(quickStats);
  useEffect(() => {
    quickStatsRef.current = quickStats;
  }, [quickStats]);

  // Mount tracking and abort controllers for cleanup
  const isMountedRef = useRef(true);
  const abortControllersRef = useRef<AbortController[]>([]);

  // Cleanup on unmount - abort any pending requests
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      // Abort all pending controllers
      abortControllersRef.current.forEach((controller) => {
        controller.abort();
      });
      abortControllersRef.current = [];
    };
  }, []);

  // Extract data from initialData
  const { keywords } = initialData;

  // Handle refresh with optimistic updates and timeout protection
  const handleRefresh = useCallback(async () => {
    if (!isMountedRef.current) return;

    // Create abort controller with 30s timeout
    const controller = new AbortController();
    const REFRESH_TIMEOUT_MS = 30000;
    const abortTimeoutId = setTimeout(
      () => controller.abort(),
      REFRESH_TIMEOUT_MS,
    );

    // Track controller for cleanup
    abortControllersRef.current.push(controller);

    // Optimistic update - show loading state immediately
    if (isMountedRef.current) {
      setIsRefreshing(true);
      setIsStatsLoading(true);
    }

    // Store previous data for rollback (using ref to avoid dependency loop)
    const previousStats = quickStatsRef.current;

    try {
      // Use Promise.all for parallel data fetching (scalable for future additions)
      const [statsResult] = await Promise.all([
        getQuickStats({ locationId }),
        // Add more parallel calls here as needed
      ]);

      // Check if request was aborted (timeout or component unmount)
      if (controller.signal.aborted || !isMountedRef.current) {
        return;
      }

      if (statsResult.success && statsResult.data) {
        if (isMountedRef.current) {
          setQuickStats(statsResult.data);

          // Trigger Next.js cache revalidation wrapped in transition
          // This keeps isServerRefreshing=true until server data is fully updated
          startServerTransition(() => {
            if (isMountedRef.current) {
              router.refresh();
            }
          });

          toast.success(t("data_refreshed"));
        }
      } else {
        // Rollback on error
        if (isMountedRef.current) {
          setQuickStats(previousStats);
          toast.error(statsResult.error || t("failed_refresh"));
        }
      }
    } catch (error) {
      // Check if it's an abort error (timeout)
      if (error instanceof Error && error.name === "AbortError") {
        if (isMountedRef.current) {
          toast.error(t("request_timeout"));
        }
        return;
      }

      // Rollback on network/unexpected error
      if (isMountedRef.current) {
        setQuickStats(previousStats);
        console.error("[Insights Refresh Error]", error);
        toast.error(t("failed_refresh"));
      }
    } finally {
      clearTimeout(abortTimeoutId);
      // Remove controller from tracking
      const index = abortControllersRef.current.indexOf(controller);
      if (index > -1) {
        abortControllersRef.current.splice(index, 1);
      }
      if (isMountedRef.current) {
        setIsStatsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [locationId, router, t]); // quickStats accessed via ref to avoid dependency loop

  // Throttle refresh to prevent rapid clicking
  const throttledRefresh = useThrottledAction(
    handleRefresh,
    REFRESH_THROTTLE_MS,
  );

  // Handle export
  const handleExport = useCallback(() => {
    toast.info(t("export_coming_soon"));
  }, [t]);

  // Handle add keyword
  const handleAddKeyword = useCallback(() => {
    toast.info(t("add_keyword_coming_soon"));
  }, [t]);

  // Handle period change - updates URL
  const handlePeriodChange = useCallback(
    (newPeriod: Period) => {
      updateSearchParams({ period: newPeriod });
    },
    [updateSearchParams],
  );

  // Handle section change - updates URL
  const handleSectionChange = useCallback(
    (section: InsightsSection) => {
      updateSearchParams({ tab: section });
    },
    [updateSearchParams],
  );

  return (
    <div className="flex flex-col h-full overflow-auto">
      {/* Page Header */}
      <div className="shrink-0 px-6 py-5 border-b border-white/5">
        <InsightsHeader
          period={period}
          onPeriodChange={handlePeriodChange}
          onRefresh={throttledRefresh}
          onExport={handleExport}
          onAddKeyword={
            activeSection === "rankings" ? handleAddKeyword : undefined
          }
          isRefreshing={isAnyRefreshing}
        />
      </div>

      {/* Section Tabs */}
      <div className="shrink-0 px-6 py-4 border-b border-white/5">
        <SectionTabs
          activeSection={activeSection}
          onSectionChange={handleSectionChange}
          keywordsCount={keywords.length}
        />
      </div>

      {/* Stats Cards - Only show on Performance tab */}
      {activeSection === "performance" && (
        <div className="shrink-0 px-6 py-4">
          <StatsCards stats={quickStats} isLoading={isStatsLoading} />
        </div>
      )}

      {/* Main Content Area - key forces remount on section change for clean state */}
      <div key={activeSection} className="flex-1 px-6 pb-6 overflow-auto">
        {activeSection === "performance" && (
          <PerformanceSection locationId={locationId} period={period} />
        )}
        {activeSection === "rankings" && (
          <RankTrackingSection
            locationId={locationId}
            keywords={keywords}
            onAddKeyword={handleAddKeyword}
            onRefreshAll={throttledRefresh}
          />
        )}
        {activeSection === "competitors" && <CompetitorsSection />}
      </div>
    </div>
  );
}
