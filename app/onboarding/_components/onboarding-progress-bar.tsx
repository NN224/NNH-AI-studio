"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { OnboardingStep } from "../types";

interface OnboardingProgressBarProps {
  currentStep: OnboardingStep;
  onBack?: () => void;
  showBackButton?: boolean;
}

const STEPS: OnboardingStep[] = ["welcome", "select-type", "connect-google"];

export function OnboardingProgressBar({
  currentStep,
  onBack,
  showBackButton = false,
}: OnboardingProgressBarProps): React.ReactElement {
  const t = useTranslations("onboarding");

  const currentIndex = STEPS.indexOf(currentStep);
  const progress =
    currentIndex === 0 ? 0 : (currentIndex / (STEPS.length - 1)) * 100;

  const getStepLabel = (step: OnboardingStep): string => {
    switch (step) {
      case "welcome":
        return t("progress_welcome") || "Welcome";
      case "select-type":
        return t("progress_business_type") || "Business Type";
      case "connect-google":
        return t("progress_connect") || "Connect";
      default:
        return "";
    }
  };

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-40"
      aria-label="Onboarding progress"
    >
      {/* Progress bar */}
      <div
        className="h-1 bg-muted"
        role="progressbar"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Step ${currentIndex + 1} of ${STEPS.length}`}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="h-full bg-primary"
        />
      </div>

      {/* Navigation bar */}
      <div className="bg-background border-b border-border">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          {/* Back button */}
          <div className="w-24">
            {showBackButton && onBack !== undefined ? (
              <Button
                onClick={onBack}
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground gap-1.5 -ms-2"
              >
                <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                {t("back") || "Back"}
              </Button>
            ) : (
              <div />
            )}
          </div>

          {/* Step indicators */}
          <div className="flex items-center gap-2">
            {STEPS.map((step, index) => {
              const isActive = index === currentIndex;
              const isComplete = index < currentIndex;

              return (
                <React.Fragment key={step}>
                  {index > 0 && (
                    <div
                      className={cn(
                        "w-8 h-0.5 transition-colors duration-300",
                        isComplete ? "bg-primary" : "bg-border",
                      )}
                    />
                  )}
                  <div className="flex items-center gap-1.5">
                    <motion.div
                      animate={{
                        scale: isActive ? 1 : 0.9,
                        opacity: isActive || isComplete ? 1 : 0.5,
                      }}
                      className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold transition-colors duration-300",
                        isComplete && "bg-primary text-primary-foreground",
                        isActive && "border border-primary text-primary",
                        !isComplete &&
                          !isActive &&
                          "border border-border text-muted-foreground",
                      )}
                    >
                      {isComplete ? "✓" : index + 1}
                    </motion.div>
                    <span
                      className={cn(
                        "text-xs font-medium hidden sm:block transition-colors duration-300",
                        isActive && "text-foreground",
                        isComplete && "text-foreground",
                        !isActive && !isComplete && "text-muted-foreground",
                      )}
                    >
                      {getStepLabel(step)}
                    </span>
                  </div>
                </React.Fragment>
              );
            })}
          </div>

          {/* Placeholder for alignment */}
          <div className="w-24" />
        </div>
      </div>
    </nav>
  );
}
