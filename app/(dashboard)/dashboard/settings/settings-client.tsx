"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import {
  User,
  Lock,
  Bell,
  CreditCard,
  Link2,
  Loader2,
  Check,
  Camera,
  X,
  AlertCircle,
  Mail,
  Clock,
  ExternalLink,
  Sparkles,
  Building2,
  Shield,
  Crown,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { cn } from "@/lib/utils";
import { GoogleConnectionCard } from "@/components/settings/google-connection-card";
import { createClient } from "@/lib/supabase/client";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  getNotificationPreferencesAction,
  updateNotificationPreferencesAction,
} from "@/app/actions/notification-preferences";
import { getNotificationSettingsAction } from "@/app/actions/notification-settings";
import { getGoogleConnectionStatusAction } from "@/app/actions/auth";
import {
  createPortalSession,
  updateSubscriptionQuantityAction,
} from "@/app/actions/stripe";
import {
  calculateProPrice,
  getMaxLocations,
  getPlanFeatures,
  normalizePlan,
  type EffectivePlan,
  type PlanFeatures,
  type PlanId,
  type PlanQuotas,
} from "@/lib/config/subscription-plans";
import { useUserPlan } from "@/hooks/use-user-plan";
import { NotificationSettings as OverviewNotificationSettings } from "@/app/(dashboard)/dashboard/locations/[id]/overview/_components/NotificationSettings";
import { logError } from "@/lib/logger";
import { STORAGE_CACHE_CONTROL_SECONDS } from "@/lib/constants";

// Types
interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
}

interface NotificationSettings {
  marketing: boolean;
  security: boolean;
  reviews: boolean;
}

interface NotificationPreferences {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  urgentEnabled: boolean;
  importantEnabled: boolean;
  opportunityEnabled: boolean;
  infoEnabled: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  dailyDigestEnabled: boolean;
}

interface OverviewNotificationSettingsState {
  urgentReviewsEnabled: boolean;
  dailyDigestEnabled: boolean;
  digestTime: string;
  weeklyReportEnabled: boolean;
}

type TabId = "profile" | "security" | "notifications" | "billing" | "connected";

const isTabId = (value: string | null): value is TabId =>
  value === "profile" ||
  value === "security" ||
  value === "notifications" ||
  value === "billing" ||
  value === "connected";

interface NavItem {
  id: TabId;
  labelKey: string;
  icon: React.ElementType;
}

const navItems: NavItem[] = [
  { id: "profile", labelKey: "profile", icon: User },
  { id: "security", labelKey: "security", icon: Lock },
  { id: "notifications", labelKey: "notifications", icon: Bell },
  { id: "billing", labelKey: "billing", icon: CreditCard },
  { id: "connected", labelKey: "connected_accounts", icon: Link2 },
];

const isDefined = <T,>(value: T | null | undefined): value is T =>
  value !== null && value !== undefined;

const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

const toStringValue = (value: unknown): string =>
  typeof value === "string" ? value : "";

const toNullableString = (value: unknown): string | null =>
  typeof value === "string" && value.trim() !== "" ? value : null;

const toDateValue = (value: unknown): Date | null => {
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
};

const PLAN_IDS: readonly PlanId[] = ["free", "starter", "pro", "agency"];

const isPlanId = (value: string): value is PlanId =>
  (PLAN_IDS as readonly string[]).includes(value);

const toNonNegativeInt = (value: unknown): number => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
};

const formatUsd = (cents: number): string => {
  const dollars = cents / 100;
  return `$${Number.isInteger(dollars) ? dollars : dollars.toFixed(2)}`;
};

// Keys in the `pricing_page` namespace; ai/autoSync are resolved per plan below.
const FEATURE_LABEL_KEYS: Partial<Record<keyof PlanFeatures, string>> = {
  autoReply: "feature_auto_reply",
  dailyBrief: "feature_daily_brief",
  aiPosts: "feature_ai_posts",
  semanticSearch: "feature_semantic_search",
  descriptionOptimizer: "feature_description_optimizer",
  apiAccess: "feature_api_access",
  whiteLabel: "feature_white_label",
  prioritySupport: "feature_priority_support",
};

const getFeatureLabelKey = (
  feature: keyof PlanFeatures,
  plan: EffectivePlan,
): string | undefined => {
  if (feature === "ai") {
    return plan === "free" ? "feature_review_analysis" : "feature_unlimited_ai";
  }
  if (feature === "autoSync") {
    return plan === "free" ? "feature_daily_sync" : "feature_hourly_sync";
  }
  return FEATURE_LABEL_KEYS[feature];
};

type MeteredQuota = keyof Pick<
  PlanQuotas,
  "aiRepliesPerMonth" | "chatMessagesPerMonth" | "postsPerMonth"
>;

const METERED_QUOTAS: readonly MeteredQuota[] = [
  "aiRepliesPerMonth",
  "chatMessagesPerMonth",
  "postsPerMonth",
];

// Helper component to reduce cognitive complexity
function AvatarDisplay({
  avatarUrl,
  firstName,
  lastName,
  size = "md",
}: {
  avatarUrl: string | null;
  firstName: string;
  lastName: string;
  size?: "sm" | "md";
}): React.JSX.Element {
  const iconSize = size === "sm" ? "w-5 h-5" : "w-7 h-7";

  if (hasValue(avatarUrl)) {
    return (
      <img
        src={avatarUrl}
        alt="Avatar"
        className="w-full h-full object-cover"
      />
    );
  }

  if (hasValue(firstName)) {
    return (
      <span className={size === "sm" ? "text-sm" : "text-xl"}>
        {firstName.charAt(0)}
        {lastName.charAt(0)}
      </span>
    );
  }

  return <User className={cn(iconSize, "text-zinc-400")} />;
}

