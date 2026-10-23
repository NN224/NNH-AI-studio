"use client";

import { useState } from "react";
import {
  completeOnboardingAction,
  signInWithGoogleAction,
  disconnectGoogleAction,
} from "@/app/actions/auth";
import { logError } from "@/lib/logger";
import { ONBOARDING_CONNECTED_PATH } from "@/lib/auth/redirect-utils";
import type { TerminalLog } from "../types";
import type { TranslateFunction } from "./handle-sync-complete";

interface UseOnboardingActionsOptions {
  t: TranslateFunction;
  addLog: (text: string, type?: TerminalLog["type"]) => void;
}

interface UseOnboardingActionsResult {
  isConnecting: boolean;
  handleConnectGoogle: () => Promise<void>;
  isDisconnecting: boolean;
  handleDisconnect: () => Promise<void>;
  handleContactSupport: () => void;
  isContinuing: boolean;
  handleContinue: () => Promise<void>;
}

export function useOnboardingActions({
  t,
  addLog,
}: UseOnboardingActionsOptions): UseOnboardingActionsResult {
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [isContinuing, setIsContinuing] = useState(false);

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

  return {
    isConnecting,
    handleConnectGoogle,
    isDisconnecting,
    handleDisconnect,
    handleContactSupport,
    isContinuing,
    handleContinue,
  };
}
