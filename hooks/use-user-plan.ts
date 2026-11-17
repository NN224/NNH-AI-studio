/**
 * Hook to get current user's subscription plan, quotas and monthly usage
 * Used to show/hide and meter AI features in the UI
 */
"use client";

import { useEffect, useState } from "react";
import { getEntitlementsAction } from "@/app/actions/subscription";
import type { QuotaKey } from "@/app/data/subscription";
import {
  getMaxLocations,
  getPlanConfig,
  type EffectivePlan,
  type PlanFeatures,
  type PlanQuotas,
} from "@/lib/config/subscription-plans";

interface UserPlanState {
  planId: EffectivePlan;
  planName: string;
  features: PlanFeatures;
  quotas: PlanQuotas;
  usage: Record<QuotaKey, number>;
  remaining: Record<QuotaKey, number>;
  maxLocations: number;
  canUseAI: boolean;
  isLoading: boolean;
  error: string | null;
}

const FREE_CONFIG = getPlanConfig("free");

const DEFAULT_STATE: UserPlanState = {
  planId: "free",
  planName: FREE_CONFIG.name,
  features: FREE_CONFIG.features,
  quotas: FREE_CONFIG.quotas,
  usage: {
    aiRepliesPerMonth: 0,
    chatMessagesPerMonth: 0,
    postsPerMonth: 0,
    aiPostWritesPerMonth: 0,
    aiReportsPerMonth: 0,
  },
  remaining: {
    aiRepliesPerMonth: FREE_CONFIG.quotas.aiRepliesPerMonth,
    chatMessagesPerMonth: FREE_CONFIG.quotas.chatMessagesPerMonth,
    postsPerMonth: FREE_CONFIG.quotas.postsPerMonth,
    aiPostWritesPerMonth: FREE_CONFIG.quotas.aiPostWritesPerMonth,
    aiReportsPerMonth: FREE_CONFIG.quotas.aiReportsPerMonth,
  },
  maxLocations: getMaxLocations("free", 0),
  canUseAI: FREE_CONFIG.features.ai,
  isLoading: true,
  error: null,
};

export function useUserPlan(): UserPlanState {
  const [state, setState] = useState<UserPlanState>(DEFAULT_STATE);

  useEffect(() => {
    let cancelled = false;

    async function fetchUserPlan(): Promise<void> {
      try {
        const result = await getEntitlementsAction({});
        if (cancelled) return;

        if (!result.success || result.data === undefined) {
          setState({
            ...DEFAULT_STATE,
            isLoading: false,
            error: result.error ?? "Failed to load plan",
          });
          return;
        }

        const entitlements = result.data;
        setState({
          planId: entitlements.plan,
          planName: getPlanConfig(entitlements.plan).name,
          features: entitlements.features,
          quotas: entitlements.quotas,
          usage: entitlements.usage,
          remaining: entitlements.remaining,
          maxLocations: entitlements.maxLocations,
          canUseAI: entitlements.features.ai,
          isLoading: false,
          error: null,
        });
      } catch (err) {
        if (cancelled) return;
        setState({
          ...DEFAULT_STATE,
          isLoading: false,
          error: err instanceof Error ? err.message : "Unknown error",
        });
      }
    }

    void fetchUserPlan();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
