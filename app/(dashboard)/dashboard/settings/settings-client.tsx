"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { getGoogleConnectionStatusAction } from "@/app/actions/auth";
import {
  type BillingInterval,
  type PlanId,
  getPlanByStripePriceId,
} from "@/lib/config/subscription-plans";
import { toast } from "sonner";
import { NotificationsTab } from "./_components/notifications-tab";
import { ProfileSection } from "./_components/profile-section";
import { SecuritySection } from "./_components/security-section";
import { BillingSection } from "./_components/billing-section";
import { ConnectedSection } from "./_components/connected-section";
import { DeleteAccountSection } from "./_components/delete-account-section";
import {
  SettingsMobileNav,
  SettingsDesktopSidebar,
  type TabId,
  type NavProfileInfo,
} from "./_components/settings-nav";
import { SettingsSkeleton } from "./_components/settings-skeleton";
import { logError } from "@/lib/logger";

const isTabId = (val: string | null): val is TabId =>
  val === "profile" ||
  val === "security" ||
  val === "notifications" ||
  val === "billing" ||
  val === "connected";

const PLAN_IDS: readonly PlanId[] = ["free", "starter", "pro", "agency"];
const isPlanId = (val: string): val is PlanId =>
  (PLAN_IDS as readonly string[]).includes(val);

