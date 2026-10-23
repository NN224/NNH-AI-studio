"use client";

import { useState, useCallback, useTransition } from "react";
import {
  checkSystemHealthAction,
  checkIntegrationsAction,
  checkDataIntegrityAction,
  type SimpleSystemHealthResult,
  type IntegrationsResult,
  type DataIntegrityResult,
} from "@/app/actions/owner/owner-health";
import { logError } from "@/lib/logger";

export interface DashboardStats {
  systemHealth: SimpleSystemHealthResult | null;
  integrations: IntegrationsResult | null;
  dataIntegrity: DataIntegrityResult | null;
}

interface UseOwnerStatsResult {
  stats: DashboardStats;
  isPending: boolean;
  fetchAllStats: () => void;
}

export function useOwnerStats(initialStats: DashboardStats): UseOwnerStatsResult {
  const [stats, setStats] = useState<DashboardStats>(initialStats);
  const [isPending, startTransition] = useTransition();

  const fetchAllStats = useCallback(() => {
    startTransition(async () => {
      try {
        const [healthRes, integrationsRes, dataRes] = await Promise.all([
          checkSystemHealthAction({}),
          checkIntegrationsAction({}),
          checkDataIntegrityAction({}),
        ]);

        setStats({
          systemHealth: healthRes.success ? (healthRes.data ?? null) : null,
          integrations: integrationsRes.success
            ? (integrationsRes.data ?? null)
            : null,
          dataIntegrity: dataRes.success ? (dataRes.data ?? null) : null,
        });
      } catch (error) {
        logError("[OwnerDashboard] Error fetching stats:", error);
      }
    });
  }, []);

  return { stats, isPending, fetchAllStats };
}
