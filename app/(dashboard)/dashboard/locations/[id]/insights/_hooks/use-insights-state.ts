"use client";

import { useState, useCallback, useRef, useEffect, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  getQuickStats,
  getInsightsPerformance,
  type QuickStats,
  type InsightsPerformanceResult,
} from "@/app/actions/insights";
import { useThrottledAction } from "@/hooks/use-throttled-action";
import {
  UI_VISIBLE_PERIODS,
  INSIGHTS_SECTIONS,
  type InsightsPeriod,
  type InsightsSection,
} from "@/lib/types/insights";
import { logError } from "@/lib/logger";

const REFRESH_THROTTLE_MS = 2000;
const VALID_SECTIONS = INSIGHTS_SECTIONS;
const VALID_PERIODS = UI_VISIBLE_PERIODS;
const DEFAULT_SECTION: InsightsSection = "performance";
const DEFAULT_PERIOD: InsightsPeriod = "30d";

interface UseInsightsStateParams {
  locationId: string;
  initialStats?: QuickStats | null;
  initialPeriod?: InsightsPeriod;
}

interface UseInsightsStateReturn {
  period: InsightsPeriod;
  activeSection: InsightsSection;
  quickStats: QuickStats | null;
  isStatsLoading: boolean;
  lastStatsUpdatedAt: Date | null;
  isAnyRefreshing: boolean;
  refreshedPerformanceData: InsightsPerformanceResult | null;
  refreshKey: number;
  handlePeriodChange: (newPeriod: InsightsPeriod) => void;
  handleSectionChange: (section: InsightsSection) => void;
  refresh: () => void;
}

