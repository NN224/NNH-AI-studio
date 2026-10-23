"use client";

import { useEffect, useState } from "react";
import { getLocationCardPerformance } from "@/app/actions/insights";
import { logError } from "@/lib/logger";
import type { LocationPerformanceSummary } from "@/app/data/locations";

// Cached numbers render immediately; only a missing or day-old cache is
// refreshed from Google, in the background.
export function usePerformanceRefresh({
  locationId,
  isPaused,
  cachedPerformance,
}: {
  locationId: string;
  isPaused: boolean;
  cachedPerformance?: LocationPerformanceSummary | null;
}): LocationPerformanceSummary | null {
  const [performance, setPerformance] = useState(cachedPerformance ?? null);

  const needsRefresh =
    !isPaused &&
    (cachedPerformance === null ||
      cachedPerformance === undefined ||
      cachedPerformance.isStale);
  useEffect(() => {
    if (!needsRefresh) return;
    let cancelled = false;
    getLocationCardPerformance({ locationId })
      .then((result) => {
        if (cancelled || !result.success || !result.data) return;
        setPerformance({ ...result.data, isStale: false });
      })
      .catch((err: unknown) => {
        logError("Failed to refresh performance:", err);
      });
    return (): void => {
      cancelled = true;
    };
  }, [needsRefresh, locationId]);

  return performance;
}
