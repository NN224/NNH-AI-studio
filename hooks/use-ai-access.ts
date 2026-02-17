"use client";

import type React from "react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

interface UseAIAccessOptions {
  onUpgrade?: () => void;
  onError?: (error: Error) => void;
}

interface AIAccessError {
  code: string;
  message: string;
  requiredPlan?: string;
}

export function useAIAccess(options: UseAIAccessOptions = {}): {
  showUpgradeDialog: boolean;
  setShowUpgradeDialog: React.Dispatch<React.SetStateAction<boolean>>;
  lastError: AIAccessError | null;
  handleAIError: (error: unknown) => boolean;
  showUpgradeToast: () => void;
  goToUpgrade: () => void;
  dismissUpgrade: () => void;
} {
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
  const [lastError, setLastError] = useState<AIAccessError | null>(null);
  const router = useRouter();
  const t = useTranslations("billing");

  const handleAIError = useCallback(
    (error: unknown): boolean => {
      const errorString = String(error);
      const isAIAccessError =
        errorString.includes("AI_NOT_AVAILABLE") ||
        errorString.includes("Upgrade to Starter") ||
        errorString.includes("AI features") ||
        (error instanceof Error &&
          "code" in error &&
          (error as AIAccessError).code === "AI_NOT_AVAILABLE");

      if (isAIAccessError) {
        setLastError({
          code: "AI_NOT_AVAILABLE",
          message:
            t("ai_requires_upgrade") ||
            "AI features require a Starter plan or higher.",
          requiredPlan: "starter",
        });
        setShowUpgradeDialog(true);
        return true;
      }

      return false;
    },
    [t],
  );

  const showUpgradeToast = useCallback(() => {
    toast.error(t("upgrade_required") || "Upgrade Required", {
      description:
        t("ai_requires_upgrade") ||
        "AI features require a Starter plan or higher.",
      action: {
        label: t("upgrade") || "Upgrade",
        onClick: () => {
          options.onUpgrade?.();
          router.push("/pricing");
        },
      },
    });
  }, [t, router, options]);

  const goToUpgrade = useCallback(() => {
    options.onUpgrade?.();
    router.push("/pricing");
  }, [router, options]);

  const dismissUpgrade = useCallback(() => {
    setShowUpgradeDialog(false);
    setLastError(null);
  }, []);

  return {
    showUpgradeDialog,
    setShowUpgradeDialog,
    lastError,
    handleAIError,
    showUpgradeToast,
    goToUpgrade,
    dismissUpgrade,
  };
}
