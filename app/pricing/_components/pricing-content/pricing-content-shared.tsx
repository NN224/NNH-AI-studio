"use client";

import { type BillingInterval } from "@/lib/config/subscription-plans";

export type Translate = (
  key: string,
  values?: Record<string, string | number>,
) => string;

export const MIN_LOCATIONS = 1;

export const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut" as const,
    },
  },
};

// ============================================================================
// Shared card pieces
// ============================================================================
export interface PlanFeature {
  text: string;
  included: boolean;
  highlight?: boolean;
  comingSoon?: boolean;
}

// ============================================================================
// Pro card with interval toggle and locations calculator
// ============================================================================
export interface ProPlanCardProps {
  interval: BillingInterval;
  onIntervalChange: (interval: BillingInterval) => void;
  locations: number;
  onLocationsChange: (locations: number) => void;
  onSubscribe: () => void;
  isLoading: boolean;
  hasPaidPlan?: boolean;
  t: Translate;
  tp: Translate;
}

// ============================================================================
// Comparison table
// ============================================================================
export type CompareCell = string | boolean;