export function useInsightsState({
  locationId,
  initialStats,
  initialPeriod,
}: UseInsightsStateParams): UseInsightsStateReturn {
  const t = useTranslations("insights");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // URL state
  const tabParam = searchParams.get("tab");
  const activeSection: InsightsSection = VALID_SECTIONS.includes(
    tabParam as InsightsSection,
  )
    ? (tabParam as InsightsSection)
    : DEFAULT_SECTION;

  const periodParam = searchParams.get("period");
  const period: InsightsPeriod = VALID_PERIODS.includes(
    periodParam as InsightsPeriod,
  )
    ? (periodParam as InsightsPeriod)
    : DEFAULT_PERIOD;

  const updateSearchParams = useCallback(
    (updates: { tab?: InsightsSection; period?: InsightsPeriod }): void => {
      const params = new URLSearchParams(searchParams.toString());

      if (updates.tab !== undefined) params.set("tab", updates.tab);
      if (updates.period !== undefined) params.set("period", updates.period);

      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  // Local state
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [quickStats, setQuickStats] = useState<QuickStats | null>(
    initialStats ?? null,
  );
  const [isStatsLoading, setIsStatsLoading] = useState(false);
  const [lastStatsUpdatedAt, setLastStatsUpdatedAt] = useState<Date | null>(
    initialStats ? new Date() : null,
  );
  const [refreshedPerformanceData, setRefreshedPerformanceData] =
    useState<InsightsPerformanceResult | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isServerRefreshing, startServerTransition] = useTransition();
  const isAnyRefreshing = isRefreshing || isServerRefreshing;

  const loadedPeriodRef = useRef<InsightsPeriod | null>(
    initialStats ? (initialPeriod ?? period) : null,
  );

  const quickStatsRef = useRef(quickStats);
  useEffect((): void => {
    quickStatsRef.current = quickStats;
  }, [quickStats]);

  const isMountedRef = useRef(true);
  // Use Set instead of Array to avoid race conditions in async operations
  const abortControllersRef = useRef<Set<AbortController>>(new Set());
  useEffect((): (() => void) => {
    isMountedRef.current = true;
    // Capture ref value for cleanup
    const controllers = abortControllersRef.current;
    return () => {
      isMountedRef.current = false;
      controllers.forEach((controller) => controller.abort());
      controllers.clear();
    };
  }, []);

  const handleRefresh = useCallback(async (): Promise<void> => {
    if (!isMountedRef.current) return;

    const controller = new AbortController();
    const REFRESH_TIMEOUT_MS = 30000;
    const abortTimeoutId = setTimeout(
      () => controller.abort(),
      REFRESH_TIMEOUT_MS,
    );
    abortControllersRef.current.add(controller);

    setIsRefreshing(true);
    setIsStatsLoading(true);

    const previousStats = quickStatsRef.current;

    try {
      const [statsResult, perfResult] = await Promise.all([
        getQuickStats({
          locationId,
          period,
          forceRefresh: true,
        } as Parameters<typeof getQuickStats>[0] & { forceRefresh: boolean }),
        getInsightsPerformance({
          locationId,
          period,
          forceRefresh: true,
        }),
      ]);

      if (controller.signal.aborted || !isMountedRef.current) return;

      if (
        statsResult.success &&
        statsResult.data !== null &&
        statsResult.data !== undefined &&
        perfResult.success &&
        perfResult.data !== null &&
        perfResult.data !== undefined
      ) {
        setQuickStats(statsResult.data);
        loadedPeriodRef.current = period;
        setRefreshedPerformanceData(perfResult.data);
        setRefreshKey((k) => k + 1);
        setLastStatsUpdatedAt(new Date());
        startServerTransition(() => {
          if (isMountedRef.current) router.refresh();
        });
        toast.success(t("data_refreshed"));
      } else {
        setQuickStats(previousStats);
        const errorMsg =
          (!statsResult.success ? statsResult.error : null) ??
          (!perfResult.success ? perfResult.error : null) ??
          t("failed_refresh");
        toast.error(errorMsg);
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        if (isMountedRef.current) toast.error(t("request_timeout"));
      } else if (isMountedRef.current) {
        setQuickStats(previousStats);
        logError("[Insights Refresh Error]", error);
        toast.error(t("failed_refresh"));
      }
    } finally {
      clearTimeout(abortTimeoutId);
      abortControllersRef.current.delete(controller);
      if (isMountedRef.current) {
        setIsStatsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [locationId, period, router, t]);

  useEffect((): (() => void) => {
    let cancelled = false;
    const controller = new AbortController();

    // Skip fetch if this period's stats were already loaded on the server
    if (loadedPeriodRef.current === period && quickStatsRef.current !== null) {
      return () => {
        cancelled = true;
        controller.abort();
      };
    }

    const loadInitialStats = async (): Promise<void> => {
      setIsStatsLoading(true);

      try {
        const result = await getQuickStats({
          locationId,
          period,
        });
        if (cancelled || controller.signal.aborted || !isMountedRef.current) {
          return;
        }
        if (
          result.success &&
          result.data !== null &&
          result.data !== undefined
        ) {
          setQuickStats(result.data);
          loadedPeriodRef.current = period;
          setLastStatsUpdatedAt(new Date());
        }
      } catch (error) {
        if (!cancelled && isMountedRef.current) {
          logError("[Insights Initial Stats Error]", error);
        }
      } finally {
        if (!cancelled && isMountedRef.current) {
          setIsStatsLoading(false);
        }
      }
    };

    void loadInitialStats();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [locationId, period]);

  const throttledRefresh = useThrottledAction(
    handleRefresh,
    REFRESH_THROTTLE_MS,
  );

  const handlePeriodChange = useCallback(
    (newPeriod: InsightsPeriod): void => {
      setRefreshedPerformanceData(null);
      updateSearchParams({ period: newPeriod });
    },
    [updateSearchParams],
  );

  const handleSectionChange = useCallback(
    (section: InsightsSection): void => updateSearchParams({ tab: section }),
    [updateSearchParams],
  );

  // expose
  return {
    period,
    activeSection,
    quickStats,
    isStatsLoading,
    lastStatsUpdatedAt,
    isAnyRefreshing,
    refreshedPerformanceData,
    refreshKey,
    handlePeriodChange,
    handleSectionChange,
    refresh: (): void => {
      void throttledRefresh();
    },
  };
}
