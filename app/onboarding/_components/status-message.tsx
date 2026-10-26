"use client";

import React from "react";
import { motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { SyncProgress } from "../types";

interface StatusMessageProps {
  syncProgress: SyncProgress;
}

export function StatusMessage({
  syncProgress,
}: StatusMessageProps): React.ReactElement {
  const t = useTranslations("onboarding");
  const isComplete = syncProgress.step === "complete";

  const getMessage = (): string => {
    if (isComplete) {
      return t("status_all_done");
    }
    if (syncProgress.step === "connecting") {
      return t("status_connected");
    }
    return t("status_syncing", { step: t(`step_${syncProgress.step}`) });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={cn(
        "flex items-center gap-3 rounded-xl border px-4 py-3",
        isComplete
          ? "border-success-border bg-success-bg/10"
          : "border-border bg-card",
      )}
    >
      <motion.div
        animate={isComplete ? { scale: [1, 1.2, 1] } : { rotate: 360 }}
        transition={
          isComplete
            ? { duration: 0.5 }
            : { duration: 2, repeat: Infinity, ease: "linear" }
        }
        className={cn(
          "flex size-10 items-center justify-center rounded-full",
          isComplete ? "bg-success-bg/20" : "bg-muted",
        )}
      >
        {isComplete ? (
          <Check className="size-5 text-success" strokeWidth={3} />
        ) : (
          <Loader2 className="size-5 text-foreground" />
        )}
      </motion.div>
      <div className="flex-1">
        <span
          className={cn(
            "text-sm font-semibold",
            isComplete ? "text-success" : "text-foreground",
          )}
        >
          {getMessage()}
        </span>
        {!isComplete && (
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("sync_patience_message")}
          </p>
        )}
      </div>
    </motion.div>
  );
}
