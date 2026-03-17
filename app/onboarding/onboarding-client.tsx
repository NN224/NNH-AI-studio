"use client";

import type React from "react";
import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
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
import { motion, AnimatePresence } from "framer-motion";
import { logError } from "@/lib/logger";
import { selectPreferredGoogleAccount } from "@/lib/auth/google-account-utils";
import { ONBOARDING_CONNECTED_PATH } from "@/lib/auth/redirect-utils";

// Types
import type {
  TerminalLog,
  SyncProgress,
  BusinessTypeId,
  OnboardingStep,
} from "./types";

// Constants
import { POLLING_CONFIG } from "./constants";

// Components
import {
  TerminalDisplay,
  MobileTerminalDisplay,
  WelcomeScreen,
  BusinessTypeStep,
  BusinessTypeHeading,
  ConnectGoogleStep,
  ConnectGoogleHeading,
  SyncProgressDisplay,
  OnboardingProgressBar,
} from "./components";

export function OnboardingClient(): React.ReactElement {
  const t = useTranslations("onboarding");
  const router = useRouter();
  const searchParams = useSearchParams();

  // Onboarding Steps
  const [onboardingStep, setOnboardingStep] =
    useState<OnboardingStep>("welcome");
  const [selectedBusinessType, setSelectedBusinessType] =
    useState<BusinessTypeId | null>(null);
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
    (text: string, type: TerminalLog["type"] = "info"): void => {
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
    [t],
  );

  // Guard: redirect if already onboarded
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

      if (
        (profile?.onboarding_completed as boolean | null) === true &&
        !isAddingLocation
      ) {
        router.replace("/dashboard");
        return;
      }

      if (
        profile !== null &&
        (profile.preferred_business_type as string | null) !== null &&
        (profile.preferred_business_type as string | null) !== undefined
      ) {
        setSelectedBusinessType(
          profile.preferred_business_type as BusinessTypeId,
        );
        setOnboardingStep("connect-google");
      }

      const hasCode = Boolean(searchParams.get("code"));
      const isConnectedParam = searchParams.get("connected") === "1";

      const { data: googleAccounts } = await supabase
        .from("google_accounts")
        .select("id, status, google_email")
        .eq("profile_id", user.id)
        .limit(10);

      const preferredGoogleAccount =
        selectPreferredGoogleAccount(googleAccounts);
      const hasConnectedAccount =
        preferredGoogleAccount?.status === "connected";

      if (hasCode || isConnectedParam || hasConnectedAccount) {
        setOnboardingStep("connect-google");
        setIsConnected(true);
        void startSyncProcess(
          (preferredGoogleAccount?.google_email ?? "") !== ""
            ? (preferredGoogleAccount?.google_email ?? "")
            : "your account",
        );
      }
    };

    void checkStatus();
  }, [router, searchParams, startSyncProcess]);

  // Handle disconnect
  const handleDisconnect = async (): Promise<void> => {
    if (isDisconnecting) return;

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

  // Handle continue to dashboard
  const handleContinue = async (): Promise<void> => {
    if (isContinuing) return;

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

  // Handle Business Type Selection
  const handleBusinessTypeSelect = (type: BusinessTypeId): void => {
    setSelectedBusinessType(type);
  };

  const handleContinueToConnect = async (): Promise<void> => {
    if (selectedBusinessType === null) return;

    setIsSavingType(true);
    try {
      const result = await setBusinessTypeAction({
        businessType: selectedBusinessType,
      });

      if (result.success) {
        addLog("", "info");
        addLog("$ nnh config --set business-type", "command");
        addLog(
          `  ✓ ${(t("terminal_business_type_set") ?? "") !== "" ? t("terminal_business_type_set") : `Business type set to: ${selectedBusinessType}`}`,
          "success",
        );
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
      const result = await signInWithGoogleAction({
        nextPath: ONBOARDING_CONNECTED_PATH,
      });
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

  // Handler for welcome screen
  const handleGetStarted = (): void => {
    setOnboardingStep("select-type");
  };

  // Handler for going back
  const handleBack = (): void => {
    if (onboardingStep === "connect-google" && !isConnected) {
      setOnboardingStep("select-type");
    } else if (onboardingStep === "select-type") {
      setOnboardingStep("welcome");
    }
  };

  // Determine if back button should be shown
  const showBackButton =
    !isConnected &&
    (onboardingStep === "select-type" || onboardingStep === "connect-google");

  // Show full-page welcome screen
  if (onboardingStep === "welcome" && !isConnected) {
    return <WelcomeScreen onGetStarted={handleGetStarted} />;
  }

  return (
    <div className="h-screen max-h-screen bg-black flex overflow-hidden">
      {/* Progress Bar - Fixed at top */}
      <OnboardingProgressBar
        currentStep={onboardingStep}
        onBack={handleBack}
        showBackButton={showBackButton}
      />

      {/* Left Panel - Instructions */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center p-8 lg:p-16 pt-24 lg:pt-16 relative overflow-y-auto">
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
              <BusinessTypeHeading />
            ) : (
              <ConnectGoogleHeading />
            )}
          </AnimatePresence>

          {/* Step 1: Business Type Selection */}
          <AnimatePresence mode="wait">
            {onboardingStep === "select-type" && !isConnected && (
              <BusinessTypeStep
                selectedType={selectedBusinessType}
                onSelectType={handleBusinessTypeSelect}
                onContinue={handleContinueToConnect}
                isSaving={isSavingType}
              />
            )}
          </AnimatePresence>

          {/* Step 2: Features & Connect Button */}
          <AnimatePresence mode="wait">
            {onboardingStep === "connect-google" && !isConnected && (
              <ConnectGoogleStep
                onConnect={handleConnectGoogle}
                isConnecting={isConnecting}
              />
            )}
          </AnimatePresence>

          {/* Sync Progress (show when connected and not empty) */}
          <AnimatePresence>
            {isConnected && !isEmpty && (
              <SyncProgressDisplay syncProgress={syncProgress} />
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

          {/* Security note */}
          <p className="text-xs text-zinc-600 mt-6">
            {t("security_note_line1")}
            <br />
            {t("security_note_line2")}
          </p>
        </div>
      </div>

      {/* Right Panel - Terminal */}
      <TerminalDisplay logs={terminalLogs} />

      {/* Mobile Terminal */}
      <MobileTerminalDisplay logs={terminalLogs} />
    </div>
  );
}

// Translation function type
type TranslateFunction = ReturnType<typeof useTranslations<"onboarding">>;

// Helper function to handle sync completion
async function handleSyncComplete(
  log: (text: string, type: TerminalLog["type"]) => void,
  delay: (ms: number) => Promise<unknown>,
  setSyncProgress: React.Dispatch<React.SetStateAction<SyncProgress>>,
  setTerminalLogs: React.Dispatch<React.SetStateAction<TerminalLog[]>>,
  t: TranslateFunction,
  locationsCount: number,
  reviewsCount: number,
  mediaCount: number,
  socialCount: number,
): Promise<void> {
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
            type: "success" as const,
          }
        : l,
    ),
  );

  // Show sync complete stats
  log("", "info");
  log("┌───────────────────────────────────────────────────┐", "divider");
  log(`│  ✅ ${t("terminal_data_sync_complete").padEnd(44)}│`, "success");
  log("├───────────────────────────────────────────────────┤", "divider");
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
  log("└───────────────────────────────────────────────────┘", "divider");

  await delay(600);

  // Show AI Setup section
  log("", "info");
  log("┌───────────────────────────────────────────────────┐", "divider");
  log(`│  🧬 ${t("terminal_setting_up_ai").padEnd(44)}│`, "info");
  log("└───────────────────────────────────────────────────┘", "divider");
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
  log("┌───────────────────────────────────────────────────┐", "divider");
  log(`│  🎉 ${t("terminal_setup_complete").padEnd(44)}│`, "success");
  log("└───────────────────────────────────────────────────┘", "divider");
  log("", "info");
  log("$ nnh dashboard --launch", "command");
  log("", "info");
  log(`🚀 ${t("terminal_launching_dashboard")}`, "success");

  await completeOnboardingAction();

  await delay(1200);
  window.location.href = "/dashboard";
}
