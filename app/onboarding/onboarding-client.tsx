"use client";

import type React from "react";
import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import {
  ArrowRight,
  Shield,
  Zap,
  BarChart3,
  Loader2,
  Check,
  MapPin,
  Star,
  ImageIcon,
  Stethoscope,
  UtensilsCrossed,
  ShoppingBag,
  Briefcase,
  Store,
} from "lucide-react";
import { createClient as createBrowserSupabaseClient } from "@/lib/supabase/client";
import { useTranslations } from "next-intl";
import {
  completeOnboardingAction,
  signInWithGoogleAction,
  disconnectGoogleAction,
  setBusinessTypeAction,
} from "@/app/actions/auth";
import {
  triggerGlobalSync,
  checkSyncStatus,
} from "@/app/actions/sync-enhanced";
import { EmptyLocationsState } from "@/components/locations/empty-state";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { logError } from "@/lib/logger";

interface TerminalLog {
  text: string;
  type:
    | "info"
    | "success"
    | "error"
    | "command"
    | "result"
    | "header"
    | "divider"
    | "stats";
  timestamp?: string;
  id?: string; // For updateable lines
}

interface SyncProgress {
  step:
    | "connecting"
    | "locations"
    | "reviews"
    | "media"
    | "finalizing"
    | "complete";
  locationsCount: number;
  reviewsCount: number;
  mediaCount: number;
  progress: number;
}

// Business types for Step 1 selection
const BUSINESS_TYPES = [
  {
    id: "medical" as const,
    icon: Stethoscope,
    labelKey: "business_type_medical",
    descKey: "business_type_medical_desc",
    color: "bg-blue-500/10 text-blue-500 border-blue-500/30",
  },
  {
    id: "restaurant" as const,
    icon: UtensilsCrossed,
    labelKey: "business_type_restaurant",
    descKey: "business_type_restaurant_desc",
    color: "bg-orange-500/10 text-orange-500 border-orange-500/30",
  },
  {
    id: "retail" as const,
    icon: ShoppingBag,
    labelKey: "business_type_retail",
    descKey: "business_type_retail_desc",
    color: "bg-purple-500/10 text-purple-500 border-purple-500/30",
  },
  {
    id: "services" as const,
    icon: Briefcase,
    labelKey: "business_type_services",
    descKey: "business_type_services_desc",
    color: "bg-slate-500/10 text-slate-400 border-slate-500/30",
  },
  {
    id: "other" as const,
    icon: Store,
    labelKey: "business_type_other",
    descKey: "business_type_other_desc",
    color: "bg-green-500/10 text-green-500 border-green-500/30",
  },
] as const;

type BusinessType = (typeof BUSINESS_TYPES)[number]["id"];

