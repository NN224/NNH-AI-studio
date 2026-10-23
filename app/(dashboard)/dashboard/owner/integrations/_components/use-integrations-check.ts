"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  checkIntegrationsAction,
  type IntegrationsResult,
} from "@/app/actions/owner/owner-health";
import { logError } from "@/lib/logger";

interface UseIntegrationsCheckResult {
  result: IntegrationsResult | null;
  loading: boolean;
  lastChecked: Date | null;
  runCheck: () => Promise<void>;
}

export function useIntegrationsCheck(): UseIntegrationsCheckResult {
  const [result, setResult] = useState<IntegrationsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const runCheck = async (): Promise<void> => {
    setLoading(true);
    try {
      const response = await checkIntegrationsAction({});
      if (
        response.success === true &&
        response.data !== null &&
        response.data !== undefined
      ) {
        setResult(response.data);
        setLastChecked(new Date());
      }
    } catch (error) {
      logError("[Integrations] Error:", error);
      toast.error("Failed to check integrations");
    } finally {
      setLoading(false);
    }
  };

  useEffect((): (() => void) => {
    void runCheck();
    // Auto-refresh every 60 seconds
    const interval = setInterval((): void => {
      void runCheck();
    }, 60000);
    return (): void => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { result, loading, lastChecked, runCheck };
}
