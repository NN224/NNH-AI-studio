"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  checkDataIntegrityAction,
  fixDataIntegrityAction,
  type DataIntegrityResult,
} from "@/app/actions/owner/owner-health";
import { logError } from "@/lib/logger";

interface UseDataIntegrityResult {
  result: DataIntegrityResult | null;
  loading: boolean;
  fixing: string | null;
  runCheck: () => Promise<void>;
  handleFix: (action: string) => Promise<void>;
}

export function useDataIntegrity(): UseDataIntegrityResult {
  const [result, setResult] = useState<DataIntegrityResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [fixing, setFixing] = useState<string | null>(null);

  const runCheck = async (): Promise<void> => {
    setLoading(true);
    try {
      const response = await checkDataIntegrityAction({});
      if (response.success && response.data) {
        setResult(response.data);
      }
    } catch (error) {
      logError("[DataIntegrity] Error:", error);
      toast.error("Failed to check data integrity");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runCheck();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFix = async (action: string): Promise<void> => {
    setFixing(action);
    try {
      const response = await fixDataIntegrityAction({
        action: action as never,
      });
      if (response.success && response.data) {
        toast.success(
          `${response.data.message} (${response.data.affected} affected)`,
        );
        // Re-run check to update counts
        await runCheck();
      } else {
        toast.error("Failed to fix issue");
      }
    } catch (error) {
      logError("[DataIntegrity] Fix error:", error);
      toast.error("Failed to apply fix");
    } finally {
      setFixing(null);
    }
  };

  return { result, loading, fixing, runCheck, handleFix };
}
