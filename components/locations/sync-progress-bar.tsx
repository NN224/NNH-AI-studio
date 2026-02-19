"use client";

import type React from "react";
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw, X, CheckCircle, AlertCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  getSyncProgress,
  clearSyncProgress,
} from "@/app/actions/sync-enhanced";
import type { SyncProgress } from "@/lib/cache";
import { logError } from "@/lib/logger";

interface SyncProgressBarProps {
  isSyncing: boolean;
  onComplete?: () => void;
}

export function SyncProgressBar({
  isSyncing,
  onComplete,
}: SyncProgressBarProps): React.ReactElement | null {
  const t = useTranslations("locations");
  const [progress, setProgress] = useState<SyncProgress | null>(null);
  const [percentage, setPercentage] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  // Poll for progress while syncing
  useEffect(() => {
    if (isSyncing !== true || dismissed === true) {
      return;
    }

    const pollProgress = async (): Promise<void> => {
      try {
        const result = await getSyncProgress();
        if (
          result.success === true &&
          result.data?.progress !== null &&
          result.data?.progress !== undefined
        ) {
          setProgress(result.data.progress);
          setPercentage(
            result.data.progress.percentage !== null &&
              result.data.progress.percentage !== undefined
              ? result.data.progress.percentage
              : 0,
          );

          // Check if complete
          if (result.data.progress.status === "completed") {
            onComplete?.();
          }
        } else if (
          result.success === true &&
          (result.data?.hasActiveSync === false ||
            result.data?.hasActiveSync === undefined)
        ) {
          // Sync finished
          setProgress(null);
          setPercentage(0);
        }
      } catch (err) {
        logError("Failed to get sync progress:", err);
      }
    };

    // Poll every 2 seconds
    const intervalId = setInterval(() => {
      void pollProgress();
    }, 2000);
    void pollProgress(); // Initial check

    return (): void => {
      clearInterval(intervalId);
    };
  }, [isSyncing, dismissed, onComplete]);

  // Handle dismiss
  const handleDismiss = useCallback(async () => {
    setDismissed(true);
    try {
      await clearSyncProgress();
    } catch (err) {
      logError("Failed to clear sync progress:", err);
    }
  }, []);

  // Reset dismissed state when isSyncing changes to true
  useEffect(() => {
    if (isSyncing === true) {
      setDismissed(false);
    }
  }, [isSyncing]);

  // Don't show if dismissed or not syncing with no progress
  if (
    dismissed === true ||
    (isSyncing !== true && (progress === null || progress === undefined))
  ) {
    return null;
  }

  const isComplete = progress?.status === "completed";
  const hasErrors =
    progress?.errors !== null &&
    progress?.errors !== undefined &&
    progress.errors.length > 0;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className={`
          relative rounded-xl border p-4
          ${
            isComplete
              ? hasErrors
                ? "bg-amber-500/10 border-amber-500/20"
                : "bg-emerald-500/10 border-emerald-500/20"
              : "bg-primary/10 border-primary/20"
          }
        `}
      >
        {/* Dismiss Button */}
        {isComplete && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-2 right-2 h-6 w-6"
            onClick={() => void handleDismiss()}
          >
            <X className="h-4 w-4" />
          </Button>
        )}

        <div className="flex items-center gap-4">
          {/* Icon */}
          <div
            className={`
            flex h-10 w-10 items-center justify-center rounded-full
            ${
              isComplete
                ? hasErrors
                  ? "bg-amber-500/20"
                  : "bg-emerald-500/20"
                : "bg-primary/20"
            }
          `}
          >
            {isComplete ? (
              hasErrors ? (
                <AlertCircle className="h-5 w-5 text-amber-400" />
              ) : (
                <CheckCircle className="h-5 w-5 text-emerald-400" />
              )
            ) : (
              <RefreshCw className="h-5 w-5 text-primary animate-spin" />
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <h4
                className={`font-medium ${
                  isComplete
                    ? hasErrors
                      ? "text-amber-400"
                      : "text-emerald-400"
                    : "text-white"
                }`}
              >
                {isComplete
                  ? hasErrors
                    ? t("sync_completed_with_errors") ||
                      "Sync completed with errors"
                    : t("sync_completed") || "Sync completed"
                  : t("syncing_locations") || "Syncing locations..."}
              </h4>
              <span className="text-sm text-zinc-400">{percentage}%</span>
            </div>

            {/* Progress Bar */}
            <Progress
              value={percentage}
              className={`h-2 ${
                isComplete
                  ? hasErrors
                    ? "[&>div]:bg-amber-400"
                    : "[&>div]:bg-emerald-400"
                  : "[&>div]:bg-primary"
              }`}
            />

            {/* Details */}
            <div className="flex items-center justify-between mt-2 text-xs text-zinc-500">
              <span>
                {progress?.currentLocation !== null &&
                progress?.currentLocation !== undefined &&
                progress.currentLocation !== ""
                  ? progress.currentLocation
                  : isComplete === true
                    ? `${progress?.syncedLocations !== null && progress?.syncedLocations !== undefined ? progress.syncedLocations : 0} ${(t("locations_synced") ?? "") !== "" ? t("locations_synced") : "locations synced"}`
                    : (t("preparing_sync") ?? "") !== ""
                      ? t("preparing_sync")
                      : "Preparing sync..."}
              </span>
              {progress !== null &&
              progress !== undefined &&
              isComplete !== true ? (
                <span>
                  {progress.syncedLocations} / {progress.totalLocations}
                </span>
              ) : null}
            </div>

            {/* Error Summary */}
            {hasErrors === true &&
            progress?.errors !== null &&
            progress?.errors !== undefined ? (
              <div className="mt-2 text-xs text-amber-400">
                {progress.errors.length}{" "}
                {t("locations_failed") !== ""
                  ? t("locations_failed")
                  : "location(s) failed to sync"}
              </div>
            ) : null}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
