"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import {
  triggerGlobalSync,
  triggerInitialSync,
  checkSyncStatus,
} from "@/app/actions/sync-enhanced";
import { useServerAction } from "@/hooks/use-server-action";
import { logError } from "@/lib/logger";
import type { LocationData } from "../location-card";

// About 5 minutes at one poll every 3 seconds
const MAX_SYNC_POLLS = 100;
// The background job flags locations as syncing a few seconds after the trigger;
// until then "not syncing" means "not started yet", not "finished".
const SYNC_START_GRACE_POLLS = 10;

interface UseSyncPollingArgs {
  initialLocations: LocationData[];
  hasGoogleAccount: boolean;
  error?: string;
  initialIsSyncing?: boolean;
  /** Off while profiles wait in the picker: a sync would import none of them. */
  autoSync?: boolean;
}

export function useSyncPolling({
  initialLocations,
  hasGoogleAccount,
  error,
  initialIsSyncing = false,
  autoSync = true,
}: UseSyncPollingArgs): {
  isSyncing: boolean;
  handleSyncAll: () => Promise<void>;
  /** An import was dispatched elsewhere: show the fetching state and poll. */
  startPolling: () => void;
} {
  const t = useTranslations("locations");
  const router = useRouter();
  const [isSyncing, setIsSyncing] = useState(initialIsSyncing);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasTriggeredInitialSync = useRef(false); // Prevent multiple auto-sync triggers
  const hasShownCompletionToast = useRef(false); // Prevent duplicate completion toasts
  const syncPollCount = useRef(0);
  const hasSeenSyncing = useRef(false);

  // Use useServerAction hook for triggerInitialSync
  const { execute: triggerInitialSyncAction, isPending: isInitialSyncPending } =
    useServerAction(triggerInitialSync, {
      showSuccessToast: false, // We'll handle toast manually
      showErrorToast: true,
      onSuccess: () => {
        setIsSyncing(true);
      },
    });

  // Sync state with prop changes (covers SSR revalidation)
  useEffect(() => {
    setIsSyncing(initialIsSyncing);
  }, [initialIsSyncing]);

  // Poll for sync status while syncing - auto-refresh when complete
  useEffect(() => {
    // Clear any existing interval
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }

    // Only poll if we're currently syncing
    if (!isSyncing) return;

    // Reset completion toast flag when starting a new sync
    hasShownCompletionToast.current = false;
    syncPollCount.current = 0;
    hasSeenSyncing.current = false;

    const pollSyncStatus = async (): Promise<void> => {
      syncPollCount.current += 1;
      if (syncPollCount.current > MAX_SYNC_POLLS) {
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
          pollIntervalRef.current = null;
        }
        setIsSyncing(false);
        logError(
          `Sync status polling stopped after ${MAX_SYNC_POLLS} polls; sync still reported in progress`,
        );
        return;
      }

      try {
        const result = await checkSyncStatus();
        if (result?.data?.isSyncing === true) {
          hasSeenSyncing.current = true;
          return;
        }
        if (
          result?.data &&
          !hasSeenSyncing.current &&
          syncPollCount.current <= SYNC_START_GRACE_POLLS
        ) {
          return;
        }
        if (result?.data) {
          // Clear interval immediately to prevent duplicate calls
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
          }

          // Sync completed - refresh the page to get fresh data
          setIsSyncing(false);
          router.refresh();

          // Show success toast only once
          if (
            hasSeenSyncing.current &&
            result.data.locationsCount > 0 &&
            !hasShownCompletionToast.current
          ) {
            hasShownCompletionToast.current = true;
            toast.success(t("sync_completed"));
          }
        }
      } catch (err) {
        logError("Failed to check sync status:", err);
      }
    };

    // Start polling every 3 seconds
    pollIntervalRef.current = setInterval(() => {
      void pollSyncStatus();
    }, 3000);

    // Also check immediately
    void pollSyncStatus();

    // Cleanup on unmount or when isSyncing changes
    return (): void => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [isSyncing, router, t]);

  // Auto-Sync: Trigger initial sync if locations list is empty and user has Google account
  useEffect(() => {
    // Only trigger if:
    // 1. Locations list is empty
    // 2. User has a connected Google account
    // 3. Not currently syncing
    // 4. Not already triggered (prevent multiple calls)
    // 5. Not pending initial sync
    // 6. No error (especially not NO_GOOGLE_ACCOUNT error)
    if (
      autoSync &&
      initialLocations.length === 0 &&
      hasGoogleAccount &&
      !isSyncing &&
      !hasTriggeredInitialSync.current &&
      !isInitialSyncPending &&
      (error === null || error === undefined || error === "")
    ) {
      // Mark as triggered to prevent multiple calls
      hasTriggeredInitialSync.current = true;

      // Small delay to avoid race conditions with page load
      const timeoutId = setTimeout(() => {
        void triggerInitialSyncAction({});
        toast.info(
          t("sync_started") !== ""
            ? t("sync_started")
            : "Initial sync started. Your locations will appear shortly.",
        );
      }, 500);

      return (): void => {
        clearTimeout(timeoutId);
      };
    }
  }, [
    autoSync,
    initialLocations.length,
    hasGoogleAccount,
    isSyncing,
    isInitialSyncPending,
    error,
    triggerInitialSyncAction,
    t,
  ]);

  // Handle sync all
  const handleSyncAll = useCallback(async (): Promise<void> => {
    setIsSyncing(true);
    try {
      const result = await triggerGlobalSync({ manual: true });
      if (result.success) {
        toast.success(t("sync_started"));
        // Don't set isSyncing to false here - let polling detect completion
      } else {
        toast.error(result.error ?? t("sync_failed"));
        setIsSyncing(false); // Only stop on error
      }
    } catch (err) {
      logError("Sync failed:", err);
      toast.error(t("failed_to_start_sync"));
      setIsSyncing(false); // Only stop on error
    }
  }, [t]);

  const startPolling = useCallback(() => setIsSyncing(true), []);

  return { isSyncing, handleSyncAll, startPolling };
}
