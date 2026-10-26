"use client";

import React from "react";
import { motion } from "framer-motion";
import { Check, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { BusinessTypeId } from "../types";
import { BUSINESS_TYPES } from "../constants";

interface BusinessTypeStepProps {
  selectedType: BusinessTypeId | null;
  onSelectType: (type: BusinessTypeId) => void;
  onContinue: () => Promise<void>;
  isSaving: boolean;
}

// Animation variants for staggered children
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring" as const,
      stiffness: 300,
      damping: 24,
    },
  },
};

export function BusinessTypeStep({
  selectedType,
  onSelectType,
  onContinue,
  isSaving,
}: BusinessTypeStepProps): React.ReactElement {
  const t = useTranslations("onboarding");

  return (
    <motion.div
      key="business-type-selection"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6 mb-8"
    >
      {/* Business Type Grid */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        role="radiogroup"
        aria-label={t("step1_title") || "Select your business type"}
        className="grid grid-cols-1 gap-3"
      >
        {BUSINESS_TYPES.map((type) => {
          const Icon = type.icon;
          const isSelected = selectedType === type.id;
          const label = t(type.labelKey) || type.labelKey;

          return (
            <motion.div
              key={type.id}
              variants={itemVariants}
              onClick={() => onSelectType(type.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectType(type.id);
                }
              }}
              role="radio"
              aria-checked={isSelected}
              aria-label={label}
              tabIndex={0}
              className="rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <div
                className={cn(
                  "flex cursor-pointer items-center gap-4 rounded-xl border bg-card p-4 transition-colors",
                  isSelected
                    ? "border-primary ring-1 ring-primary"
                    : "border-border hover:border-ui-4",
                )}
              >
                <div className="rounded-lg border border-border bg-muted p-3 text-foreground">
                  <Icon className="size-6" aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-semibold text-foreground">
                    {label}
                  </h3>
                  <p className="truncate text-sm text-muted-foreground">
                    {t(type.descKey)}
                  </p>
                </div>

                <div
                  aria-hidden="true"
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity",
                    isSelected ? "opacity-100" : "opacity-0",
                  )}
                >
                  <Check className="size-3.5" strokeWidth={3} />
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Continue Button */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Button
          onClick={() => void onContinue()}
          disabled={selectedType === null || isSaving}
          size="lg"
          className="w-full"
        >
          {isSaving ? (
            <>
              <Loader2 className="me-2 size-5 animate-spin" />
              {t("saving") || "Saving..."}
            </>
          ) : (
            <>
              {t("continue")}
              <ArrowRight className="ms-2 size-5 rtl:rotate-180" />
            </>
          )}
        </Button>
      </motion.div>

      {/* Helper text */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="text-center text-xs text-muted-foreground"
      >
        {t("step1_helper") || "You can change this later in settings"}
      </motion.p>
    </motion.div>
  );
}

// Heading for Step 1
export function BusinessTypeHeading(): React.ReactElement {
  const t = useTranslations("onboarding");

  return (
    <motion.div
      key="step1-heading"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      className="mb-6"
    >
      <h1 className="mb-3 text-3xl font-bold tracking-tight text-foreground lg:text-4xl">
        {t("step1_title")}
      </h1>
      <p className="text-lg text-muted-foreground">
        {t("step1_subtitle") ||
          "We'll customize your AI assistant based on your industry."}
      </p>
    </motion.div>
  );
}
