"use client";

import { useState, useCallback, useEffect } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { getEmbeddingStatsAction } from "@/app/actions/embeddings";
import { logError } from "@/lib/logger";
import { isUpgradeRequired } from "./is-upgrade-required";
import type { EmbeddingStats, SearchType } from "./semantic-search-types";

interface UseEmbeddingStatsOptions {
  locationId: string;
  showUpgradeToast: (data: { upgradeUrl?: unknown }) => void;
}

export function useEmbeddingStats({
  locationId,
  showUpgradeToast,
}: UseEmbeddingStatsOptions): {
  stats: EmbeddingStats | null;
  isGeneratingEmbeddings: boolean;
  generateEmbeddings: (type: SearchType) => Promise<void>;
} {
  const tCommon = useTranslations("common");
  const [stats, setStats] = useState<EmbeddingStats | null>(null);
  const [isGeneratingEmbeddings, setIsGeneratingEmbeddings] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const result = await getEmbeddingStatsAction({ locationId });

      if (!result.success) {
        throw new Error(result.error ?? tCommon("load_failed"));
      }

      if (result.data) {
        setStats(result.data);
      }
    } catch (error) {
      logError("Stats error:", error);
    }
  }, [locationId, tCommon]);

  const generateEmbeddings = useCallback(
    async (type: SearchType) => {
      setIsGeneratingEmbeddings(true);

      try {
        const response = await fetch("/api/semantic-search", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            locationId,
            type,
            batchSize: 5,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          if (response.status === 403 && isUpgradeRequired(data)) {
            showUpgradeToast(data);
            return;
          }
          throw new Error(data.error ?? tCommon("generate_failed"));
        }

        toast.success(data.message);
        // Refresh stats after generating embeddings
        await fetchStats();
      } catch (error) {
        logError("Embedding generation error:", error);
        toast.error(
          error instanceof Error
            ? error.message
            : tCommon("generate_failed"),
        );
      } finally {
        setIsGeneratingEmbeddings(false);
      }
    },
    [locationId, fetchStats, showUpgradeToast, tCommon],
  );

  // Fetch stats on mount
  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  return { stats, isGeneratingEmbeddings, generateEmbeddings };
}
