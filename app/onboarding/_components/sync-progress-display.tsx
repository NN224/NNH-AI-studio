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
      aria-label={t("sync_progress")}
      aria-live="polite"
      className="space-y-8"
    >
      {/* Main Progress Card */}
      <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }}>
        <Card size="compact" className="overflow-hidden">
          <div>
            {/* Progress Bar with percentage */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-muted-foreground">
                  {isComplete ? t("sync_complete_label") : t("sync_progress")}
                </span>
                <motion.span
                  key={syncProgress.progress}
                  initial={{ scale: 1.2, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={cn(
                    "text-2xl font-semibold",
                    isComplete ? "text-success" : "text-foreground",
                  )}
                >
                  {syncProgress.progress}%
                </motion.span>
              </div>

              {/* Enhanced progress bar */}
              <div
                className="h-2 overflow-hidden rounded-full bg-muted"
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
                    "h-full rounded-full",
                    isComplete ? "bg-success" : "bg-primary",
                  )}
                />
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
                      <div className="flex-1 h-0.5 mx-1 -mt-5">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{
                            scaleX: status !== "pending" ? 1 : 0,
                          }}
                          className={cn(
                            "h-full ltr:origin-left rtl:origin-right",
                            status === "complete" || status === "active"
                              ? "bg-success"
                              : "bg-border",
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
                          "flex size-9 items-center justify-center rounded-full transition-colors duration-300",
                          status === "complete" && "bg-success",
                          status === "active" && "bg-primary",
                          status === "pending" && "bg-muted",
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
                                className="size-4 text-primary-foreground"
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
                              <Loader2 className="size-4 text-primary-foreground" />
                            </motion.div>
                          ) : (
                            <Icon className="size-4 text-muted-foreground" />
                          )}
                        </AnimatePresence>
                      </motion.div>
                      <span
                        className={cn(
                          "mt-1.5 whitespace-nowrap text-xs font-medium",
                          status === "active" && "text-foreground",
                          status === "complete" && "text-success",
                          status === "pending" && "text-muted-foreground",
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
          delay={0.1}
        />
        <StatCard
          icon={Star}
          value={syncProgress.reviewsCount}
          label={t("step_reviews")}
          delay={0.2}
        />
        <StatCard
          icon={ImageIcon}
          value={syncProgress.mediaCount}
          label={t("step_media")}
          delay={0.3}
        />
      </div>

      {/* Status Message */}
      <StatusMessage syncProgress={syncProgress} />
    </motion.div>
  );
}