export function OnboardingClient(): React.ReactElement {
  const t = useTranslations("onboarding");
  const router = useRouter();
  const searchParams = useSearchParams();

  // Step 1: Business Type Selection
  const [onboardingStep, setOnboardingStep] = useState<
    "select-type" | "connect-google"
  >("select-type");
  const [selectedBusinessType, setSelectedBusinessType] =
    useState<BusinessType | null>(null);
  const [isSavingType, setIsSavingType] = useState(false);

  // Step 2: Google Connection
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isEmpty, setIsEmpty] = useState(false);
  const [syncProgress, setSyncProgress] = useState<SyncProgress>({
    step: "connecting",
    locationsCount: 0,
    reviewsCount: 0,
    mediaCount: 0,
    progress: 0,
  });
  const [terminalLogs, setTerminalLogs] = useState<TerminalLog[]>([]);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [isContinuing, setIsContinuing] = useState(false);
  const terminalRef = useRef<HTMLDivElement>(null);
  const syncStartedRef = useRef(false);
  const terminalInitializedRef = useRef(false);

  // Initialize terminal logs with translations
  useEffect(() => {
    if (terminalInitializedRef.current) return;
    terminalInitializedRef.current = true;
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
      { text: `⏳ ${t("terminal_waiting")}`, type: "info" },
    ]);
  }, [t]);

  // Add log to terminal
  const addLog = useCallback(
    (text: string, type: TerminalLog["type"] = "info", _id?: string): void => {
      setTerminalLogs((prev) => [...prev, { text, type }]);
    },
    [],
  );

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

      // Smart Polling Configuration
      const POLLING_CONFIG = {
        maxAttempts: 60,
        intervalMs: 2000,
        maxConsecutiveErrors: 3,
        heartbeat: {
          intervalCycles: 4, // Show message every 4 cycles (8 seconds)
          progressIncrement: 2, // Add 2% per heartbeat
          maxHeartbeatProgress: 45, // Don't exceed 45% from heartbeat alone
        },
      };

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
        // Heartbeat state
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
            // Show rotating waiting message
            const message =
              waitingMessages[
                pollingState.waitingMessageIndex % waitingMessages.length
              ];
            log(`     ⏳ ${message}`, "info");
            pollingState.waitingMessageIndex++;

            // Increment heartbeat progress (only if below threshold)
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

          // Use the higher of real progress or heartbeat progress
          const displayProgress = Math.max(
            realProgress,
            pollingState.heartbeatProgress,
          );
          pollingState.lastRealProgress = realProgress;

          // Update progress state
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
            // Show location names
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
              // Add a single progress line with ID for live updates
              setTerminalLogs((prev) => [
                ...prev,
                {
                  text: `     ⏳ ${t("terminal_reviews_count", { count: reviewsCount })}`,
                  type: "stats",
                  id: "reviews-progress",
                },
              ]);
            } else {
              // Update the existing line instead of adding new ones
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

          // Empty state detection: No locations found after sync completed
          // Wait at least 10 attempts (20 seconds) before declaring empty to allow sync to complete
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
            setSyncProgress((prev) => ({
              ...prev,
              step: "finalizing",
              progress: 85,
            }));

            // Update reviews progress line to show completion
            setTerminalLogs((prev) =>
              prev.map((l) =>
                l.id === "reviews-progress"
                  ? {
                      ...l,
                      text: `     ✓ ${t("terminal_reviews_synced_complete", { count: reviewsCount })}`,
                      type: "success",
                    }
                  : l,
              ),
            );

            // Show sync complete stats
            log("", "info");
            log(
              "┌───────────────────────────────────────────────────┐",
              "divider",
            );
            log(
              `│  ✅ ${t("terminal_data_sync_complete").padEnd(44)}│`,
              "success",
            );
            log(
              "├───────────────────────────────────────────────────┤",
              "divider",
            );
            log(
              `│  📍 ${t("step_locations").padEnd(14)} ${String(locationsCount).padStart(3)} ${t("terminal_synced").padEnd(21)}│`,
              "stats",
            );
            log(
              `│  ⭐ ${t("step_reviews").padEnd(14)} ${String(reviewsCount).padStart(3)} ${t("terminal_imported").padEnd(21)}│`,
              "stats",
            );
            if (mediaCount > 0) {
              log(
                `│  📸 ${t("step_media").padEnd(14)} ${String(mediaCount).padStart(3)} ${t("terminal_photos").padEnd(21)}│`,
                "stats",
              );
            }
            if (socialCount > 0) {
              log(
                `│  👥 ${t("terminal_social").padEnd(14)} ${String(socialCount).padStart(3)} ${t("terminal_profiles").padEnd(21)}│`,
                "stats",
              );
            }
            log(
              "└───────────────────────────────────────────────────┘",
              "divider",
            );

            await delay(600);

            // Show AI Setup section
            log("", "info");
            log(
              "┌───────────────────────────────────────────────────┐",
              "divider",
            );
            log(`│  🧬 ${t("terminal_setting_up_ai").padEnd(44)}│`, "info");
            log(
              "└───────────────────────────────────────────────────┘",
              "divider",
            );
            log("", "info");

            await delay(400);
            log(`  ✓ ${t("terminal_business_type_detected")}`, "success");
            await delay(300);
            log(`  ✓ ${t("terminal_voice_configured")}`, "success");
            await delay(300);
            log(`  ✓ ${t("terminal_policies_applied")}`, "success");

            setSyncProgress((prev) => ({ ...prev, progress: 90 }));
            await delay(500);

            // Show FAQ generation
            log("", "info");
            log(`  📚 ${t("terminal_generating_faq")}`, "info");
            await delay(400);
            log(`     ✓ ${t("terminal_faq_created")}`, "success");
            await delay(300);
            log(`     ✓ ${t("terminal_embeddings_generated")}`, "success");

            setSyncProgress((prev) => ({ ...prev, progress: 95 }));
            await delay(400);

            // Show SEO & Signature
            log("", "info");
            log(`  🔍 ${t("terminal_seo_setup")}`, "info");
            await delay(300);
            log(`     ✓ ${t("terminal_keywords_extracted")}`, "success");
            await delay(300);
            log(`     ✓ ${t("terminal_signature_generated")}`, "success");

            await delay(600);
            setSyncProgress((prev) => ({
              ...prev,
              step: "complete",
              progress: 100,
            }));

            // Final success message
            log("", "info");
            log(
              "┌───────────────────────────────────────────────────┐",
              "divider",
            );
            log(`│  🎉 ${t("terminal_setup_complete").padEnd(44)}│`, "success");
            log(
              "└───────────────────────────────────────────────────┘",
              "divider",
            );
            log("", "info");
            log("$ nnh dashboard --launch", "command");
            log("", "info");
            log(`🚀 ${t("terminal_launching_dashboard")}`, "success");

            await completeOnboardingAction();

            await delay(1200);
            window.location.href = "/dashboard";
            return;
          }
        }

        // Note: Waiting messages are now handled by the heartbeat system above
      }

      // Timeout fallback
      log("", "info");
      log(`⚠️  ${t("terminal_sync_timeout")}`, "error");
      log(`   ${t("terminal_continuing_background")}`, "info");
      await completeOnboardingAction();
      window.location.href = "/dashboard";
    },
    [t],
  );

  // Auto-scroll terminal
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [terminalLogs]);

  // Guard: redirect if already onboarded (unless adding new location)
  // Also check for saved business type to skip Step 1
  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    const isAddingLocation = searchParams.get("add") === "true";

    const checkStatus = async (): Promise<void> => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user === null || user === undefined) {
        router.replace("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("onboarding_completed, preferred_business_type")
        .eq("id", user.id)
        .single();

      // Skip redirect if user is adding a new location
      if (
        (profile?.onboarding_completed as boolean | null) === true &&
        !isAddingLocation
      ) {
        router.replace("/dashboard");
        return;
      }

      // If business type already selected, skip to Step 2
      if (
        profile !== null &&
        (profile.preferred_business_type as string | null) !== null &&
        (profile.preferred_business_type as string | null) !== undefined
      ) {
        setSelectedBusinessType(
          profile.preferred_business_type as BusinessType,
        );
        setOnboardingStep("connect-google");
      }

      // Check if returning from OAuth
      const hasCode = Boolean(searchParams.get("code"));
      const isConnectedParam = searchParams.get("connected") === "1";

      const { data: googleAccount } = await supabase
        .from("google_accounts")
        .select("id, status, google_email")
        .eq("profile_id", user.id)
        .limit(1)
        .maybeSingle();

      const hasConnectedAccount = Boolean(
        googleAccount !== null &&
        googleAccount !== undefined &&
        googleAccount.status === "connected",
      );

      if (hasCode || isConnectedParam || hasConnectedAccount) {
        setOnboardingStep("connect-google"); // Ensure we're on Step 2
        setIsConnected(true);
        void startSyncProcess(
          (googleAccount?.google_email ?? "") !== ""
            ? (googleAccount?.google_email ?? "")
            : "your account",
        );
      }
    };

    void checkStatus();
  }, [router, searchParams, startSyncProcess]);

  // Handle disconnect and reconnect with different account
  const handleDisconnect = async (): Promise<void> => {
    if (isDisconnecting) return; // Prevent double-clicks

    setIsDisconnecting(true);
    try {
      addLog("", "info");
      addLog("$ nnh disconnect --provider google", "command");
      addLog(
        `  ${(t("terminal_disconnecting") ?? "") !== "" ? t("terminal_disconnecting") : "Disconnecting Google account..."}`,
        "info",
      );

      await disconnectGoogleAction();

      addLog(
        `  ✓ ${(t("terminal_disconnect_success") ?? "") !== "" ? t("terminal_disconnect_success") : "Disconnected successfully"}`,
        "success",
      );

      // Force full page refresh to clear all cached state and re-run server checks
      // This ensures the dashboard layout re-evaluates the connection status
      window.location.href = "/onboarding";
    } catch (error) {
      logError("Disconnect failed:", error);
      addLog(
        `  ✗ ${(t("terminal_disconnect_error") ?? "") !== "" ? t("terminal_disconnect_error") : "Failed to disconnect. Please try again."}`,
        "error",
      );
      setIsDisconnecting(false);
    }
  };

  // Handle contact support
  const handleContactSupport = (): void => {
    window.open(
      "mailto:support@nnh.ai?subject=Google Business Profile Issue",
      "_blank",
    );
  };

  // Handle continue to dashboard (skip empty state, complete onboarding)
  const handleContinue = async (): Promise<void> => {
    if (isContinuing) return; // Prevent double-clicks

    setIsContinuing(true);
    try {
      addLog("", "info");
      addLog("$ nnh onboarding --complete", "command");
      addLog(
        `  ${(t("terminal_completing") ?? "") !== "" ? t("terminal_completing") : "Completing onboarding..."}`,
        "info",
      );

      await completeOnboardingAction();

      addLog(
        `  ✓ ${(t("terminal_complete_success") ?? "") !== "" ? t("terminal_complete_success") : "Onboarding completed!"}`,
        "success",
      );
      addLog(
        `  ${(t("terminal_redirecting") ?? "") !== "" ? t("terminal_redirecting") : "Redirecting to dashboard..."}`,
        "info",
      );

      setTimeout(() => {
        window.location.href = "/dashboard";
      }, 500);
    } catch (error) {
      logError("Complete onboarding failed:", error);
      addLog(
        `  ✗ ${(t("terminal_complete_error") ?? "") !== "" ? t("terminal_complete_error") : "Failed to complete onboarding. Please try again."}`,
        "error",
      );
      setIsContinuing(false);
    }
  };

  // Handle Business Type Selection (Step 1)
  const handleBusinessTypeSelect = async (
    type: BusinessType,
  ): Promise<void> => {
    setSelectedBusinessType(type);
  };

  const handleContinueToConnect = async (): Promise<void> => {
    if (!selectedBusinessType) return;

    setIsSavingType(true);
    try {
      // Save to database
      const result = await setBusinessTypeAction({
        businessType: selectedBusinessType,
      });

      if (result.success) {
        // Log to terminal
        addLog("", "info");
        addLog("$ nnh config --set business-type", "command");
        addLog(
          `  ✓ ${(t("terminal_business_type_set") ?? "") !== "" ? t("terminal_business_type_set") : `Business type set to: ${selectedBusinessType}`}`,
          "success",
        );

        // Move to Step 2
        setOnboardingStep("connect-google");
      } else {
        addLog(
          `  ✗ ${(result.error ?? "") !== "" ? result.error : "Failed to save business type"}`,
          "error",
        );
      }
    } catch (error) {
      logError("Failed to save business type:", error);
      addLog(`  ✗ Failed to save business type`, "error");
    } finally {
      setIsSavingType(false);
    }
  };

  // Handle Google Connect
  const handleConnectGoogle = async (): Promise<void> => {
    setIsConnecting(true);
    addLog("", "info");
    addLog("$ nnh connect --provider google", "command");
    addLog(`  ${t("terminal_initializing_oauth")}`, "info");

    try {
      const result = await signInWithGoogleAction();
      if (result.success && (result.data?.authUrl ?? "") !== "") {
        addLog(`  ✓ ${t("terminal_redirecting_google")}`, "success");
        setTimeout(() => {
          window.location.href = result.data!.authUrl;
        }, 500);
      } else {
        addLog(
          `  ✗ ${(result.error ?? "") !== "" ? result.error : t("terminal_oauth_failed")}`,
          "error",
        );
        setIsConnecting(false);
      }
    } catch {
      addLog(`  ✗ ${t("terminal_oauth_failed")}`, "error");
      setIsConnecting(false);
    }
  };

  const features = [
    { icon: Zap, text: t("feature_sync") },
    { icon: BarChart3, text: t("feature_ai_reviews") },
    { icon: Shield, text: t("feature_security") },
  ];

  const syncSteps = [
    { id: "connecting", label: t("step_connecting"), icon: Zap },
    { id: "locations", label: t("step_locations"), icon: MapPin },
    { id: "reviews", label: t("step_reviews"), icon: Star },
    { id: "media", label: t("step_media"), icon: ImageIcon },
    { id: "complete", label: t("step_complete"), icon: Check },
  ];

  const getStepStatus = (stepId: string): "complete" | "active" | "pending" => {
    const stepOrder = [
      "connecting",
      "locations",
      "reviews",
      "media",
      "finalizing",
      "complete",
    ];
    const currentIndex = stepOrder.indexOf(syncProgress.step);
    const stepIndex = stepOrder.indexOf(stepId);

    if (stepIndex < currentIndex) return "complete";
    if (stepIndex === currentIndex) return "active";
    return "pending";
  };

  return (
    <div className="h-screen max-h-screen bg-black flex overflow-hidden">
      {/* Left Panel - Instructions */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center p-8 lg:p-16 relative overflow-y-auto">
        {/* Background gradient */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-primary/10 rounded-full blur-[120px]" />
        </div>

        <div className="relative z-10 max-w-md mx-auto lg:mx-0">
          {/* Logo */}
          <div className="flex items-center gap-2.5 mb-12">
            <Image
              src="/nnh-logo.png"
              alt="NNH AI Studio"
              width={32}
              height={32}
              className="w-8 h-8"
            />
            <span className="text-white font-medium text-lg">
              NNH AI Studio
            </span>
          </div>

          {/* Heading - Changes based on step */}
          <AnimatePresence mode="wait">
            {onboardingStep === "select-type" && !isConnected ? (
              <motion.div
                key="step1-heading"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
              >
                <h1 className="text-3xl lg:text-4xl font-semibold text-white tracking-tight mb-4">
                  {t("step1_title") || "What's your business?"}
                </h1>
                <p className="text-zinc-400 text-lg mb-8">
                  {t("step1_subtitle") ||
                    "We'll customize your AI assistant based on your industry."}
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="step2-heading"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
              >
                <h1 className="text-3xl lg:text-4xl font-semibold text-white tracking-tight mb-4">
                  {t("title")}
                </h1>
                <p className="text-zinc-400 text-lg mb-8">{t("subtitle")}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Step 1: Business Type Selection */}
          <AnimatePresence mode="wait">
            {onboardingStep === "select-type" && !isConnected && (
              <motion.div
                key="business-type-selection"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-4 mb-8"
              >
                <div className="grid grid-cols-1 gap-3">
                  {BUSINESS_TYPES.map((type) => {
                    const Icon = type.icon;
                    const isSelected = selectedBusinessType === type.id;

                    return (
                      <motion.div
                        key={type.id}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => void handleBusinessTypeSelect(type.id)}
                        className={cn(
                          "relative cursor-pointer rounded-xl border p-4 transition-all",
                          isSelected
                            ? "border-primary bg-primary/10 shadow-lg shadow-primary/20"
                            : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900",
                        )}
                      >
                        <div className="flex items-center gap-4">
                          <div
                            className={cn(
                              "rounded-lg p-2.5 border",
                              type.color,
                            )}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-medium text-white">
                              {t(type.labelKey) || type.labelKey}
                            </h3>
                            <p className="text-xs text-zinc-500">
                              {t(type.descKey) || type.descKey}
                            </p>
                          </div>
                          {isSelected && (
                            <div className="text-primary">
                              <Check className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Continue Button */}
                <Button
                  onClick={() => void handleContinueToConnect()}
                  disabled={!selectedBusinessType || isSavingType}
                  size="lg"
                  className="w-full bg-white hover:bg-zinc-100 text-black font-medium h-12 text-base mt-6"
                >
                  {isSavingType ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {t("saving") || "Saving..."}
                    </>
                  ) : (
                    <>
                      {t("continue") || "Continue"}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Step 2: Features (show when on connect step and not connected) */}
          <AnimatePresence mode="wait">
            {onboardingStep === "connect-google" && !isConnected && (
              <motion.div
                key="features"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-4 mb-10"
              >
                {features.map((feature, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                      <feature.icon className="w-4 h-4 text-primary" />
                    </div>
                    <span className="text-zinc-300 text-sm">
                      {feature.text}
                    </span>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Sync Progress (show when connected and not empty) */}
          <AnimatePresence>
            {isConnected && !isEmpty && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-10 space-y-6"
              >
                {/* Progress Steps */}
                <div className="flex items-center justify-between mb-6">
                  {syncSteps.map((step, i) => {
                    const status = getStepStatus(step.id);
                    return (
                      <div key={step.id} className="flex flex-col items-center">
                        <motion.div
                          initial={{ scale: 0.8 }}
                          animate={{
                            scale: status === "active" ? 1.1 : 1,
                            backgroundColor:
                              status === "complete"
                                ? "#10b981"
                                : status === "active"
                                  ? "#f97316"
                                  : "#27272a",
                          }}
                          className={cn(
                            "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all",
                            status === "complete" &&
                              "border-emerald-500 bg-emerald-500",
                            status === "active" &&
                              "border-primary bg-primary animate-pulse",
                            status === "pending" &&
                              "border-zinc-700 bg-zinc-900",
                          )}
                        >
                          {status === "complete" ? (
                            <Check className="w-5 h-5 text-white" />
                          ) : (
                            <step.icon
                              className={cn(
                                "w-5 h-5",
                                status === "active"
                                  ? "text-white"
                                  : "text-zinc-500",
                              )}
                            />
                          )}
                        </motion.div>
                        <span
                          className={cn(
                            "text-[10px] mt-1.5 font-medium",
                            status === "active"
                              ? "text-primary"
                              : status === "complete"
                                ? "text-emerald-500"
                                : "text-zinc-600",
                          )}
                        >
                          {step.label}
                        </span>
                        {i < syncSteps.length - 1 && (
                          <div className="hidden" /> // Connector handled separately
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Progress Bar */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-400">{t("sync_progress")}</span>
                    <span className="text-primary font-mono">
                      {syncProgress.progress}%
                    </span>
                  </div>
                  <div className="h-2 bg-zinc-900 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${syncProgress.progress}%` }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                      className="h-full bg-gradient-to-r from-primary to-orange-400 rounded-full"
                    />
                  </div>
                </div>

                {/* Live Stats */}
                <div className="grid grid-cols-3 gap-3">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 }}
                    className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-3 text-center"
                  >
                    <MapPin className="w-4 h-4 text-primary mx-auto mb-1" />
                    <div className="text-xl font-bold text-white">
                      {syncProgress.locationsCount}
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      {t("step_locations")}
                    </div>
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2 }}
                    className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-3 text-center"
                  >
                    <Star className="w-4 h-4 text-yellow-500 mx-auto mb-1" />
                    <div className="text-xl font-bold text-white">
                      {syncProgress.reviewsCount}
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      {t("step_reviews")}
                    </div>
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3 }}
                    className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-3 text-center"
                  >
                    <ImageIcon className="w-4 h-4 text-blue-500 mx-auto mb-1" />
                    <div className="text-xl font-bold text-white">
                      {syncProgress.mediaCount}
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      {t("step_media")}
                    </div>
                  </motion.div>
                </div>

                {/* Status Message */}
                <div className="flex items-center gap-3 text-emerald-500">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                    {syncProgress.step === "complete" ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                  </div>
                  <span className="font-medium text-sm">
                    {syncProgress.step === "complete"
                      ? t("status_all_done")
                      : syncProgress.step === "connecting"
                        ? t("status_connected")
                        : t("status_syncing", {
                            step: t(`step_${syncProgress.step}`),
                          })}
                  </span>
                </div>
              </motion.div>
            )}

            {/* Empty State - No Business Profiles Found */}
            {isEmpty && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-10"
              >
                <EmptyLocationsState
                  hasGoogleAccount={true}
                  onDisconnect={() => void handleDisconnect()}
                  onContactSupport={() => void handleContactSupport()}
                  onContinue={() => void handleContinue()}
                  showContinueOption={true}
                  isDisconnecting={isDisconnecting}
                  isContinuing={isContinuing}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Connect Button - Only show on Step 2 */}
          {onboardingStep === "connect-google" && !isConnected && (
            <Button
              onClick={() => void handleConnectGoogle()}
              isLoading={isConnecting}
              loadingText={t("connecting")}
              size="lg"
              className="w-full sm:w-auto bg-white hover:bg-zinc-100 text-black font-medium px-8 h-12 text-base"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5 mr-2" fill="none">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              {t("connect_with_google")}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          )}

          {/* Security note */}
          <p className="text-xs text-zinc-600 mt-6">
            {t("security_note_line1")}
            <br />
            {t("security_note_line2")}
          </p>
        </div>
      </div>

      {/* Right Panel - Terminal */}
      <div className="hidden lg:flex w-1/2 h-screen max-h-screen bg-zinc-950 border-l border-zinc-800 flex-col overflow-hidden">
        {/* Terminal Header */}
        <div className="flex items-center gap-2 px-4 py-3 bg-zinc-900 border-b border-zinc-800">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500/80" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
            <div className="w-3 h-3 rounded-full bg-green-500/80" />
          </div>
          <span className="text-xs text-zinc-500 font-mono ml-2">
            nnh-ai-studio — bash
          </span>
        </div>

        {/* Terminal Body */}
        <div
          ref={terminalRef}
          className="flex-1 min-h-0 p-4 overflow-y-auto font-mono text-sm scroll-smooth"
        >
          {terminalLogs.map((log, idx) => (
            <div
              key={idx}
              className={cn(
                "leading-relaxed whitespace-pre",
                log.type === "command" && "text-cyan-400 font-semibold",
                log.type === "success" && "text-emerald-400",
                log.type === "error" && "text-red-400",
                log.type === "result" && "text-zinc-400",
                log.type === "info" && "text-zinc-500",
                log.type === "header" && "text-primary",
                log.type === "divider" && "text-zinc-700",
                log.type === "stats" && "text-zinc-300 font-medium",
              )}
            >
              {log.text}
            </div>
          ))}

          {/* Blinking cursor */}
          <div className="flex items-center mt-1">
            <span className="text-primary">$ </span>
            <motion.span
              animate={{ opacity: [1, 0] }}
              transition={{
                duration: 0.8,
                repeat: Infinity,
                repeatType: "reverse",
              }}
              className="w-2 h-5 bg-primary ml-0.5"
            />
          </div>
        </div>
      </div>

      {/* Mobile Terminal */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 h-48 bg-zinc-950 border-t border-zinc-800">
        <div className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border-b border-zinc-800">
          <div className="flex gap-1.5">
            <div className="w-2 h-2 rounded-full bg-red-500/50" />
            <div className="w-2 h-2 rounded-full bg-yellow-500/50" />
            <div className="w-2 h-2 rounded-full bg-green-500/50" />
          </div>
          <span className="text-[10px] text-zinc-600 font-mono ml-2">
            terminal
          </span>
        </div>
        <div className="p-3 overflow-y-auto h-[calc(100%-32px)] font-mono text-xs">
          {terminalLogs.slice(-8).map((log, idx) => (
            <div
              key={idx}
              className={cn(
                "leading-relaxed whitespace-pre",
                log.type === "command" && "text-cyan-400",
                log.type === "success" && "text-emerald-400",
                log.type === "error" && "text-red-400",
                log.type === "result" && "text-zinc-400",
                log.type === "info" && "text-zinc-500",
                log.type === "header" && "text-primary",
                log.type === "divider" && "text-zinc-700",
                log.type === "stats" && "text-zinc-300",
              )}
            >
              {log.text}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
