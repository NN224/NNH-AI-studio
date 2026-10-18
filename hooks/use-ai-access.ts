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

type BillingErrorCode = "UPGRADE_REQUIRED" | "QUOTA_EXCEEDED";

interface AIAccessError {
  code: BillingErrorCode;
  message: string;
  requiredPlan: "pro";
  limit?: number;
  used?: number;
}

// Server actions return { code, limit, used }; API routes return the same
// shape as JSON; thrown errors carry them as properties. Legacy strings are
// kept so an older cached client still shows the upgrade prompt.
function readBillingError(
  error: unknown,
): { code: BillingErrorCode; limit?: number; used?: number } | null {
  if (typeof error === "object" && error !== null && "code" in error) {
    const { code, limit, used } = error as {
      code?: unknown;
      limit?: unknown;
      used?: unknown;
    };
    if (code === "UPGRADE_REQUIRED" || code === "QUOTA_EXCEEDED") {
      return {
        code,
        limit: typeof limit === "number" ? limit : undefined,
        used: typeof used === "number" ? used : undefined,
      };
    }
  }
  const text = String(error);
  if (text.includes("QUOTA_EXCEEDED")) return { code: "QUOTA_EXCEEDED" };
  if (
    text.includes("UPGRADE_REQUIRED") ||
    text.includes("AI_NOT_AVAILABLE") ||
    text.includes("Upgrade to Starter") ||
    text.includes("available on the Pro plan")
  ) {
    return { code: "UPGRADE_REQUIRED" };
  }
  return null;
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
  const tPlan = useTranslations("plan");

  const handleAIError = useCallback(
    (error: unknown): boolean => {
      const billing = readBillingError(error);
      if (billing === null) return false;

      const message =
        billing.code === "QUOTA_EXCEEDED"
          ? tPlan("quota_exceeded_desc", {
              used: billing.used ?? 0,
              limit: billing.limit ?? 0,
            })
          : tPlan("upgrade_required_desc");
      setLastError({ ...billing, message, requiredPlan: "pro" });
      setShowUpgradeDialog(true);
      return true;
    },
    [tPlan],
  );

  const showUpgradeToast = useCallback(() => {
    toast.error(tPlan("upgrade_required_title"), {
      description: tPlan("upgrade_required_desc"),
      action: {
        label: tPlan("upgrade_cta"),
        onClick: () => {
          options.onUpgrade?.();
          router.push("/pricing");
        },
      },
    });
  }, [tPlan, router, options]);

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
