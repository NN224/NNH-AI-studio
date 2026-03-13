"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  MapPin,
  Star,
  ImageIcon,
  Loader2,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { SyncProgress, StepStatus, SyncStepId } from "../types";

interface SyncProgressDisplayProps {
  syncProgress: SyncProgress;
}

export function SyncProgressDisplay({
  syncProgress,
}: SyncProgressDisplayProps): React.ReactElement {
  const t = useTranslations("onboarding");

  const syncSteps: Array<{
    id: SyncStepId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "connecting", label: t("step_connecting"), icon: Sparkles },
    { id: "locations", label: t("step_locations"), icon: MapPin },
    { id: "reviews", label: t("step_reviews"), icon: Star },
    { id: "media", label: t("step_media"), icon: ImageIcon },
    { id: "complete", label: t("step_complete"), icon: Check },
  ];

  const getStepStatus = (stepId: SyncStepId): StepStatus => {
    const stepOrder: readonly SyncProgress["step"][] = [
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

  const isComplete = syncProgress.step === "complete";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      role="region"
      aria-label={t("sync_progress") || "Sync Progress"}
      aria-live="polite"
      className="space-y-8"
    >
      {/* Main Progress Card */}
      <motion.div
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        className="relative bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6 overflow-hidden"
      >
        {/* Animated background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <motion.div
            animate={{
              opacity: isComplete ? [0.1, 0.2, 0.1] : [0.05, 0.1, 0.05],
              scale: isComplete ? [1, 1.1, 1] : [1, 1.05, 1],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className={cn(
              "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] rounded-full blur-[80px]",
              isComplete ? "bg-emerald-500" : "bg-primary",
            )}
          />
        </div>

        <div className="relative z-10">
          {/* Progress Bar with percentage */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-zinc-400">
                {isComplete
                  ? t("sync_complete_label") || "Sync Complete"
                  : t("sync_progress")}
              </span>
              <motion.span
                key={syncProgress.progress}
                initial={{ scale: 1.2, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={cn(
                  "text-2xl font-bold",
                  isComplete ? "text-emerald-500" : "text-white",
                )}
              >
                {syncProgress.progress}%
              </motion.span>
            </div>

            {/* Enhanced progress bar */}
            <div
              className="h-3 bg-zinc-800 rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={syncProgress.progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${syncProgress.progress}% ${t("sync_progress") || "progress"}`}
            >
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${syncProgress.progress}%` }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className={cn(
                  "h-full rounded-full relative",
                  isComplete
                    ? "bg-gradient-to-r from-emerald-500 to-emerald-400"
                    : "bg-gradient-to-r from-primary via-orange-500 to-primary",
                )}
              >
                {/* Shimmer effect */}
                {!isComplete && (
                  <motion.div
                    animate={{ x: ["0%", "200%"] }}
                    transition={{
                      duration: 1.5,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                  />
                )}
              </motion.div>
            </div>
          </div>

          {/* Step indicators */}
          <div className="flex items-center justify-between">
            {syncSteps.map((step, index) => {
              const status = getStepStatus(step.id);
              const Icon = step.icon;

              return (
                <React.Fragment key={step.id}>
                  {/* Connector line */}
                  {index > 0 && (
                    <div className="flex-1 h-0.5 mx-1">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{
                          scaleX: status !== "pending" ? 1 : 0,
                        }}
                        className={cn(
                          "h-full origin-left",
                          status === "complete" || status === "active"
                            ? "bg-emerald-500"
                            : "bg-zinc-700",
                        )}
                      />
                    </div>
                  )}

                  {/* Step circle */}
                  <div className="flex flex-col items-center">
                    <motion.div
                      animate={{
                        scale: status === "active" ? [1, 1.1, 1] : 1,
                      }}
                      transition={{
                        duration: 1,
                        repeat: status === "active" ? Infinity : 0,
                      }}
                      className={cn(
                        "w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300",
                        status === "complete" &&
                          "bg-emerald-500 shadow-lg shadow-emerald-500/30",
                        status === "active" &&
                          "bg-primary shadow-lg shadow-primary/30",
                        status === "pending" && "bg-zinc-800",
                      )}
                    >
                      <AnimatePresence mode="wait">
                        {status === "complete" ? (
                          <motion.div
                            key="check"
                            initial={{ scale: 0, rotate: -180 }}
                            animate={{ scale: 1, rotate: 0 }}
                            exit={{ scale: 0 }}
                            transition={{
                              type: "spring" as const,
                              stiffness: 500,
                            }}
                          >
                            <Check
                              className="w-4 h-4 text-white"
                              strokeWidth={3}
                            />
                          </motion.div>
                        ) : status === "active" ? (
                          <motion.div
                            key="active"
                            animate={{ rotate: 360 }}
                            transition={{
                              duration: 2,
                              repeat: Infinity,
                              ease: "linear",
                            }}
                          >
                            <Loader2 className="w-4 h-4 text-white" />
                          </motion.div>
                        ) : (
                          <Icon className="w-4 h-4 text-zinc-500" />
                        )}
                      </AnimatePresence>
                    </motion.div>
                    <span
                      className={cn(
                        "text-[10px] mt-1.5 font-medium whitespace-nowrap",
                        status === "active" && "text-primary",
                        status === "complete" && "text-emerald-500",
                        status === "pending" && "text-zinc-600",
                      )}
                    >
                      {step.label}
                    </span>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </motion.div>

      {/* Live Stats Cards */}
      <div className="grid grid-cols-3 gap-3">
        <StatCard
          icon={MapPin}
          value={syncProgress.locationsCount}
          label={t("step_locations")}
          color="primary"
          delay={0.1}
        />
        <StatCard
          icon={Star}
          value={syncProgress.reviewsCount}
          label={t("step_reviews")}
          color="yellow"
          delay={0.2}
        />
        <StatCard
          icon={ImageIcon}
          value={syncProgress.mediaCount}
          label={t("step_media")}
          color="blue"
          delay={0.3}
        />
      </div>

      {/* Status Message */}
      <StatusMessage syncProgress={syncProgress} />
    </motion.div>
  );
}

// Enhanced Stat Card Component
interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>;
  value: number;
  label: string;
  color: "primary" | "yellow" | "blue";
  delay: number;
}

function StatCard({
  icon: Icon,
  value,
  label,
  color,
  delay,
}: StatCardProps): React.ReactElement {
  const colorClasses = {
    primary: {
      icon: "text-primary",
      bg: "bg-primary/10",
      glow: "shadow-primary/20",
    },
    yellow: {
      icon: "text-yellow-500",
      bg: "bg-yellow-500/10",
      glow: "shadow-yellow-500/20",
    },
    blue: {
      icon: "text-blue-500",
      bg: "bg-blue-500/10",
      glow: "shadow-blue-500/20",
    },
  };

  const colors = colorClasses[color];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      whileHover={{ y: -2 }}
      className={cn(
        "bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 text-center",
        value > 0 && `shadow-lg ${colors.glow}`,
      )}
    >
      <div
        className={cn(
          "w-8 h-8 rounded-lg mx-auto mb-2 flex items-center justify-center",
          colors.bg,
        )}
      >
        <Icon className={cn("w-4 h-4", colors.icon)} />
      </div>
      <motion.div
        key={value}
        initial={{ scale: 1.3 }}
        animate={{ scale: 1 }}
        className="text-2xl font-bold text-white"
      >
        {value}
      </motion.div>
      <div className="text-xs text-zinc-500 mt-0.5">{label}</div>
    </motion.div>
  );
}

// Enhanced Status Message Component
interface StatusMessageProps {
  syncProgress: SyncProgress;
}

function StatusMessage({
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
          : "bg-zinc-900/50 border border-zinc-800",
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
            isComplete ? "text-emerald-500" : "text-white",
          )}
        >
          {getMessage()}
        </span>
        {!isComplete && (
          <p className="text-xs text-zinc-500 mt-0.5">
            {t("sync_patience_message") ||
              "This usually takes less than a minute"}
          </p>
        )}
      </div>
    </motion.div>
  );
}
