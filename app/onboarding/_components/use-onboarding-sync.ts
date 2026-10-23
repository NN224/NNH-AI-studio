"use client";

import type { Dispatch, SetStateAction } from "react";
import { useState, useRef, useCallback } from "react";
import { useTranslations } from "next-intl";
import {
  completeOnboardingAction,
} from "@/app/actions/auth";
import {
  triggerGlobalSync,
  checkSyncStatus,
} from "@/app/actions/sync-enhanced";
import { logError } from "@/lib/logger";
import { POLLING_CONFIG } from "../constants";
import type { TerminalLog, SyncProgress } from "../types";
import { handleSyncComplete } from "./handle-sync-complete";

interface UseOnboardingSyncOptions {
  setTerminalLogs: Dispatch<SetStateAction<TerminalLog[]>>;
}

interface UseOnboardingSyncResult {
  syncProgress: SyncProgress;
  isEmpty: boolean;
  startSyncProcess: (email: string) => Promise<void>;
}

export function useOnboardingSync({
  setTerminalLogs,
}: UseOnboardingSyncOptions): UseOnboardingSyncResult {
  const t = useTranslations("onboarding");
  const [syncProgress, setSyncProgress] = useState<SyncProgress>({
    step: "connecting",
    locationsCount: 0,
    reviewsCount: 0,
    mediaCount: 0,
    progress: 0,
  });
  const [isEmpty, setIsEmpty] = useState(false);
  const syncStartedRef = useRef(false);

  // Sync Process after OAuth return
  const startSyncProcess = useCallback(
    async (email: string): Promise<void> => {
      if (syncStartedRef.current) return;
      syncStartedRef.current = true;

      const delay = (ms: number): Promise<unknown> =>
        new Promise((r) => setTimeout(r, ms));

      const log = (text: string, type: TerminalLog["type"] = "info"): void => {
        setTerminalLogs((prev) => [...prev, { text, type }]);
      };

      // Clear and start fresh with ASCII header
      setTerminalLogs([
        {
          text: "╭─────────────────────────────────────────────────────╮",
          type: "header",
        },
        {
          text: "│  🚀 NNH AI Studio v1.1.0                            │",
          type: "header",
        },
        { text: `│  ${t("terminal_tagline").padEnd(46)}│`, type: "header" },
        {
          text: "╰─────────────────────────────────────────────────────╯",
          type: "header",
        },
        { text: "", type: "info" },
      ]);

      await delay(300);
      log("$ nnh auth verify", "command");
      await delay(500);
      log(`✓ ${t("terminal_authenticated", { email })}`, "success");
      setSyncProgress((prev) => ({
        ...prev,
        step: "connecting",
        progress: 10,
      }));

      await delay(400);
      log("", "info");
      log("$ nnh sync --all --verbose", "command");
      await delay(300);
      log("", "info");
      log("┌───────────────────────────────────────────────────┐", "divider");
      log(`│  🔄 ${t("terminal_starting_sync").padEnd(44)}│`, "info");
      log("└───────────────────────────────────────────────────┘", "divider");

      // Trigger actual sync
      const syncResult = await triggerGlobalSync({ manual: true });

      if (syncResult?.data) {
        log("", "info");
        log(`  ✓ ${t("terminal_sync_initiated")}`, "success");
      } else if (
        syncResult !== null &&
        syncResult !== undefined &&
        (syncResult.error ?? "") !== ""
      ) {
        log("", "info");
        log(
          `  ⚠️ ${(t("terminal_sync_warning") ?? "") !== "" ? t("terminal_sync_warning") : "Sync may take a moment..."}`,
          "info",
        );
      }

      await delay(500);
      setSyncProgress((prev) => ({ ...prev, step: "locations", progress: 20 }));
      log("", "info");
      log(`  📍 ${t("terminal_discovering_locations")}`, "info");

      // Polling State
      const pollingState = {
        attempts: 0,
        lastReviewsCount: 0,
        stableCount: 0,
        lastLoggedLocations: 0,
        lastLoggedReviews: 0,
        loggedBusinessInfo: false,
        loggedMedia: false,
        consecutiveErrors: 0,
        lastRealProgress: 20,
        heartbeatProgress: 20,
        waitingMessageIndex: 0,
      };

      // Dynamic waiting messages
      const waitingMessages = [
        (t("terminal_waiting_messages.0") ?? "") !== ""
          ? t("terminal_waiting_messages.0")
          : "Connecting to Google servers...",
        (t("terminal_waiting_messages.1") ?? "") !== ""
          ? t("terminal_waiting_messages.1")
          : "Fetching your business data...",
        (t("terminal_waiting_messages.2") ?? "") !== ""
          ? t("terminal_waiting_messages.2")
          : "Processing account information...",
        (t("terminal_waiting_messages.3") ?? "") !== ""
          ? t("terminal_waiting_messages.3")
          : "Scanning for locations...",
        (t("terminal_waiting_messages.4") ?? "") !== ""
          ? t("terminal_waiting_messages.4")
          : "Retrieving review history...",
      ];

      while (pollingState.attempts < POLLING_CONFIG.maxAttempts) {
        pollingState.attempts++;
        await delay(POLLING_CONFIG.intervalMs);

        const status = await checkSyncStatus();

        // Handle checkSyncStatus errors
        if (
          status !== null &&
          status !== undefined &&
          (status.error ?? "") !== ""
        ) {
          pollingState.consecutiveErrors++;
          logError("Sync status check failed:", status.error);

          if (
            pollingState.consecutiveErrors >=
            POLLING_CONFIG.maxConsecutiveErrors
          ) {
            log(`     ⚠️ ${t("terminal_status_check_failed")}`, "error");
            pollingState.consecutiveErrors = 0;
          }
          continue;
        }

        // Reset error counter on success
        pollingState.consecutiveErrors = 0;

        if (
          status !== null &&
          status !== undefined &&
          status.data !== null &&
          status.data !== undefined
        ) {
          const {
            locationsCount,
            reviewsCount,
            businessInfoCount,
            mediaCount,
            socialCount,
            isSyncing,
            locationNames,
          } = status.data as {
            locationsCount: number;
            reviewsCount: number;
            businessInfoCount: number;
            mediaCount: number;
            socialCount: number;
            isSyncing: boolean;
            locationNames?: Array<{ name: string; category: string | null }>;
          };

          // Calculate real progress based on milestones
          const realProgress = Math.min(
            20 +
              (reviewsCount > 0 ? 30 : 0) +
              (businessInfoCount > 0 ? 20 : 0) +
              (mediaCount > 0 ? 20 : 0),
            95,
          );

          // Heartbeat: if no real progress, increment slowly with messages
          const isStuck = realProgress === pollingState.lastRealProgress;
          if (
            isStuck &&
            pollingState.attempts % POLLING_CONFIG.heartbeat.intervalCycles ===
              0
          ) {
            const message =
              waitingMessages[
                pollingState.waitingMessageIndex % waitingMessages.length
              ];
            log(`     ⏳ ${message}`, "info");
            pollingState.waitingMessageIndex++;

            if (
              pollingState.heartbeatProgress <
              POLLING_CONFIG.heartbeat.maxHeartbeatProgress
            ) {
              pollingState.heartbeatProgress = Math.min(
                pollingState.heartbeatProgress +
                  POLLING_CONFIG.heartbeat.progressIncrement,
                POLLING_CONFIG.heartbeat.maxHeartbeatProgress,
              );
            }
          }

          const displayProgress = Math.max(
            realProgress,
            pollingState.heartbeatProgress,
          );
          pollingState.lastRealProgress = realProgress;

          setSyncProgress((prev) => ({
            ...prev,
            locationsCount,
            reviewsCount,
            mediaCount,
            progress: displayProgress,
          }));

          // Log new discoveries with better formatting
          if (
            locationsCount > 0 &&
            locationsCount !== pollingState.lastLoggedLocations
          ) {
            log(
              `  ✓ ${t("terminal_found_locations", { count: locationsCount })}`,
              "success",
            );
            if (
              locationNames !== null &&
              locationNames !== undefined &&
              locationNames.length > 0
            ) {
              for (const loc of locationNames) {
                const category =
                  (loc.category ?? "") !== "" ? ` (${loc.category ?? ""})` : "";
                log(`     📍 ${loc.name}${category}`, "stats");
              }
            }
            pollingState.lastLoggedLocations = locationsCount;
            setSyncProgress((prev) => ({ ...prev, step: "reviews" }));
          }

          if (
            reviewsCount > 0 &&
            reviewsCount !== pollingState.lastLoggedReviews
          ) {
            if (pollingState.lastLoggedReviews === 0) {
              log("", "info");
              log(`  ⭐ ${t("terminal_syncing_reviews")}`, "info");
              setTerminalLogs((prev) => [
                ...prev,
                {
                  text: `     ⏳ ${t("terminal_reviews_count", { count: reviewsCount })}`,
                  type: "stats",
                  id: "reviews-progress",
                },
              ]);
            } else {
              setTerminalLogs((prev) =>
                prev.map((l) =>
                  l.id === "reviews-progress"
                    ? {
                        ...l,
                        text: `     ⏳ ${t("terminal_reviews_synced", { count: reviewsCount })}`,
                      }
                    : l,
                ),
              );
            }
            pollingState.lastLoggedReviews = reviewsCount;
          }

          if (businessInfoCount > 0 && !pollingState.loggedBusinessInfo) {
            log("", "info");
            log(`  📋 ${t("terminal_loading_business")}`, "info");
            log(`     ✓ ${t("terminal_contact_info")}`, "success");
            log(`     ✓ ${t("terminal_business_hours")}`, "success");
            log(`     ✓ ${t("terminal_categories")}`, "success");
            pollingState.loggedBusinessInfo = true;
            setSyncProgress((prev) => ({ ...prev, step: "media" }));
          }

          if (mediaCount > 0 && !pollingState.loggedMedia) {
            log("", "info");
            log(`  📸 ${t("terminal_syncing_media")}`, "info");
            log(
              `     ✓ ${t("terminal_photos_imported", { count: mediaCount })}`,
              "success",
            );
            pollingState.loggedMedia = true;
          }

          // Check stability
          if (
            reviewsCount === pollingState.lastReviewsCount &&
            reviewsCount > 0
          ) {
            pollingState.stableCount++;
          } else {
            pollingState.stableCount = 0;
          }
          pollingState.lastReviewsCount = reviewsCount;

          // Empty state detection
          const syncFinishedEmpty =
            !isSyncing && locationsCount === 0 && pollingState.attempts >= 10;

          if (syncFinishedEmpty) {
            log("", "info");
            log(
              "┌───────────────────────────────────────────────────┐",
              "divider",
            );
            log(
              `│  ⚠️  ${t("terminal_no_profiles_found").padEnd(43)}│`,
              "error",
            );
            log(
              "└───────────────────────────────────────────────────┘",
              "divider",
            );
            log("", "info");
            log(`  ${t("terminal_no_profiles_message")}`, "info");
            log(`  ${t("terminal_may_happen_if")}`, "info");
            log(`    • ${t("terminal_not_verified")}`, "info");
            log(`    • ${t("terminal_different_account")}`, "info");

            setIsEmpty(true);
            return;
          }

          // Success condition
          const syncComplete =
            !isSyncing &&
            locationsCount > 0 &&
            reviewsCount > 0 &&
            pollingState.stableCount >= 3;
          const timeoutWithData =
            pollingState.attempts > 30 && locationsCount > 0;

          if (syncComplete || timeoutWithData) {
            await handleSyncComplete(
              log,
              delay,
              setSyncProgress,
              setTerminalLogs,
              t,
              locationsCount,
              reviewsCount,
              mediaCount,
              socialCount,
            );
            return;
          }
        }
      }

      // Timeout fallback
      log("", "info");
      log(`⚠️  ${t("terminal_sync_timeout")}`, "error");
      log(`   ${t("terminal_continuing_background")}`, "info");
      await completeOnboardingAction();
      window.location.href = "/dashboard";
    },
    [t, setTerminalLogs],
  );

  return { syncProgress, isEmpty, startSyncProcess };
}
