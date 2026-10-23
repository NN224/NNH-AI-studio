"use client";

import React from "react";
import { motion } from "framer-motion";
import { Check, ArrowRight, Loader2, Sparkles } from "lucide-react";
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
  hidden: { opacity: 0, x: -20 },
  visible: {
    opacity: 1,
    x: 0,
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
        {BUSINESS_TYPES.map((type, _index) => {
          const Icon = type.icon;
          const isSelected = selectedType === type.id;
          const label = t(type.labelKey) || type.labelKey;

          return (
            <motion.div
              key={type.id}
              variants={itemVariants}
              whileHover={{ scale: 1.02, x: 4 }}
              whileTap={{ scale: 0.98 }}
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
              className="relative group focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-black rounded-xl"
            >
              {/* Glow effect for selected item */}
              {isSelected && (
                <motion.div
                  layoutId="selectedGlow"
                  className="absolute -inset-0.5 bg-gradient-to-r from-primary via-brand-500 to-primary rounded-xl opacity-75 blur-sm"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.6 }}
                  transition={{ duration: 0.3 }}
                />
              )}

              <div
                className={cn(
                  "relative cursor-pointer rounded-xl border p-4 transition-all duration-300 overflow-hidden",
                  isSelected
                    ? "border-primary/50 bg-ui-2 shadow-xl"
                    : "border-ui-3 bg-ui-2/50 hover:border-ui-4 hover:bg-ui-2",
                )}
              >
                {/* Subtle shine effect on hover */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-ui-12/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />

                <div className="relative flex items-center gap-4">
                  {/* Icon with enhanced styling */}
                  <motion.div
                    animate={{
                      scale: isSelected ? 1.1 : 1,
                      rotate: isSelected ? [0, -5, 5, 0] : 0,
                    }}
                    transition={{
                      scale: { duration: 0.2 },
                      rotate: { duration: 0.5 },
                    }}
                    className={cn(
                      "rounded-xl p-3 border-2 transition-all duration-300",
                      isSelected
                        ? "border-primary/50 shadow-lg shadow-primary/20"
                        : "border-transparent",
                      type.color,
                    )}
                  >
                    <Icon className="h-6 w-6" />
                  </motion.div>

                  {/* Text content */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-ui-12 text-base truncate">
                      {t(type.labelKey) || type.labelKey}
                    </h3>
                    <p className="text-sm text-ui-6 truncate">
                      {t(type.descKey) || type.descKey}
                    </p>
                  </div>

                  {/* Selection indicator */}
                  <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{
                      scale: isSelected ? 1 : 0,
                      opacity: isSelected ? 1 : 0,
                    }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    className="flex-shrink-0"
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-brand-500 flex items-center justify-center shadow-lg shadow-primary/30">
                      <Check className="h-4 w-4 text-ui-12" strokeWidth={3} />
                    </div>
                  </motion.div>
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
          className={cn(
            "w-full font-semibold h-14 text-base mt-2 transition-all duration-300",
            selectedType !== null
              ? "bg-ui-12 hover:bg-ui-10 text-black shadow-xl shadow-ui-12/10"
              : "bg-ui-3 hover:bg-ui-4 text-ui-7",
          )}
        >
          {isSaving ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              {t("saving") || "Saving..."}
            </>
          ) : (
            <>
              {selectedType !== null && <Sparkles className="w-5 h-5 mr-2" />}
              {t("continue") || "Continue"}
              <ArrowRight className="w-5 h-5 ml-2" />
            </>
          )}
        </Button>
      </motion.div>

      {/* Helper text */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="text-center text-xs text-ui-5"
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
      {/* Step indicator */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="inline-flex items-center gap-2 px-3 py-1.5 bg-ui-2 border border-ui-3 rounded-full text-xs text-ui-6 mb-4"
      >
        <span className="w-5 h-5 rounded-full bg-primary/20 text-primary flex items-center justify-center font-semibold">
          1
        </span>
        <span>{t("step_indicator") || "Step 1 of 2"}</span>
      </motion.div>

      <h1 className="text-3xl lg:text-4xl font-bold text-ui-12 tracking-tight mb-3">
        {t("step1_title") || "What's your business?"}
      </h1>
      <p className="text-ui-7 text-lg">
        {t("step1_subtitle") ||
          "We'll customize your AI assistant based on your industry."}
      </p>
    </motion.div>
  );
}
