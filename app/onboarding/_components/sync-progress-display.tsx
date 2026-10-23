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
import { Card } from "@/components/ui/card";
import { useTranslations } from "next-intl";
import type { SyncProgress, StepStatus, SyncStepId } from "../types";
import { StatCard } from "./stat-card";
import { StatusMessage } from "./status-message";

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
      <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }}>
        <Card size="compact" className="relative overflow-hidden bg-ui-2/80">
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
                <span className="text-sm text-ui-7">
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
                    isComplete ? "text-emerald-500" : "text-ui-12",
                  )}
                >
                  {syncProgress.progress}%
                </motion.span>
              </div>

              {/* Enhanced progress bar */}
              <div
                className="h-3 bg-ui-3 rounded-full overflow-hidden"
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
                      : "bg-gradient-to-r from-primary via-brand-500 to-primary",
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
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-ui-12/20 to-transparent"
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
                              : "bg-ui-4",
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
                          status === "pending" && "bg-ui-3",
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
                                className="w-4 h-4 text-ui-12"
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
                              <Loader2 className="w-4 h-4 text-ui-12" />
                            </motion.div>
                          ) : (
                            <Icon className="w-4 h-4 text-ui-6" />
                          )}
                        </AnimatePresence>
                      </motion.div>
                      <span
                        className={cn(
                          "text-2xs mt-1.5 font-medium whitespace-nowrap",
                          status === "active" && "text-primary",
                          status === "complete" && "text-emerald-500",
                          status === "pending" && "text-ui-5",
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
        </Card>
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
