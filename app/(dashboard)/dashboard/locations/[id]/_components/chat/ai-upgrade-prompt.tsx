"use client";

import { goToPublicPage } from "@/lib/i18n/navigate";
import React from "react";
import { Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconChip } from "@/components/ui/icon-chip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslations } from "next-intl";

type AIUpgradeCode = "UPGRADE_REQUIRED" | "QUOTA_EXCEEDED";

interface AIUpgradePromptProps {
  /** Kept for the caller; the dialog is the only look left. */
  variant?: "dialog";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onUpgrade?: () => void;
  onDismiss?: () => void;
  /** Server error code; QUOTA_EXCEEDED with used/limit shows the monthly quota message */
  code?: AIUpgradeCode;
  used?: number;
  limit?: number;
}

/** Dialog shown when the assistant quota is used up or the plan lacks the feature. */
export function AIUpgradePrompt({
  open,
  onOpenChange,
  onUpgrade,
  onDismiss,
  code = "UPGRADE_REQUIRED",
  used,
  limit,
}: AIUpgradePromptProps): React.JSX.Element {
  const t = useTranslations("billing");
  const tPlan = useTranslations("plan");

  const handleUpgrade = (): void => {
    onUpgrade?.();
    goToPublicPage("/pricing");
  };

  const isQuota =
    code === "QUOTA_EXCEEDED" &&
    typeof used === "number" &&
    typeof limit === "number";
  const title = isQuota
    ? tPlan("quota_exceeded_title")
    : tPlan("upgrade_required_title");
  const description = isQuota
    ? tPlan("quota_exceeded_desc", { used, limit })
    : tPlan("upgrade_required_desc");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <IconChip
            icon={Sparkles}
            tone="brand"
            className="mx-auto mb-4 size-12 rounded-full"
          />
          <DialogTitle className="text-center">{title}</DialogTitle>
          <DialogDescription className="text-center">
            {description}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4 flex flex-col gap-2">
          <Button onClick={handleUpgrade} className="w-full">
            {t("see_plans")}
            <ArrowRight className="size-4 rtl:rotate-180" />
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              onDismiss?.();
              onOpenChange?.(false);
            }}
            className="w-full"
          >
            {t("maybe_later")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
