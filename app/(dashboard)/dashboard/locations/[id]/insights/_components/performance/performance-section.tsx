"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/performance-section.tsx
// Main Performance section with chart and keywords card

import { useState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { getInsightsPerformance } from "@/app/actions/insights";
import type { InsightsPerformanceResult } from "@/app/actions/insights";
import type { Period } from "../insights-header";
import { TrendsCard } from "./trends-card";
import { WhereFoundCard } from "./where-found-card";
import { SearchKeywordsCard } from "./search-keywords-card";
import type { KeywordProfileTexts } from "@/app/data/keyword-profile-texts";
import { logError } from "@/lib/logger";

// ============================================================================
// Types
// ============================================================================

type PerformanceResultWithStatus = InsightsPerformanceResult & {
  hasData?: boolean;
};

interface PerformanceSectionProps {
  locationId: string;
  period: Period;
  locationName?: string;
  categories?: string[];
  /** The address's locality and area, for telling the venue's own name apart. */
  places?: string[];
  profileTexts: KeywordProfileTexts;
  initialData?: PerformanceResultWithStatus | null;
  initialPeriod?: Period;
  refreshedData?: PerformanceResultWithStatus | null;
  refreshKey?: number;
  onDataLoaded?: (data: InsightsPerformanceResult) => void;
}

// ============================================================================
// Loading Skeleton
// ============================================================================

function PerformanceSkeleton(): React.JSX.Element {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[200px] w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function PerformanceSection({
  locationId,
  period,
  locationName,
  categories,
  places,
  profileTexts,
  initialData,
  initialPeriod,
  refreshedData,
  refreshKey,
  onDataLoaded,
}: PerformanceSectionProps): React.JSX.Element {
  const t = useTranslations("insights");
  const tCommon = useTranslations("common");
  const [data, setData] = useState<PerformanceResultWithStatus | null>(
    initialData ?? null,
  );
  const [isLoading, setIsLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);

  const loadedPeriodRef = useRef<Period | null>(
    initialData ? (initialPeriod ?? period) : null,
  );

  const hasError = error !== null && error !== undefined && error !== "";

  // Store callback in ref to prevent infinite loops if parent passes inline function
  const onDataLoadedRef = useRef(onDataLoaded);
  onDataLoadedRef.current = onDataLoaded;

  // Handle external refresh from parent
  useEffect(() => {
    if (refreshedData) {
      setData(refreshedData);
      loadedPeriodRef.current = period;
      setError(null);
      setIsLoading(false);
      onDataLoadedRef.current?.(refreshedData);
    }
  }, [refreshedData, refreshKey, period]);

  useEffect((): (() => void) => {
    let mounted = true;
    let controller: AbortController | null = null;

    // Skip fetch if this period's data was already loaded on the server
    if (loadedPeriodRef.current === period) {
      return () => {
        mounted = false;
      };
    }

    async function fetchData(): Promise<void> {
      controller = new AbortController();
      setIsLoading(true);
      setError(null);

      try {
        const result = await getInsightsPerformance({
          locationId,
          period,
          forceRefresh: false,
        });

        if (!mounted || controller.signal.aborted) return;

        if (
          result.success &&
          result.data !== null &&
          result.data !== undefined
        ) {
          setData(result.data as PerformanceResultWithStatus);
          loadedPeriodRef.current = period;
          onDataLoadedRef.current?.(result.data);
        } else {
          setError(result.error ?? tCommon("load_failed"));
        }
      } catch (err) {
        if (!mounted || controller?.signal.aborted) return;
        logError("[PerformanceSection] Error:", err);
        setError(err instanceof Error ? err.message : "Unknown error occurred");
      } finally {
        if (mounted && !controller?.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void fetchData();

    return () => {
      mounted = false;
      controller?.abort();
    };
  }, [locationId, period, tCommon]);

  // Loading state
  if (isLoading) {
    return <PerformanceSkeleton />;
  }

  // Real error state
  if (hasError) {
    return (
      <EmptyState
        bordered
        icon={BarChart3}
        title={t("failed_load_performance")}
        description={t("try_again_later")}
      />
    );
  }

  // Empty state: when data layer reports hasData === false or no data returned yet
  if (data?.hasData === false || !data) {
    return (
      <EmptyState
        bordered
        icon={BarChart3}
        title={t("empty_performance_title")}
        description={t("empty_performance_desc")}
      />
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="space-y-6">
        <TrendsCard data={data} period={period} />

        <WhereFoundCard
          views={data.views}
          previous={data.previousPeriod?.views ?? null}
        />

        {/* What customers searched to find this business (from Google) */}
        <SearchKeywordsCard
          locationId={locationId}
          locationName={locationName}
          categories={categories}
          places={places}
          profileTexts={profileTexts}
          className="h-full flex flex-col print:break-inside-avoid"
        />
      </div>
    </motion.div>
  );
}
