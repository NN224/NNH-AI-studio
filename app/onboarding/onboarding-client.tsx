"use client";

import type React from "react";
import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import { setBusinessTypeAction } from "@/app/actions/auth";
import { EmptyLocationsState } from "@/components/locations/empty-state";
import { logError } from "@/lib/logger";

import type { BusinessTypeId, OnboardingStep } from "./types";
import {
  OnboardingSidePanel,
  WelcomeScreen,
  BusinessTypeStep,
  BusinessTypeHeading,
  ConnectGoogleStep,
  ConnectGoogleHeading,
  SyncProgressDisplay,
  OnboardingProgressBar,
} from "./_components";
import { useOnboardingTerminal } from "./_components/use-onboarding-terminal";
import { useOnboardingSync } from "./_components/use-onboarding-sync";
import { useOnboardingGuard } from "./_components/use-onboarding-guard";
import { useOnboardingActions } from "./_components/use-onboarding-actions";

export function OnboardingClient(): React.ReactElement {
  const t = useTranslations("onboarding");

  // Onboarding Steps
  const [onboardingStep, setOnboardingStep] =
    useState<OnboardingStep>("welcome");
  const [selectedBusinessType, setSelectedBusinessType] =
    useState<BusinessTypeId | null>(null);
  const [isSavingType, setIsSavingType] = useState(false);

  // Step 2: Google Connection
  const [isConnected, setIsConnected] = useState(false);

  // Terminal log feed (initial logs + append helper)
  const { terminalLogs, addLog, setTerminalLogs } = useOnboardingTerminal();

  // Sync process (polling after OAuth return)
  const { syncProgress, isEmpty, startSyncProcess } = useOnboardingSync({
    setTerminalLogs,
  });

  // Connect / disconnect / continue actions
  const {
    isConnecting,
    handleConnectGoogle,
    isDisconnecting,
    handleDisconnect,
    handleContactSupport,
    isContinuing,
    handleContinue,
  } = useOnboardingActions({ t, addLog });

  // Guard: redirect if already onboarded, resume sync on OAuth return
  useOnboardingGuard({
    setOnboardingStep,
    setSelectedBusinessType,
    setIsConnected,
    startSyncProcess,
  });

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
    <div className="min-h-dvh bg-background">
      {/* Progress Bar - Fixed at top */}
      <OnboardingProgressBar
        currentStep={onboardingStep}
        onBack={handleBack}
        showBackButton={showBackButton}
      />

      <div className="grid min-h-dvh pt-16 lg:grid-cols-2">
        {/* Left Panel - Instructions */}
        <div className="flex flex-col justify-center p-6 py-10 lg:p-16">
          <div className="mx-auto w-full max-w-md lg:mx-0">
            {/* Logo */}
            <div className="mb-10 flex items-center gap-2.5">
              <Image
                src="/nnh-logo.png"
                alt="NNH AI Studio"
                width={32}
                height={32}
                className="size-8"
              />
              <span className="text-lg font-medium text-foreground">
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
            <p className="mt-6 text-xs text-muted-foreground">
              {t("security_note_line1")}
              <br />
              {t("security_note_line2")}
            </p>
          </div>
        </div>

        {/* Side panel: what happens next, then sync activity */}
        <OnboardingSidePanel logs={terminalLogs} isConnected={isConnected} />
      </div>
    </div>
  );
}