export function SettingsClient(): React.JSX.Element {
  const t = useTranslations("settings");
  const tPlan = useTranslations("plan");
  const tPricing = useTranslations("pricing_page");
  const tAgent = useTranslations("agent");
  const tLocations = useTranslations("locations");
  const tCommon = useTranslations("common");
  const { usage, quotas } = useUserPlan();
  const locale = useLocale();
  const isRTL = locale === "ar";
  const searchParams = useSearchParams();

  // The dashboard layout sends people here with a plain URL when their Google
  // connection is expired or missing. A redirect that carries ?error=… makes
  // Next's client router refetch this page forever (tree key mismatch on
  // search params), so the reason is read from the account itself. The old
  // ?error= links keep working for anyone who still has one.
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

  // Default to connected tab if there's an error
  const [activeTab, setActiveTab] = useState<TabId>(initialTab);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Profile state
  const [profile, setProfile] = useState<UserProfile>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    company: "",
  });

  // Password state
  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: "",
  });
  const [passwordError, setPasswordError] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Notifications state (legacy)
  const [notifications, setNotifications] = useState<NotificationSettings>({
    marketing: true,
    security: true,
    reviews: false,
  });

  // Phase 6 Notification Preferences
  const [notificationPrefs, setNotificationPrefs] =
    useState<NotificationPreferences>({
      inAppEnabled: true,
      emailEnabled: true,
      urgentEnabled: true,
      importantEnabled: true,
      opportunityEnabled: true,
      infoEnabled: false,
      quietHoursEnabled: false,
      quietHoursStart: "22:00",
      quietHoursEnd: "08:00",
      dailyDigestEnabled: true,
    });
  const [isSavingNotifications, setIsSavingNotifications] = useState(false);
  const [overviewNotificationSettings, setOverviewNotificationSettings] =
    useState<OverviewNotificationSettingsState>({
      urgentReviewsEnabled: true,
      dailyDigestEnabled: true,
      digestTime: "08:00",
      weeklyReportEnabled: true,
    });

  const contentRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Subscription data from database
  const [subscriptionTier, setSubscriptionTier] = useState<PlanId>("free");
  const [stripeCustomerId, setStripeCustomerId] = useState<string | null>(null);
  const [stripeSubscriptionId, setStripeSubscriptionId] = useState<
    string | null
  >(null);
  const [stripeCurrentPeriodEnd, setStripeCurrentPeriodEnd] =
    useState<Date | null>(null);
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);
  const [paidLocations, setPaidLocations] = useState(0);
  const [isAddLocationOpen, setIsAddLocationOpen] = useState(false);
  const [isAddingLocation, setIsAddingLocation] = useState(false);
  const effectivePlan = normalizePlan(subscriptionTier);

  // Avatar state
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  // Load user data from profiles table
  useEffect(() => {
    async function loadUserData(): Promise<void> {
      try {
        const supabase = createClient();
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (isDefined(authError) || user === null) {
          logError("[Settings] Auth error:", authError);
          setIsLoading(false);
          return;
        }

        const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;

        // Fetch profile from database
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select(
            "full_name, avatar_url, subscription_tier, stripe_customer_id, stripe_subscription_id, stripe_current_period_end, paid_locations",
          )
          .eq("id", user.id)
          .single();

        if (isDefined(profileError)) {
          logError("[Settings] Profile error:", profileError);
        }

        if (isDefined(profileData)) {
          const profileRecord = profileData as Record<string, unknown>;
          const fullName = toStringValue(profileRecord.full_name);
          const nameParts = fullName.split(" ");
          const subscriptionTierValue = toStringValue(
            profileRecord.subscription_tier,
          );
          const normalizedTier = isPlanId(subscriptionTierValue)
            ? subscriptionTierValue
            : "free";

          setProfile({
            firstName: nameParts[0] ?? "",
            lastName: nameParts.slice(1).join(" "),
            email: user.email ?? "",
            phone: toStringValue(metadata.phone),
            company: toStringValue(metadata.company),
          });
          setSubscriptionTier(normalizedTier);
          setAvatarUrl(toNullableString(profileRecord.avatar_url));
          setStripeCustomerId(
            toNullableString(profileRecord.stripe_customer_id),
          );
          setStripeSubscriptionId(
            toNullableString(profileRecord.stripe_subscription_id),
          );
          setStripeCurrentPeriodEnd(
            toDateValue(profileRecord.stripe_current_period_end),
          );
          setPaidLocations(toNonNegativeInt(profileRecord.paid_locations));
        } else {
          // Fallback to user metadata
          const metadataFullName = toStringValue(metadata.full_name);
          const metadataFirstName = toStringValue(metadata.first_name);
          const metadataLastName = toStringValue(metadata.last_name);
          const fallbackParts = metadataFullName.split(" ");
          const fallbackFirstName = fallbackParts[0] ?? "";
          const fallbackLastName = fallbackParts.slice(1).join(" ");

          setProfile({
            firstName: hasValue(metadataFirstName)
              ? metadataFirstName
              : fallbackFirstName,
            lastName: hasValue(metadataLastName)
              ? metadataLastName
              : fallbackLastName,
            email: user.email ?? "",
            phone: toStringValue(metadata.phone),
            company: toStringValue(metadata.company),
          });
        }

        // Load notification preferences from user metadata (legacy)
        const legacyNotifications = metadata.notifications;
        if (isDefined(legacyNotifications)) {
          setNotifications(legacyNotifications as NotificationSettings);
        }

        // Load Phase 6 notification preferences using Server Action
        try {
          const notifResult = await getNotificationPreferencesAction({});
          if (notifResult.success && notifResult.data?.preferences) {
            const prefs = notifResult.data.preferences;
            setNotificationPrefs({
              inAppEnabled: prefs.channels?.inApp ?? true,
              emailEnabled: prefs.channels?.email ?? true,
              urgentEnabled: prefs.priorities?.urgent ?? true,
              importantEnabled: prefs.priorities?.important ?? true,
              opportunityEnabled: prefs.priorities?.opportunity ?? true,
              infoEnabled: prefs.priorities?.info ?? false,
              quietHoursEnabled: prefs.quietHours?.enabled ?? false,
              quietHoursStart: prefs.quietHours?.start ?? "22:00",
              quietHoursEnd: prefs.quietHours?.end ?? "08:00",
              dailyDigestEnabled: prefs.dailyDigest?.enabled ?? true,
            });
          }
        } catch (error) {
          logError("[Settings] Notification preferences error:", error);
          // Notification preferences may not exist yet - continue with defaults
        }

        try {
          const overviewNotifResult = await getNotificationSettingsAction({});
          if (overviewNotifResult.success && overviewNotifResult.data) {
            setOverviewNotificationSettings(overviewNotifResult.data);
          }
        } catch (error) {
          logError("[Settings] Overview notification settings error:", error);
        }
      } catch (error) {
        logError("[Settings] Unexpected error loading user data:", error);
      } finally {
        setIsLoading(false);
      }
    }

    void loadUserData();
  }, []);

  // Auto-scroll to connected accounts section if there's an error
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
    if (!isLoading && hasError) {
      setTimeout(() => {
        const element = document.getElementById("connected");
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 300);
    }
  }, [isLoading, hasError]);

  useEffect(() => {
    if (isTabId(requestedTab)) {
      setActiveTab(requestedTab);
    } else if (hasError) {
      setActiveTab("connected");
    }
  }, [hasError, requestedTab]);

  // Handle tab click with smooth scroll
  const handleTabClick = (tabId: TabId): void => {
    setActiveTab(tabId);
    // Use setTimeout to ensure DOM is ready
    setTimeout(() => {
      const element = document.getElementById(tabId);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 100);
  };

  // Save profile to both auth metadata and profiles table
  const handleSaveProfile = async (): Promise<void> => {
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) throw new Error("Not authenticated");

      const fullName = `${profile.firstName} ${profile.lastName}`.trim();

      // Update profiles table
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: fullName,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (profileError) throw profileError;

      // Also update auth user metadata for phone/company
      const { error: authError } = await supabase.auth.updateUser({
        data: {
          first_name: profile.firstName,
          last_name: profile.lastName,
          full_name: fullName,
          phone: profile.phone,
          company: profile.company,
        },
      });

      if (authError) throw authError;

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      logError("Failed to save profile:", error);
    } finally {
      setIsSaving(false);
    }
  };

  // Upload avatar
  const handleAvatarUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error(t("invalid_file_type"), {
        description: t("upload_image_only"),
      });
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error(t("file_too_large"), { description: t("max_file_size") });
      return;
    }

    setIsUploadingAvatar(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) throw new Error("Not authenticated");

      // Create unique filename
      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}-${Date.now()}.${fileExt}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(fileName, file, {
          upsert: true,
          cacheControl: STORAGE_CACHE_CONTROL_SECONDS,
        });

      if (uploadError) {
        throw uploadError;
      }

      // Get public URL
      const {
        data: { publicUrl },
      } = supabase.storage.from("avatars").getPublicUrl(fileName);

      // Update profile with new avatar URL
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl, updated_at: new Date().toISOString() })
        .eq("id", user.id);

      if (updateError) {
        throw updateError;
      }

      setAvatarUrl(publicUrl);
      toast.success(t("avatar_updated"));
    } catch (error) {
      toast.error(t("upload_failed"), {
        description:
          error instanceof Error ? error.message : t("please_try_again"),
      });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Remove avatar
  const handleRemoveAvatar = async (): Promise<void> => {
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      await supabase
        .from("profiles")
        .update({ avatar_url: null, updated_at: new Date().toISOString() })
        .eq("id", user.id);

      setAvatarUrl(null);
    } catch (error) {
      logError("Failed to remove avatar:", error);
    }
  };

  // Update password
  const handleUpdatePassword = async (): Promise<void> => {
    setPasswordError("");

    if (passwords.new !== passwords.confirm) {
      setPasswordError(t("passwords_dont_match"));
      return;
    }

    if (passwords.new.length < 8) {
      setPasswordError(t("password_min_length"));
      return;
    }

    setIsUpdatingPassword(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: passwords.new,
      });

      if (error) throw error;

      setPasswords({ current: "", new: "", confirm: "" });
      toast.success(t("password_updated"));
    } catch {
      setPasswordError(t("password_update_failed"));
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  // Save notification settings (legacy) - keeping for future use
  const _handleNotificationChange = async (
    key: keyof NotificationSettings,
    value: boolean,
  ): Promise<void> => {
    const newSettings = { ...notifications, [key]: value };
    setNotifications(newSettings);

    try {
      const supabase = createClient();
      await supabase.auth.updateUser({
        data: { notifications: newSettings },
      });
    } catch (error) {
      logError("Failed to save notification settings:", error);
    }
  };

  // Save Phase 6 notification preferences using Server Action
  const handleSaveNotificationPrefs = async (): Promise<void> => {
    setIsSavingNotifications(true);
    try {
      const result = await updateNotificationPreferencesAction({
        inAppEnabled: notificationPrefs.inAppEnabled,
        emailEnabled: notificationPrefs.emailEnabled,
        urgentEnabled: notificationPrefs.urgentEnabled,
        importantEnabled: notificationPrefs.importantEnabled,
        opportunityEnabled: notificationPrefs.opportunityEnabled,
        infoEnabled: notificationPrefs.infoEnabled,
        quietHoursEnabled: notificationPrefs.quietHoursEnabled,
        quietHoursStart: notificationPrefs.quietHoursStart,
        quietHoursEnd: notificationPrefs.quietHoursEnd,
        dailyDigestEnabled: notificationPrefs.dailyDigestEnabled,
      });

      if (result.success) {
        toast.success(t("notification_prefs_saved"));
      } else {
        throw new Error(result.error ?? t("failed_to_save"));
      }
    } catch (error) {
      logError("Failed to save notification preferences:", error);
      toast.error(t("notification_prefs_failed"));
    } finally {
      setIsSavingNotifications(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-zinc-950">
        {/* Header Skeleton */}
        <header className="h-14 border-b border-white/5 flex items-center px-6 bg-zinc-950/50 shrink-0 sticky top-0 z-10">
          <div className="h-6 w-32 bg-zinc-800 rounded animate-pulse" />
        </header>

        <div className="flex-1 flex flex-col md:flex-row">
          {/* Sidebar Skeleton */}
          <aside className="hidden md:block md:w-72 lg:w-80 border-r border-white/5 bg-zinc-900/20 p-5 md:sticky md:top-14 md:h-[calc(100vh-3.5rem)] md:overflow-y-auto">
            {/* User Card Skeleton */}
            <div className="flex items-center gap-3 mb-6 p-3 rounded-xl bg-zinc-900/50 border border-white/5">
              <div className="w-11 h-11 rounded-full bg-zinc-800 animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-24 bg-zinc-800 rounded animate-pulse" />
                <div className="h-3 w-32 bg-zinc-800/50 rounded animate-pulse" />
              </div>
            </div>
            {/* Nav Items Skeleton */}
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-10 bg-zinc-800/30 rounded-lg animate-pulse"
                />
              ))}
            </div>
          </aside>

          {/* Content Skeleton */}
          <div className="flex-1 p-5 md:p-8 lg:pe-16">
            <div className="space-y-6">
              {/* Section Title Skeleton */}
              <div className="space-y-2">
                <div className="h-6 w-24 bg-zinc-800 rounded animate-pulse" />
                <div className="h-4 w-48 bg-zinc-800/50 rounded animate-pulse" />
              </div>
              {/* Form Fields Skeleton */}
              <div className="bg-zinc-900/30 rounded-xl border border-white/5 p-5 space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-zinc-800 animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-24 bg-zinc-800 rounded animate-pulse" />
                    <div className="h-3 w-40 bg-zinc-800/50 rounded animate-pulse" />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="space-y-2">
                    <div className="h-3 w-16 bg-zinc-800/50 rounded animate-pulse" />
                    <div className="h-10 bg-zinc-800/30 rounded-lg animate-pulse" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-zinc-950">
      {/* Header */}
      <header className="h-14 border-b border-white/5 flex items-center px-6 bg-zinc-950/50 backdrop-blur-xl shrink-0 sticky top-0 z-10">
        <h1 className="text-lg font-medium text-white tracking-tight">
          {t("settings_title")}
        </h1>
      </header>

      {/* Error Alerts */}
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

      {/* Mobile Tab Bar */}
      <div className="md:hidden border-b border-white/5 bg-zinc-900/50 sticky top-0 z-10">
        <div className="overflow-x-auto scrollbar-hide">
          <nav className="flex p-2 gap-1 min-w-max">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => handleTabClick(item.id)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-zinc-400 hover:bg-white/5 hover:text-white",
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {t(item.labelKey)}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Content Grid */}
      <div className="flex-1">
        <div className="flex flex-col md:flex-row">
          {/* Left Sidebar (Desktop Only) */}
          <aside className="hidden md:block md:w-72 lg:w-80 border-r border-white/5 bg-zinc-900/20 shrink-0 md:sticky md:top-14 md:h-[calc(100vh-3.5rem)] md:overflow-y-auto">
            <div className="p-5">
              {/* User Card */}
              <div className="flex items-center gap-3 mb-6 p-3 rounded-xl bg-gradient-to-br from-zinc-900 to-zinc-900/50 border border-white/5">
                <div className="relative">
                  <div className="w-11 h-11 rounded-full bg-zinc-800 flex items-center justify-center text-white font-medium border border-white/10 overflow-hidden">
                    <AvatarDisplay
                      avatarUrl={avatarUrl}
                      firstName={profile.firstName}
                      lastName={profile.lastName}
                      size="sm"
                    />
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-zinc-900" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-white font-medium text-sm truncate">
                    {hasValue(profile.firstName) || hasValue(profile.lastName)
                      ? `${profile.firstName} ${profile.lastName}`.trim()
                      : t("user_fallback")}
                  </h3>
                  <p className="text-[11px] text-zinc-500 truncate">
                    {profile.email}
                  </p>
                  <div className="mt-1.5 inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium bg-green-500/10 text-green-400 border border-green-500/20">
                    {tPlan(effectivePlan)}
                  </div>
                </div>
              </div>

              {/* Desktop Navigation */}
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => handleTabClick(item.id)}
                      className={cn(
                        "w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all group text-left",
                        isActive
                          ? "bg-primary/10 text-primary border-l-[3px] border-primary"
                          : "text-zinc-400 hover:bg-white/5 hover:text-white border-l-[3px] border-transparent",
                      )}
                    >
                      <Icon
                        className={cn(
                          "w-4 h-4 mr-3 transition-opacity",
                          isActive
                            ? "opacity-100"
                            : "opacity-70 group-hover:opacity-100",
                        )}
                      />
                      {t(item.labelKey)}
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Right Content Area */}
          <div
            ref={contentRef}
            className="flex-1 bg-zinc-950 p-5 md:p-8 lg:pe-16"
          >
            <div className="max-w-5xl mx-auto space-y-10">
              {/* ═══════════════════════════════════════════════════════════════
                  PROFILE SECTION
              ═══════════════════════════════════════════════════════════════ */}
              <section id="profile" className="space-y-5">
                <div>
                  <h2 className="text-lg font-medium text-white tracking-tight">
                    {t("profile")}
                  </h2>
                  <p className="text-sm text-zinc-500 mt-0.5">
                    {t("profile_desc")}
                  </p>
                </div>

                {/* Avatar Upload */}
                <div className="flex items-center gap-4 p-4 rounded-xl bg-zinc-900/30 border border-white/5">
                  <div className="relative group">
                    <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center text-white font-medium border border-white/10 overflow-hidden">
                      <AvatarDisplay
                        avatarUrl={avatarUrl}
                        firstName={profile.firstName}
                        lastName={profile.lastName}
                        size="md"
                      />
                    </div>
                    {isUploadingAvatar && (
                      <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center">
                        <Loader2 className="w-5 h-5 animate-spin text-white" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-medium text-white mb-1">
                      {t("profile_photo")}
                    </h3>
                    <p className="text-xs text-zinc-500 mb-2">
                      {t("photo_format_hint")}
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={(event) => {
                          void handleAvatarUpload(event);
                        }}
                        className="hidden"
                      />
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploadingAvatar}
                      >
                        <Camera className="w-3.5 h-3.5" />
                        {hasValue(avatarUrl) ? t("change") : t("upload")}
                      </Button>
                      {hasValue(avatarUrl) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            void handleRemoveAvatar();
                          }}
                          className="text-zinc-400 hover:text-red-400 hover:bg-red-500/10"
                        >
                          <X className="w-3.5 h-3.5" />
                          {t("remove")}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
                      {t("first_name")}
                    </label>
                    <input
                      type="text"
                      value={profile.firstName}
                      onChange={(e) =>
                        setProfile({ ...profile, firstName: e.target.value })
                      }
                      placeholder={t("placeholder_first_name")}
                      className="w-full bg-zinc-900 border border-white/10 hover:border-white/20 rounded-lg px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
                      {t("last_name")}
                    </label>
                    <input
                      type="text"
                      value={profile.lastName}
                      onChange={(e) =>
                        setProfile({ ...profile, lastName: e.target.value })
                      }
                      placeholder={t("placeholder_last_name")}
                      className="w-full bg-zinc-900 border border-white/10 hover:border-white/20 rounded-lg px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
                      {t("email_address")}
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        value={profile.email}
                        readOnly
                        disabled
                        className="w-full bg-zinc-900/50 border border-white/5 rounded-lg px-3.5 py-2 text-sm text-zinc-500 cursor-not-allowed pr-10"
                      />
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                        <Lock className="h-3.5 w-3.5 text-zinc-600" />
                      </div>
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-600">
                      {t("email_managed_hint")}
                    </p>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
                      {t("phone_number")}
                    </label>
                    <input
                      type="tel"
                      value={profile.phone}
                      onChange={(e) =>
                        setProfile({ ...profile, phone: e.target.value })
                      }
                      placeholder={t("placeholder_phone")}
                      className="w-full bg-zinc-900 border border-white/10 hover:border-white/20 rounded-lg px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
                      {t("company_business")}
                    </label>
                    <input
                      type="text"
                      value={profile.company}
                      onChange={(e) =>
                        setProfile({ ...profile, company: e.target.value })
                      }
                      placeholder={t("placeholder_company")}
                      className="w-full bg-zinc-900 border border-white/10 hover:border-white/20 rounded-lg px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                    />
                  </div>
                </div>

                <div className="pt-3 flex justify-end border-t border-white/5">
                  <Button
                    onClick={() => {
                      void handleSaveProfile();
                    }}
                    isLoading={isSaving}
                    loadingText={t("saving")}
                    className="shadow-[0_0_15px_rgba(255,107,0,0.3)]"
                  >
                    {saveSuccess ? (
                      <>
                        <Check className="h-4 w-4" />
                        {t("saved")}
                      </>
                    ) : (
                      t("save_changes")
                    )}
                  </Button>
                </div>
              </section>

              {/* ═══════════════════════════════════════════════════════════════
                  SECURITY SECTION
              ═══════════════════════════════════════════════════════════════ */}
              <section
                id="security"
                className="space-y-5 pt-8 border-t border-white/5"
              >
                <div>
                  <h2 className="text-lg font-medium text-white tracking-tight">
                    {t("security")}
                  </h2>
                  <p className="text-sm text-zinc-500 mt-0.5">
                    {t("security_desc")}
                  </p>
                </div>

                <div className="bg-zinc-900/30 rounded-xl border border-white/5 p-5 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
                        {t("new_password")}
                      </label>
                      <input
                        type="password"
                        value={passwords.new}
                        onChange={(e) =>
                          setPasswords({ ...passwords, new: e.target.value })
                        }
                        className="w-full bg-zinc-900 border border-white/10 hover:border-white/20 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
                        {t("confirm_password")}
                      </label>
                      <input
                        type="password"
                        value={passwords.confirm}
                        onChange={(e) =>
                          setPasswords({
                            ...passwords,
                            confirm: e.target.value,
                          })
                        }
                        className="w-full bg-zinc-900 border border-white/10 hover:border-white/20 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                      />
                    </div>
                  </div>

                  {passwordError && (
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                      <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                      <p className="text-sm text-red-400">{passwordError}</p>
                    </div>
                  )}
                </div>

                <div className="pt-3 flex justify-end border-t border-white/5">
                  <Button
                    onClick={() => {
                      void handleUpdatePassword();
                    }}
                    disabled={
                      !hasValue(passwords.new) || !hasValue(passwords.confirm)
                    }
                    isLoading={isUpdatingPassword}
                    loadingText={t("updating")}
                    className="shadow-[0_0_15px_rgba(255,107,0,0.3)]"
                  >
                    {t("update_password")}
                  </Button>
                </div>
              </section>

              {/* ═══════════════════════════════════════════════════════════════
                  NOTIFICATIONS SECTION (Phase 6)
              ═══════════════════════════════════════════════════════════════ */}
              <section
                id="notifications"
                className="space-y-5 pt-8 border-t border-white/5"
              >
                <div>
                  <h2 className="text-lg font-medium text-white tracking-tight">
                    {t("notifications")}
                  </h2>
                  <p className="text-sm text-zinc-500 mt-0.5">
                    {t("notifications_desc")}
                  </p>
                </div>

                {/* Notification Channels */}
                <div className="bg-zinc-900/30 rounded-xl border border-white/5 p-5 space-y-4">
                  <h3 className="text-sm font-medium text-white flex items-center gap-2">
                    <Bell className="w-4 h-4" />
                    {t("notification_channels")}
                  </h3>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/50 border border-white/5">
                    <div>
                      <h4 className="text-sm font-medium text-white">
                        {t("in_app_notifications")}
                      </h4>
                      <p className="text-xs text-zinc-500">
                        {t("in_app_notifications_desc")}
                      </p>
                    </div>
                    <Switch
                      checked={notificationPrefs.inAppEnabled}
                      onCheckedChange={(checked) =>
                        setNotificationPrefs({
                          ...notificationPrefs,
                          inAppEnabled: checked,
                        })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/50 border border-white/5">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-zinc-400" />
                      <div>
                        <h4 className="text-sm font-medium text-white">
                          {t("email_notifications")}
                        </h4>
                        <p className="text-xs text-zinc-500">
                          {t("email_notifications_desc")}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={notificationPrefs.emailEnabled}
                      onCheckedChange={(checked) =>
                        setNotificationPrefs({
                          ...notificationPrefs,
                          emailEnabled: checked,
                        })
                      }
                    />
                  </div>
                </div>

                {/* Priority Settings */}
                <div className="bg-zinc-900/30 rounded-xl border border-white/5 p-5 space-y-4">
                  <h3 className="text-sm font-medium text-white">
                    {t("priority_settings")}
                  </h3>
                  <p className="text-xs text-zinc-500 mb-3">
                    {t("priority_settings_desc")}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-red-950/20 border border-red-500/20">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                        <div>
                          <h4 className="text-sm font-medium text-white">
                            {t("urgent")}
                          </h4>
                          <p className="text-xs text-zinc-500">
                            {t("urgent_desc")}
                          </p>
                        </div>
                      </div>
                      <Switch
                        checked={notificationPrefs.urgentEnabled}
                        onCheckedChange={(checked) =>
                          setNotificationPrefs({
                            ...notificationPrefs,
                            urgentEnabled: checked,
                          })
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-lg bg-yellow-950/20 border border-yellow-500/20">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-yellow-500"></span>
                        <div>
                          <h4 className="text-sm font-medium text-white">
                            {t("important")}
                          </h4>
                          <p className="text-xs text-zinc-500">
                            {t("important_desc")}
                          </p>
                        </div>
                      </div>
                      <Switch
                        checked={notificationPrefs.importantEnabled}
                        onCheckedChange={(checked) =>
                          setNotificationPrefs({
                            ...notificationPrefs,
                            importantEnabled: checked,
                          })
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-lg bg-green-950/20 border border-green-500/20">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-green-500"></span>
                        <div>
                          <h4 className="text-sm font-medium text-white">
                            {t("opportunities")}
                          </h4>
                          <p className="text-xs text-zinc-500">
                            {t("opportunities_desc")}
                          </p>
                        </div>
                      </div>
                      <Switch
                        checked={notificationPrefs.opportunityEnabled}
                        onCheckedChange={(checked) =>
                          setNotificationPrefs({
                            ...notificationPrefs,
                            opportunityEnabled: checked,
                          })
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-lg bg-blue-950/20 border border-blue-500/20">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                        <div>
                          <h4 className="text-sm font-medium text-white">
                            {t("info")}
                          </h4>
                          <p className="text-xs text-zinc-500">
                            {t("info_desc")}
                          </p>
                        </div>
                      </div>
                      <Switch
                        checked={notificationPrefs.infoEnabled}
                        onCheckedChange={(checked) =>
                          setNotificationPrefs({
                            ...notificationPrefs,
                            infoEnabled: checked,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Quiet Hours */}
                <div className="bg-zinc-900/30 rounded-xl border border-white/5 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-zinc-400" />
                      <div>
                        <h3 className="text-sm font-medium text-white">
                          {t("quiet_hours")}
                        </h3>
                        <p className="text-xs text-zinc-500">
                          {t("quiet_hours_desc")}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={notificationPrefs.quietHoursEnabled}
                      onCheckedChange={(checked) =>
                        setNotificationPrefs({
                          ...notificationPrefs,
                          quietHoursEnabled: checked,
                        })
                      }
                    />
                  </div>

                  {notificationPrefs.quietHoursEnabled && (
                    <div
                      className={cn(
                        "flex items-center gap-4 pt-3 mt-3 border-t border-white/5",
                        isRTL && "flex-row-reverse",
                      )}
                    >
                      <div className="flex-1">
                        <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
                          {t("from")}
                        </label>
                        <input
                          type="time"
                          value={notificationPrefs.quietHoursStart}
                          onChange={(e) =>
                            setNotificationPrefs({
                              ...notificationPrefs,
                              quietHoursStart: e.target.value,
                            })
                          }
                          className="w-full bg-zinc-900 border border-white/10 hover:border-white/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary transition-all"
                        />
                      </div>
                      <div className="flex items-center justify-center pt-5">
                        <ArrowRight
                          className={cn(
                            "w-4 h-4 text-zinc-500",
                            isRTL && "rotate-180",
                          )}
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
                          {t("to")}
                        </label>
                        <input
                          type="time"
                          value={notificationPrefs.quietHoursEnd}
                          onChange={(e) =>
                            setNotificationPrefs({
                              ...notificationPrefs,
                              quietHoursEnd: e.target.value,
                            })
                          }
                          className="w-full bg-zinc-900 border border-white/10 hover:border-white/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary transition-all"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Daily Digest */}
                <div className="bg-zinc-900/30 rounded-xl border border-white/5 p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-zinc-400" />
                      <div>
                        <h3 className="text-sm font-medium text-white">
                          {t("daily_digest")}
                        </h3>
                        <p className="text-xs text-zinc-500">
                          {t("daily_digest_desc")}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={notificationPrefs.dailyDigestEnabled}
                      onCheckedChange={(checked) =>
                        setNotificationPrefs({
                          ...notificationPrefs,
                          dailyDigestEnabled: checked,
                        })
                      }
                    />
                  </div>
                </div>

                {/* Save Button */}
                <div className="pt-3 flex justify-end border-t border-white/5">
                  <Button
                    onClick={() => {
                      void handleSaveNotificationPrefs();
                    }}
                    isLoading={isSavingNotifications}
                    loadingText={t("saving")}
                    className="shadow-[0_0_15px_rgba(255,107,0,0.3)]"
                  >
                    {t("save_notification_settings")}
                  </Button>
                </div>
              </section>

              {/* ═══════════════════════════════════════════════════════════════
                  OVERVIEW NOTIFICATIONS SECTION
              ═══════════════════════════════════════════════════════════════ */}
              <section className="space-y-5 pt-8 border-t border-white/5">
                <div>
                  <h2 className="text-lg font-medium text-white tracking-tight">
                    {t("daily_brief_alerts")}
                  </h2>
                  <p className="text-sm text-zinc-500 mt-0.5">
                    {t("daily_brief_alerts_desc")}
                  </p>
                </div>

                <OverviewNotificationSettings
                  initialSettings={overviewNotificationSettings}
                />
              </section>

              {/* ═══════════════════════════════════════════════════════════════
                  BILLING SECTION
              ═══════════════════════════════════════════════════════════════ */}
              <section
                id="billing"
                className="space-y-5 pt-8 border-t border-white/5"
              >
                <div>
                  <h2 className="text-lg font-medium text-white tracking-tight">
                    {t("billing")}
                  </h2>
                  <p className="text-sm text-zinc-500 mt-0.5">
                    {t("billing_desc")}
                  </p>
                </div>

                {/* Current Plan Card */}
                {((): React.JSX.Element => {
                  const isPaid = effectivePlan !== "free";
                  const isPro = effectivePlan === "pro";
                  const planFeatures = getPlanFeatures(subscriptionTier);
                  const hasStripeSubscription = hasValue(stripeSubscriptionId);
                  const stripePeriodEndLabel =
                    stripeCurrentPeriodEnd?.toLocaleDateString() ?? "";
                  const isActive =
                    hasStripeSubscription &&
                    stripeCurrentPeriodEnd !== null &&
                    stripeCurrentPeriodEnd > new Date();
                  const locationsAllowed = getMaxLocations(
                    subscriptionTier,
                    paidLocations,
                  );
                  // Legacy subscriptions (paid_locations = 0) are on old prices;
                  // changing their quantity there would bill the wrong amount.
                  const isPerLocationBilling =
                    isPro && paidLocations > 0 && hasStripeSubscription;
                  const monthlyTotalCents = isPerLocationBilling
                    ? calculateProPrice(paidLocations, "month")
                    : 0;
                  const nextMonthlyTotalCents = calculateProPrice(
                    paidLocations + 1,
                    "month",
                  );
                  const enabledFeatures = (
                    Object.keys(planFeatures) as (keyof PlanFeatures)[]
                  ).filter((feature) => planFeatures[feature]);

                  const handleOpenBillingPortal = async (): Promise<void> => {
                    setIsOpeningPortal(true);
                    try {
                      const result = await createPortalSession({});
                      if (result.success && hasValue(result.data?.url)) {
                        window.location.href = result.data.url;
                      } else {
                        toast.error(t("billing_portal_error"));
                      }
                    } catch {
                      toast.error(t("billing_portal_error"));
                    } finally {
                      setIsOpeningPortal(false);
                    }
                  };

                  const handleConfirmAddLocation = async (): Promise<void> => {
                    setIsAddingLocation(true);
                    try {
                      const result = await updateSubscriptionQuantityAction({
                        quantity: paidLocations + 1,
                      });
                      if (result.success && result.data !== undefined) {
                        setPaidLocations(result.data.quantity);
                        setIsAddLocationOpen(false);
                      } else {
                        toast.error(
                          result.error ?? tCommon("something_went_wrong"),
                        );
                      }
                    } catch {
                      toast.error(tCommon("something_went_wrong"));
                    } finally {
                      setIsAddingLocation(false);
                    }
                  };

                  const planStyles: Record<
                    EffectivePlan,
                    { icon: React.JSX.Element; card: string; iconBg: string }
                  > = {
                    free: {
                      icon: <Shield className="w-6 h-6" />,
                      card: "from-zinc-700/20 to-zinc-800/10 border-zinc-600/30",
                      iconBg: "bg-zinc-700/20 text-zinc-400",
                    },
                    pro: {
                      icon: <Sparkles className="w-6 h-6" />,
                      card: "from-primary/20 to-primary/10 border-primary/30",
                      iconBg: "bg-primary/20 text-primary",
                    },
                    agency: {
                      icon: <Building2 className="w-6 h-6" />,
                      card: "from-purple-500/20 to-purple-600/10 border-purple-500/30",
                      iconBg: "bg-purple-500/20 text-purple-400",
                    },
                  };
                  const planStyle = planStyles[effectivePlan];

                  return (
                    <div
                      className={cn(
                        "bg-gradient-to-br rounded-xl border p-6 relative overflow-hidden",
                        planStyle.card,
                      )}
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                        <div className="flex items-start gap-4">
                          {/* Plan Icon */}
                          <div
                            className={cn(
                              "w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0",
                              planStyle.iconBg,
                            )}
                          >
                            {planStyle.icon}
                          </div>

                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs font-semibold text-zinc-400 tracking-wider uppercase">
                                {t("current_plan")}
                              </span>
                              {isActive && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-500/10 text-green-400 border border-green-500/20">
                                  {t("billing_active")}
                                </span>
                              )}
                            </div>
                            <h3 className="text-2xl font-semibold text-white flex items-center gap-2">
                              {tPlan(effectivePlan)}
                              {isPro && (
                                <Crown className="w-5 h-5 text-primary" />
                              )}
                            </h3>
                            <p className="text-sm text-zinc-400 mt-1">
                              {tPricing(`${effectivePlan}_desc`)}
                            </p>

                            {/* Locations + Price */}
                            {isPaid && (
                              <p className="text-sm text-zinc-300 mt-3">
                                {t("billing_feature_locations", {
                                  count:
                                    locationsAllowed === Infinity
                                      ? "∞"
                                      : locationsAllowed,
                                })}
                              </p>
                            )}
                            {monthlyTotalCents > 0 && (
                              <div className="mt-1">
                                <span className="text-2xl font-bold text-white">
                                  {formatUsd(monthlyTotalCents)}
                                </span>
                                <span className="text-zinc-400 text-sm">
                                  /{t("billing_month")}
                                </span>
                              </div>
                            )}

                            {/* Renewal Date */}
                            {isActive && (
                              <p className="text-xs text-zinc-500 mt-2 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {t("billing_renews")} {stripePeriodEndLabel}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-col gap-2 min-w-[160px]">
                          {isPaid && hasValue(stripeCustomerId) ? (
                            <Button
                              onClick={() => {
                                void handleOpenBillingPortal();
                              }}
                              isLoading={isOpeningPortal}
                              loadingText={t("loading")}
                              variant="outline"
                              className="w-full"
                            >
                              <ExternalLink className="w-4 h-4 mr-2" />
                              {t("billing_manage")}
                            </Button>
                          ) : !isPaid ? (
                            <Button
                              asChild
                              className="w-full shadow-[0_0_15px_rgba(255,107,0,0.3)]"
                            >
                              <Link href="/pricing">
                                <Sparkles className="w-4 h-4 mr-2" />
                                {tPlan("upgrade_cta")}
                              </Link>
                            </Button>
                          ) : null}
                          {/* Paid plans granted by hand (no Stripe customer) get neither
                              the billing portal nor an upgrade offer for the plan they have. */}

                          {isPerLocationBilling && (
                            <Button
                              variant="outline"
                              className="w-full"
                              onClick={() => setIsAddLocationOpen(true)}
                            >
                              {tLocations("add_location")}
                            </Button>
                          )}

                          <Button
                            asChild
                            variant="ghost"
                            className="w-full text-zinc-400"
                          >
                            <Link href="/pricing">
                              {t("billing_view_plans")}
                            </Link>
                          </Button>
                        </div>
                      </div>

                      {/* Plan Features */}
                      <div className="mt-6 pt-6 border-t border-white/5">
                        <h4 className="text-xs font-semibold text-zinc-400 tracking-wider uppercase mb-3">
                          {t("billing_your_features")}
                        </h4>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                          {enabledFeatures.map((feature) => {
                            const labelKey = getFeatureLabelKey(
                              feature,
                              effectivePlan,
                            );
                            if (labelKey === undefined) return null;
                            return (
                              <div
                                key={feature}
                                className="flex items-center gap-2 text-sm text-zinc-300"
                              >
                                <Check className="w-4 h-4 text-green-400" />
                                {tPricing(labelKey)}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Free Plan Usage + Upgrade Prompt */}
                      {!isPaid && (
                        <div className="mt-6 pt-6 border-t border-white/5 space-y-4">
                          <div className="grid gap-2 md:grid-cols-3">
                            {METERED_QUOTAS.map((quota) => {
                              const label =
                                quota === "aiRepliesPerMonth"
                                  ? tPricing("compare_ai_replies")
                                  : quota === "chatMessagesPerMonth"
                                    ? tAgent("tab_assistant")
                                    : tAgent("tab_posts");
                              const limit = quotas[quota];
                              return (
                                <div
                                  key={quota}
                                  className="rounded-lg border border-white/5 bg-zinc-900/40 p-3"
                                >
                                  <p className="text-sm text-zinc-300">
                                    {label}
                                  </p>
                                  <p className="text-xs text-zinc-500 mt-0.5">
                                    {Number.isFinite(limit)
                                      ? tPlan("usage_meter", {
                                          used: usage[quota],
                                          limit,
                                        })
                                      : tPlan("usage_unlimited")}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                          <div className="flex items-start gap-3 p-4 bg-primary/5 rounded-lg border border-primary/20">
                            <Sparkles className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                            <div className="flex-1">
                              <h4 className="text-sm font-medium text-white mb-1">
                                {t("billing_unlock_title")}
                              </h4>
                              <p className="text-xs text-zinc-400">
                                {tPlan("upgrade_required_desc")}
                              </p>
                              <Link
                                href="/pricing"
                                className="inline-flex items-center gap-1 text-xs font-medium text-primary mt-2 hover:underline"
                              >
                                {tPlan("upgrade_cta")}
                                <ArrowRight className="w-3 h-3" />
                              </Link>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Add Location Confirmation */}
                      <AlertDialog
                        open={isAddLocationOpen}
                        onOpenChange={(open) => {
                          if (!isAddingLocation) setIsAddLocationOpen(open);
                        }}
                      >
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              {tLocations("add_location")}
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              {t("billing_feature_locations", {
                                count: paidLocations + 1,
                              })}
                              {" · "}
                              {tPlan("calculator_total", {
                                interval: t("billing_month"),
                              })}
                              {": "}
                              {formatUsd(nextMonthlyTotalCents)}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel disabled={isAddingLocation}>
                              {t("cancel")}
                            </AlertDialogCancel>
                            <AlertDialogAction
                              disabled={isAddingLocation}
                              onClick={(event) => {
                                event.preventDefault();
                                void handleConfirmAddLocation();
                              }}
                            >
                              {isAddingLocation ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                tLocations("add_location")
                              )}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  );
                })()}
              </section>

              {/* ═══════════════════════════════════════════════════════════════
                  CONNECTED ACCOUNTS SECTION
              ═══════════════════════════════════════════════════════════════ */}
              <section
                id="connected"
                className="space-y-5 pt-8 border-t border-white/5"
              >
                <div>
                  <h2 className="text-lg font-medium text-white tracking-tight">
                    {t("connected_accounts")}
                  </h2>
                  <p className="text-sm text-zinc-500 mt-0.5">
                    {t("connected_accounts_desc")}
                  </p>
                </div>

                <GoogleConnectionCard />
              </section>

              {/* Bottom Spacer */}
              <div className="pb-20" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