export function SettingsClient(): React.JSX.Element {
  const t = useTranslations("settings");
  const searchParams = useSearchParams();

  const [connectionIssue, setConnectionIssue] = useState<
    "expired" | "disconnected" | null
  >(null);
  const errorParam = searchParams.get("error");
  const disconnectError =
    errorParam === "google_disconnected" || connectionIssue === "disconnected";
  const tokenExpiredError =
    errorParam === "token_expired" || connectionIssue === "expired";
  const hasError = disconnectError || tokenExpiredError;

  const requestedTab = searchParams.get("tab");
  const initialTab: TabId = isTabId(requestedTab)
    ? requestedTab
    : hasError
      ? "connected"
      : "profile";

  const [activeTab, setActiveTab] = useState<TabId>(initialTab);
  const [isLoading, setIsLoading] = useState(true);

  const [profile, setProfile] = useState<NavProfileInfo>({
    firstName: "",
    lastName: "",
    email: "",
    avatarUrl: null,
  });

  const tBilling = useTranslations("billing");
  const [subscriptionTier, setSubscriptionTier] = useState<PlanId>("free");
  const [stripeCustomerId, setStripeCustomerId] = useState<string | null>(null);
  const [stripeSubscriptionId, setStripeSubscriptionId] = useState<
    string | null
  >(null);
  const [stripeCurrentPeriodEnd, setStripeCurrentPeriodEnd] =
    useState<Date | null>(null);
  const [paidLocations, setPaidLocations] = useState(0);
  const [billingInterval, setBillingInterval] =
    useState<BillingInterval>("month");
  const [stripeCancelAtPeriodEnd, setStripeCancelAtPeriodEnd] = useState(false);

  const isUserScrollingRef = useRef(false);
  const checkoutToastShownRef = useRef(false);

  useEffect(() => {
    if (
      searchParams.get("checkout") === "success" &&
      !checkoutToastShownRef.current
    ) {
      checkoutToastShownRef.current = true;
      toast.success(tBilling("checkout_success"));
      const url = new URL(window.location.href);
      url.searchParams.delete("checkout");
      window.history.replaceState(null, "", url.toString());
    }
  }, [searchParams, tBilling]);

  useEffect(() => {
    async function loadUserData(): Promise<void> {
      try {
        const supabase = createClient();
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || user === null) {
          logError("[Settings] Auth error:", authError);
          setIsLoading(false);
          return;
        }

        const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select(
            "full_name, avatar_url, subscription_tier, stripe_customer_id, stripe_subscription_id, stripe_price_id, stripe_cancel_at_period_end, stripe_current_period_end, paid_locations",
          )
          .eq("id", user.id)
          .single();

        if (profileError) logError("[Settings] Profile error:", profileError);

        if (profileData) {
          const rec = profileData as Record<string, unknown>;
          const fullName =
            typeof rec.full_name === "string" ? rec.full_name : "";
          const nameParts = fullName.split(" ");
          const tierVal =
            typeof rec.subscription_tier === "string"
              ? rec.subscription_tier
              : "free";

          setProfile({
            firstName: nameParts[0] ?? "",
            lastName: nameParts.slice(1).join(" "),
            email: user.email ?? "",
            avatarUrl:
              typeof rec.avatar_url === "string" ? rec.avatar_url : null,
          });
          setSubscriptionTier(isPlanId(tierVal) ? tierVal : "free");
          setStripeCustomerId(
            typeof rec.stripe_customer_id === "string"
              ? rec.stripe_customer_id
              : null,
          );
          setStripeSubscriptionId(
            typeof rec.stripe_subscription_id === "string"
              ? rec.stripe_subscription_id
              : null,
          );
          const priceId =
            typeof rec.stripe_price_id === "string" ? rec.stripe_price_id : "";
          const resolvedPlan = getPlanByStripePriceId(priceId);
          if (resolvedPlan) {
            setBillingInterval(resolvedPlan.interval);
          }
          setStripeCancelAtPeriodEnd(rec.stripe_cancel_at_period_end === true);
          if (rec.stripe_current_period_end) {
            const parsed = new Date(
              rec.stripe_current_period_end as string | number,
            );
            setStripeCurrentPeriodEnd(
              Number.isNaN(parsed.getTime()) ? null : parsed,
            );
          }
          const locations = Number(rec.paid_locations);
          setPaidLocations(
            Number.isFinite(locations) && locations > 0
              ? Math.floor(locations)
              : 0,
          );
        } else {
          const metaName =
            typeof metadata.full_name === "string" ? metadata.full_name : "";
          const nameParts = metaName.split(" ");
          setProfile({
            firstName:
              typeof metadata.first_name === "string"
                ? metadata.first_name
                : (nameParts[0] ?? ""),
            lastName:
              typeof metadata.last_name === "string"
                ? metadata.last_name
                : nameParts.slice(1).join(" "),
            email: user.email ?? "",
            avatarUrl: null,
          });
        }
      } catch (error) {
        logError("[Settings] Unexpected error loading user data:", error);
      } finally {
        setIsLoading(false);
      }
    }
    void loadUserData();
  }, []);

  useEffect(() => {
    let cancelled = false;
    void getGoogleConnectionStatusAction().then((result) => {
      if (cancelled || !result.success || !result.data) return;
      const status = result.data.status;
      setConnectionIssue(
        status === "expired" || status === "disconnected" ? status : null,
      );
    });
    return (): void => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (isLoading) return;
    const targetTab = isTabId(requestedTab)
      ? requestedTab
      : hasError
        ? "connected"
        : null;
    if (targetTab) {
      setActiveTab(targetTab);
      const timer = setTimeout(() => {
        document
          .getElementById(targetTab)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 200);
      return (): void => clearTimeout(timer);
    }
  }, [isLoading, requestedTab, hasError]);

  useEffect(() => {
    if (isLoading) return;
    const tabIds: TabId[] = [
      "profile",
      "security",
      "notifications",
      "billing",
      "connected",
    ];
    const elements = tabIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        if (isUserScrollingRef.current) return;
        for (const entry of entries) {
          if (entry.isIntersecting && isTabId(entry.target.id)) {
            setActiveTab(entry.target.id);
          }
        }
      },
      { rootMargin: "-20% 0px -65% 0px", threshold: 0 },
    );

    elements.forEach((el) => observer.observe(el));
    return (): void => observer.disconnect();
  }, [isLoading]);

  const handleTabClick = (tabId: TabId): void => {
    setActiveTab(tabId);
    isUserScrollingRef.current = true;
    document
      .getElementById(tabId)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });

    const url = new URL(window.location.href);
    url.searchParams.set("tab", tabId);
    window.history.replaceState(null, "", url.toString());

    setTimeout(() => {
      isUserScrollingRef.current = false;
    }, 600);
  };

  const handleProfileLoaded = useCallback((data: NavProfileInfo): void => {
    setProfile(data);
  }, []);

  if (isLoading) return <SettingsSkeleton />;

  return (
    <div className="min-h-screen flex flex-col bg-zinc-950">
      <header className="h-14 border-b border-white/5 flex items-center px-6 bg-zinc-950/50 backdrop-blur-xl shrink-0 sticky top-0 z-10">
        <h1 className="text-lg font-medium text-white tracking-tight">
          {t("settings_title")}
        </h1>
      </header>

      {(disconnectError || tokenExpiredError) && (
        <div className="px-6 pt-6 pb-2">
          <Alert
            variant="destructive"
            className="border-red-500/50 bg-red-950/20"
          >
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="font-semibold">
              {tokenExpiredError
                ? t("google_token_expired")
                : t("google_disconnected")}
            </AlertTitle>
            <AlertDescription className="mt-2">
              {tokenExpiredError
                ? t("google_token_expired_desc")
                : t("google_disconnected_desc")}
            </AlertDescription>
          </Alert>
        </div>
      )}

      <SettingsMobileNav activeTab={activeTab} onTabChange={handleTabClick} />

      <div className="flex-1 flex flex-col md:flex-row">
        <SettingsDesktopSidebar
          activeTab={activeTab}
          onTabChange={handleTabClick}
          profile={profile}
          subscriptionTier={subscriptionTier}
        />

        <div className="flex-1 bg-zinc-950 p-5 md:p-8 lg:pe-16">
          <div className="max-w-5xl mx-auto space-y-10">
            <ProfileSection onProfileLoaded={handleProfileLoaded} />
            <SecuritySection />
            <section
              id="notifications"
              className="space-y-5 pt-8 border-t border-white/5"
            >
              <NotificationsTab />
            </section>
            <BillingSection
              subscriptionTier={subscriptionTier}
              stripeCustomerId={stripeCustomerId}
              stripeSubscriptionId={stripeSubscriptionId}
              stripeCurrentPeriodEnd={stripeCurrentPeriodEnd}
              paidLocations={paidLocations}
              onPaidLocationsChange={setPaidLocations}
              billingInterval={billingInterval}
              stripeCancelAtPeriodEnd={stripeCancelAtPeriodEnd}
            />
            <ConnectedSection />
            <DeleteAccountSection email={profile.email} />
            <div className="pb-20" />
          </div>
        </div>
      </div>
    </div>
  );
}
