"use client";

import { useState, useCallback, useRef, useEffect, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { getQuickStats, type QuickStats } from "@/app/actions/insights";
import { useThrottledAction } from "@/hooks/use-throttled-action";
import type { Period, InsightsSection } from "../_components";
import { logError } from '@/lib/logger/newrelic';

const REFRESH_THROTTLE_MS = 2000;
const VALID_SECTIONS: InsightsSection[] = [
  "performance",
  "rankings",
  "competitors",
];
const VALID_PERIODS: Period[] = ["7d", "30d", "90d"];
const DEFAULT_SECTION: InsightsSection = "performance";
const DEFAULT_PERIOD: Period = "30d";

interface UseInsightsStateParams {
  locationId: string;
}

export function useInsightsState({ locationId }: UseInsightsStateParams) {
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
  const period: Period = VALID_PERIODS.includes(periodParam as Period)
    ? (periodParam as Period)
    : DEFAULT_PERIOD;

  const updateSearchParams = useCallback(
    (updates: { tab?: InsightsSection; period?: Period }) => {
      const params = new URLSearchParams(searchParams.toString());
      if (updates.tab) params.set("tab", updates.tab);
      if (updates.period) params.set("period", updates.period);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  // Local state
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [quickStats, setQuickStats] = useState<QuickStats | null>(null);
  const [isStatsLoading, setIsStatsLoading] = useState(false);
  const [lastStatsUpdatedAt, setLastStatsUpdatedAt] = useState<Date | null>(
    null,
  );
  const [isServerRefreshing, startServerTransition] = useTransition();
  const isAnyRefreshing = isRefreshing || isServerRefreshing;

  const quickStatsRef = useRef(quickStats);
  useEffect(() => {
    quickStatsRef.current = quickStats;
  }, [quickStats]);

  const isMountedRef = useRef(true);
  const abortControllersRef = useRef<AbortController[]>([]);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      abortControllersRef.current.forEach((controller) => controller.abort());
      abortControllersRef.current = [];
    };
  }, []);

  const handleRefresh = useCallback(async () => {
    if (!isMountedRef.current) return;

    const controller = new AbortController();
    const REFRESH_TIMEOUT_MS = 30000;
    const abortTimeoutId = setTimeout(
      () => controller.abort(),
      REFRESH_TIMEOUT_MS,
    );
    abortControllersRef.current.push(controller);

    setIsRefreshing(true);
    setIsStatsLoading(true);

    const previousStats = quickStatsRef.current;

    try {
      const statsResult = await getQuickStats({ locationId });

      if (controller.signal.aborted || !isMountedRef.current) return;

      if (statsResult.success && statsResult.data) {
        setQuickStats(statsResult.data);
        setLastStatsUpdatedAt(new Date());
        startServerTransition(() => {
          if (isMountedRef.current) router.refresh();
        });
        toast.success(t("data_refreshed"));
      } else {
        setQuickStats(previousStats);
        toast.error(statsResult.error || t("failed_refresh"));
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
      const idx = abortControllersRef.current.indexOf(controller);
      if (idx > -1) abortControllersRef.current.splice(idx, 1);
      if (isMountedRef.current) {
        setIsStatsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [locationId, router, t]);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    const loadInitialStats = async () => {
      setIsStatsLoading(true);
      try {
        const result = await getQuickStats({ locationId });
        if (cancelled || controller.signal.aborted || !isMountedRef.current) {
          return;
        }
        if (result.success && result.data) {
          setQuickStats(result.data);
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

    loadInitialStats();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [locationId]);

  const throttledRefresh = useThrottledAction(
    handleRefresh,
    REFRESH_THROTTLE_MS,
  );

  const handleAddKeyword = useCallback(() => {
    toast.info(t("add_keyword_coming_soon"));
  }, [t]);

  const handlePeriodChange = useCallback(
    (newPeriod: Period) => updateSearchParams({ period: newPeriod }),
    [updateSearchParams],
  );

  const handleSectionChange = useCallback(
    (section: InsightsSection) => updateSearchParams({ tab: section }),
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
    handlePeriodChange,
    handleSectionChange,
    handleAddKeyword,
    refresh: throttledRefresh,
  };
}
