"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/insights-client.tsx
// Main Insights page client component with tab navigation

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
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
import type { LocationInsightsResult } from "@/app/data/insights";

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

  // State
  const [activeSection, setActiveSection] =
    useState<InsightsSection>("performance");
  const [period, setPeriod] = useState<Period>("30d");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [quickStats, setQuickStats] = useState<QuickStats | null>(null);
  const [isStatsLoading, setIsStatsLoading] = useState(false);

  // Extract data from initialData
  const { keywords } = initialData;

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);

    try {
      // Refresh quick stats
      setIsStatsLoading(true);
      const result = await getQuickStats({ locationId });

      if (result.success && result.data) {
        setQuickStats(result.data);
        toast.success(t("data_refreshed"));
      } else {
        toast.error(result.error || t("failed_refresh"));
      }
    } catch {
      toast.error(t("failed_refresh"));
    } finally {
      setIsStatsLoading(false);
      setIsRefreshing(false);
    }

    // Also trigger Next.js cache revalidation
    router.refresh();
  }, [locationId, router, t]);

  // Handle export
  const handleExport = useCallback(() => {
    toast.info(t("export_coming_soon"));
  }, [t]);

  // Handle add keyword
  const handleAddKeyword = useCallback(() => {
    toast.info(t("add_keyword_coming_soon"));
  }, [t]);

  // Handle period change
  const handlePeriodChange = useCallback((newPeriod: Period) => {
    setPeriod(newPeriod);
  }, []);

  // Handle section change
  const handleSectionChange = useCallback((section: InsightsSection) => {
    setActiveSection(section);
  }, []);

  return (
    <div className="flex flex-col h-full overflow-auto">
      {/* Page Header */}
      <div className="shrink-0 px-6 py-5 border-b border-white/5">
        <InsightsHeader
          period={period}
          onPeriodChange={handlePeriodChange}
          onRefresh={handleRefresh}
          onExport={handleExport}
          onAddKeyword={
            activeSection === "rankings" ? handleAddKeyword : undefined
          }
          isRefreshing={isRefreshing}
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

      {/* Main Content Area */}
      <div className="flex-1 px-6 pb-6 overflow-auto">
        {activeSection === "performance" && (
          <PerformanceSection locationId={locationId} period={period} />
        )}
        {activeSection === "rankings" && (
          <RankTrackingSection
            keywords={keywords}
            onAddKeyword={handleAddKeyword}
            onRefreshAll={handleRefresh}
          />
        )}
        {activeSection === "competitors" && <CompetitorsSection />}
      </div>
    </div>
  );
}
