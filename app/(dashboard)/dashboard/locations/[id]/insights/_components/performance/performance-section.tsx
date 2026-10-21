"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/performance-section.tsx
// Main Performance section with chart and keywords card

import { useState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getInsightsPerformance } from "@/app/actions/insights";
import type { InsightsPerformanceResult } from "@/app/actions/insights";
import type { Period } from "../insights-header";
import { PerformanceChart } from "./performance-chart";
import { SearchKeywordsCard } from "./search-keywords-card";
import type { CachedPerformanceMetrics } from "@/lib/google/types/performance";
import { logError } from "@/lib/logger";

// ============================================================================
// Types
// ============================================================================

export type PerformanceResultWithStatus = InsightsPerformanceResult & {
  hasData?: boolean;
};

interface PerformanceSectionProps {
  locationId: string;
  period: Period;
  locationName?: string;
  categories?: string[];
  initialData?: PerformanceResultWithStatus | null;
  initialPeriod?: Period;
  refreshedData?: PerformanceResultWithStatus | null;
  refreshKey?: number;
  onDataLoaded?: (data: CachedPerformanceMetrics) => void;
}

// ============================================================================
// Loading Skeleton
// ============================================================================

function PerformanceSkeleton(): React.JSX.Element {
  return (
    <div className="space-y-6">
      <Card className="border-border">
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
      <Card className="border-border">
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
      onDataLoadedRef.current?.({
        views: refreshedData.views,
        actions: refreshedData.actions,
        dailyBreakdown: refreshedData.dailyBreakdown,
      });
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
          onDataLoadedRef.current?.({
            views: result.data.views,
            actions: result.data.actions,
            dailyBreakdown: result.data.dailyBreakdown,
          });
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
      <Card className="p-12 text-center border-border">
        <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">
          {t("failed_load_performance")}
        </h3>
        <p className="text-muted-foreground">{t("try_again_later")}</p>
      </Card>
    );
  }

  // Empty state: when data layer reports hasData === false or no data returned yet
  if (data?.hasData === false || !data) {
    return (
      <Card className="p-12 text-center border-border">
        <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">
          {t("empty_performance_title")}
        </h3>
        <p className="text-muted-foreground max-w-md mx-auto text-sm">
          {t("empty_performance_desc")}
        </p>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="space-y-6">
        {/* Performance Trends */}
        <Card className="border-border print:break-inside-avoid print:break-after-page">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-blue-400" />
                  {t("performance_trends")}
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {t("views_and_actions_over_time")}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  {t("updated_on", {
                    date: new Date(data.periodEnd).toLocaleDateString(),
                  })}
                </p>
              </div>
              {data.cached === true && (
                <Badge variant="outline" className="text-xs">
                  {t("cached")}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="min-w-0">
            <PerformanceChart data={data.dailyBreakdown} period={period} />
          </CardContent>
        </Card>

        {/* What customers searched to find this business (from Google) */}
        <SearchKeywordsCard
          locationId={locationId}
          locationName={locationName}
          categories={categories}
          className="h-full flex flex-col print:break-inside-avoid"
        />
      </div>
    </motion.div>
  );
}
