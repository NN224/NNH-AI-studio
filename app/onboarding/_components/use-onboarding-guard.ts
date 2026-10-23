"use client";

import type { Dispatch, SetStateAction } from "react";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient as createBrowserSupabaseClient } from "@/lib/supabase/client";
import { selectPreferredGoogleAccount } from "@/lib/auth/google-account-utils";
import type { BusinessTypeId, OnboardingStep } from "../types";

interface UseOnboardingGuardOptions {
  setOnboardingStep: Dispatch<SetStateAction<OnboardingStep>>;
  setSelectedBusinessType: Dispatch<SetStateAction<BusinessTypeId | null>>;
  setIsConnected: Dispatch<SetStateAction<boolean>>;
  startSyncProcess: (email: string) => Promise<void>;
}

export function useOnboardingGuard({
  setOnboardingStep,
  setSelectedBusinessType,
  setIsConnected,
  startSyncProcess,
}: UseOnboardingGuardOptions): void {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Guard: redirect if already onboarded
  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    const isAddingLocation = searchParams.get("add") === "true";

    const checkStatus = async (): Promise<void> => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user === null || user === undefined) {
        router.replace("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("onboarding_completed, preferred_business_type")
        .eq("id", user.id)
        .single();

      if (
        (profile?.onboarding_completed as boolean | null) === true &&
        !isAddingLocation
      ) {
        router.replace("/dashboard");
        return;
      }

      if (
        profile !== null &&
        (profile.preferred_business_type as string | null) !== null &&
        (profile.preferred_business_type as string | null) !== undefined
      ) {
        setSelectedBusinessType(
          profile.preferred_business_type as BusinessTypeId,
        );
        setOnboardingStep("connect-google");
      }

      const hasCode = Boolean(searchParams.get("code"));
      const isConnectedParam = searchParams.get("connected") === "1";

      const { data: googleAccounts } = await supabase
        .from("google_accounts")
        .select("id, status, google_email")
        .eq("profile_id", user.id)
        .limit(10);

      const preferredGoogleAccount =
        selectPreferredGoogleAccount(googleAccounts);
      const hasConnectedAccount =
        preferredGoogleAccount?.status === "connected";

      if (hasCode || isConnectedParam || hasConnectedAccount) {
        setOnboardingStep("connect-google");
        setIsConnected(true);
        void startSyncProcess(
          (preferredGoogleAccount?.google_email ?? "") !== ""
            ? (preferredGoogleAccount?.google_email ?? "")
            : "your account",
        );
      }
    };

    void checkStatus();
  }, [router, searchParams, startSyncProcess, setOnboardingStep, setSelectedBusinessType, setIsConnected]);
}
