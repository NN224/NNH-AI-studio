"use client";

import React from "react";
import { motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { SyncProgress } from "../types";

// Enhanced Status Message Component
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
        "flex items-center gap-3 px-4 py-3 rounded-xl",
        isComplete
          ? "bg-emerald-500/10 border border-emerald-500/20"
          : "bg-ui-2/50 border border-ui-3",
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
          "w-10 h-10 rounded-full flex items-center justify-center",
          isComplete ? "bg-emerald-500/20" : "bg-primary/20",
        )}
      >
        {isComplete ? (
          <Check className="w-5 h-5 text-emerald-500" strokeWidth={3} />
        ) : (
          <Loader2 className="w-5 h-5 text-primary" />
        )}
      </motion.div>
      <div className="flex-1">
        <span
          className={cn(
            "font-semibold text-sm",
            isComplete ? "text-emerald-500" : "text-ui-12",
          )}
        >
          {getMessage()}
        </span>
        {!isComplete && (
          <p className="text-xs text-ui-6 mt-0.5">
            {t("sync_patience_message") ||
              "This usually takes less than a minute"}
          </p>
        )}
      </div>
    </motion.div>
  );
}
