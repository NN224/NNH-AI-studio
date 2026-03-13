// app/onboarding/constants.ts
// Constants for onboarding flow

import {
  Stethoscope,
  UtensilsCrossed,
  ShoppingBag,
  Briefcase,
  Store,
} from "lucide-react";
import type { BusinessTypeConfig } from "./types";

export const BUSINESS_TYPES: readonly BusinessTypeConfig[] = [
  {
    id: "medical",
    icon: Stethoscope,
    labelKey: "business_type_medical",
    descKey: "business_type_medical_desc",
    color: "bg-blue-500/10 text-blue-500 border-blue-500/30",
  },
  {
    id: "restaurant",
    icon: UtensilsCrossed,
    labelKey: "business_type_restaurant",
    descKey: "business_type_restaurant_desc",
    color: "bg-orange-500/10 text-orange-500 border-orange-500/30",
  },
  {
    id: "retail",
    icon: ShoppingBag,
    labelKey: "business_type_retail",
    descKey: "business_type_retail_desc",
    color: "bg-purple-500/10 text-purple-500 border-purple-500/30",
  },
  {
    id: "services",
    icon: Briefcase,
    labelKey: "business_type_services",
    descKey: "business_type_services_desc",
    color: "bg-slate-500/10 text-slate-400 border-slate-500/30",
  },
  {
    id: "other",
    icon: Store,
    labelKey: "business_type_other",
    descKey: "business_type_other_desc",
    color: "bg-green-500/10 text-green-500 border-green-500/30",
  },
] as const;

// Polling configuration for sync status checks
export const POLLING_CONFIG = {
  maxAttempts: 60,
  intervalMs: 2000,
  maxConsecutiveErrors: 3,
  heartbeat: {
    intervalCycles: 4, // Show message every 4 cycles (8 seconds)
    progressIncrement: 2, // Add 2% per heartbeat
    maxHeartbeatProgress: 45, // Don't exceed 45% from heartbeat alone
  },
} as const;
