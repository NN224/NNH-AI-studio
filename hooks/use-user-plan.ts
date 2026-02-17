/**
 * Hook to get current user's subscription plan and permissions
 * Used to show/hide AI features in the UI
 */
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  canUseAI,
  getPlanConfig,
  getPlanFeatures,
  type PlanId,
  type PlanFeatures,
} from "@/lib/config/subscription-plans";

interface UserPlanState {
  planId: PlanId;
  planName: string;
  features: PlanFeatures;
  canUseAI: boolean;
  isLoading: boolean;
  error: string | null;
}

const DEFAULT_STATE: UserPlanState = {
  planId: "free",
  planName: "Free",
  features: getPlanFeatures("free"),
  canUseAI: false,
  isLoading: true,
  error: null,
};

export function useUserPlan(): UserPlanState {
  const [state, setState] = useState<UserPlanState>(DEFAULT_STATE);

  useEffect(() => {
    async function fetchUserPlan(): Promise<void> {
      try {
        const supabase = createClient();

        // Get current user
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          setState({
            ...DEFAULT_STATE,
            isLoading: false,
            error: "Not authenticated",
          });
          return;
        }

        // Get user's subscription tier from profile
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("subscription_tier")
          .eq("id", user.id)
          .single();

        if (
          profileError !== null ||
          profile === null ||
          profile === undefined
        ) {
          setState({
            ...DEFAULT_STATE,
            isLoading: false,
            error: "Profile not found",
          });
          return;
        }

        const tier = profile.subscription_tier;
        const planId = (
          tier !== undefined && tier !== null && tier !== "" ? tier : "free"
        ) as PlanId;
        const planConfig = getPlanConfig(planId);
        const features = getPlanFeatures(planId);

        setState({
          planId,
          planName: planConfig.name,
          features,
          canUseAI: canUseAI(planId),
          isLoading: false,
          error: null,
        });
      } catch (err) {
        setState({
          ...DEFAULT_STATE,
          isLoading: false,
          error: err instanceof Error ? err.message : "Unknown error",
        });
      }
    }

    void fetchUserPlan();
  }, []);

  return state;
}
