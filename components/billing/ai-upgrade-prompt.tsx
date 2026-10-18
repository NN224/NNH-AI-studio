"use client";

import React from "react";
import { Sparkles, Lock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export type AIUpgradeVariant = "dialog" | "inline" | "compact";
export type AIUpgradeCode = "UPGRADE_REQUIRED" | "QUOTA_EXCEEDED";

interface AIUpgradePromptProps {
  variant?: AIUpgradeVariant;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onUpgrade?: () => void;
  onDismiss?: () => void;
  /** @deprecated copy is plan-based now; kept for existing callers */
  feature?: string;
  /** Server error code; QUOTA_EXCEEDED with used/limit shows the monthly quota message */
  code?: AIUpgradeCode;
  used?: number;
  limit?: number;
  className?: string;
}

export function AIUpgradePrompt({
  variant = "inline",
  open,
  onOpenChange,
  onUpgrade,
  onDismiss,
  code = "UPGRADE_REQUIRED",
  used,
  limit,
  className,
}: AIUpgradePromptProps): React.JSX.Element | null {
  const router = useRouter();
  const t = useTranslations("billing");
  const tPlan = useTranslations("plan");

  const handleUpgrade = (): void => {
    onUpgrade?.();
    router.push("/pricing");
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

  if (variant === "dialog") {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-purple-500/20 to-indigo-500/20">
              <Sparkles className="h-6 w-6 text-purple-500" />
            </div>
            <DialogTitle className="text-center">{title}</DialogTitle>
            <DialogDescription className="text-center">
              {description}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 mt-4">
            <Button
              onClick={() => void handleUpgrade()}
              className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              {t("see_plans") || "See Plans"}
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                onDismiss?.();
                onOpenChange?.(false);
              }}
              className="w-full"
            >
              {t("maybe_later") || "Maybe Later"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (variant === "inline") {
    return (
      <Alert
        className={cn(
          "border-purple-500/20 bg-gradient-to-r from-purple-500/5 to-indigo-500/5",
          className,
        )}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-500/10">
            <Sparkles className="h-4 w-4 text-purple-500" />
          </div>
          <div className="flex-1 space-y-2">
            <AlertDescription className="text-sm">
              <span className="font-medium text-foreground">{title}</span>
              <span className="text-muted-foreground ml-1">
                — {description}
              </span>
            </AlertDescription>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => void handleUpgrade()}
                className="h-7 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700"
              >
                <Sparkles className="h-3 w-3 mr-1.5" />
                {t("upgrade") || "Upgrade"}
              </Button>
              {onDismiss && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={onDismiss}
                  className="h-7"
                >
                  {t("dismiss") || "Dismiss"}
                </Button>
              )}
            </div>
          </div>
        </div>
      </Alert>
    );
  }

  if (variant === "compact") {
    return (
      <Button
        size="sm"
        variant="outline"
        onClick={() => void handleUpgrade()}
        className={cn(
          "h-7 px-2.5 text-xs border-purple-500/30 bg-purple-500/5 hover:bg-purple-500/10 text-purple-600 dark:text-purple-400",
          className,
        )}
      >
        <Lock className="h-3 w-3 mr-1.5" />
        {tPlan("upgrade_cta")}
      </Button>
    );
  }

  return null;
}
