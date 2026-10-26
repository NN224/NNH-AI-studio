"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { ONBOARDING_STEPS } from "../constants";
import type { OnboardingStep } from "../types";

interface OnboardingProgressBarProps {
  currentStep: OnboardingStep;
  onBack?: () => void;
  showBackButton?: boolean;
}

const STEP_LABEL_KEYS: Record<(typeof ONBOARDING_STEPS)[number], string> = {
  "select-type": "progress_business_type",
  "connect-google": "progress_connect",
};

export function OnboardingProgressBar({
  currentStep,
  onBack,
  showBackButton = false,
}: OnboardingProgressBarProps): React.ReactElement {
  const t = useTranslations("onboarding");

  const total = ONBOARDING_STEPS.length;
  const currentIndex = Math.max(
    0,
    ONBOARDING_STEPS.findIndex((step) => step === currentStep),
  );
  const progress = ((currentIndex + 1) / total) * 100;
  const stepText = t("step_indicator", {
    current: String(currentIndex + 1),
    total: String(total),
  });

  return (
    <nav
      className="fixed inset-x-0 top-0 z-40"
      aria-label={t("progress_label")}
    >
      <div
        className="h-1 bg-muted"
        role="progressbar"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={stepText}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="h-full bg-primary"
        />
      </div>

      <div className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="w-24">
            {showBackButton && onBack !== undefined && (
              <Button
                onClick={onBack}
                variant="ghost"
                size="sm"
                className="-ms-2 gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="size-4 rtl:rotate-180" />
                {t("back")}
              </Button>
            )}
          </div>

          <ol className="flex items-center gap-2">
            {ONBOARDING_STEPS.map((step, index) => {
              const isActive = index === currentIndex;
              const isComplete = index < currentIndex;
              return (
                <React.Fragment key={step}>
                  {index > 0 && (
                    <li
                      aria-hidden="true"
                      className={cn(
                        "h-0.5 w-8 transition-colors duration-300",
                        isComplete ? "bg-primary" : "bg-border",
                      )}
                    />
                  )}
                  <li
                    aria-current={isActive ? "step" : undefined}
                    className="flex items-center gap-1.5"
                  >
                    <span
                      className={cn(
                        "flex size-6 items-center justify-center rounded-full text-xs font-semibold transition-colors duration-300",
                        isComplete && "bg-primary text-primary-foreground",
                        isActive && "border border-primary text-primary",
                        !isComplete &&
                          !isActive &&
                          "border border-border text-muted-foreground",
                      )}
                    >
                      {isComplete ? "✓" : index + 1}
                    </span>
                    <span
                      className={cn(
                        "hidden text-xs font-medium sm:block",
                        isActive || isComplete
                          ? "text-foreground"
                          : "text-muted-foreground",
                      )}
                    >
                      {t(STEP_LABEL_KEYS[step])}
                    </span>
                  </li>
                </React.Fragment>
              );
            })}
          </ol>

          <p className="w-24 text-end text-xs text-muted-foreground">
            {stepText}
          </p>
        </div>
      </div>
    </nav>
  );
}
