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
} from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { GoogleConnectionCard } from "@/components/settings/google-connection-card";
import { createClient } from "@/lib/supabase/client";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  getNotificationPreferencesAction,
  updateNotificationPreferencesAction,
} from "@/app/actions/notification-preferences";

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

type TabId = "profile" | "security" | "notifications" | "billing" | "connected";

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

export function SettingsClient() {
  const t = useTranslations("settings");
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabId>("connected"); // Default to connected tab if error
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Check for errors from URL
  const disconnectError = searchParams.get("error") === "google_disconnected";
  const tokenExpiredError = searchParams.get("error") === "token_expired";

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

  const contentRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Subscription tier from database
  const [subscriptionTier, setSubscriptionTier] = useState<string>("free");

  // Avatar state
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  // Load user data from profiles table
  useEffect(() => {
    async function loadUserData() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        // Fetch profile from database
        const { data: profileData } = await supabase
          .from("profiles")
          .select("full_name, avatar_url, subscription_tier")
          .eq("id", user.id)
          .single();

        if (profileData) {
          const nameParts = (profileData.full_name || "").split(" ");
          setProfile({
            firstName: nameParts[0] || "",
            lastName: nameParts.slice(1).join(" ") || "",
            email: user.email || "",
            phone: user.user_metadata?.phone || "",
            company: user.user_metadata?.company || "",
          });
          setSubscriptionTier(profileData.subscription_tier || "free");
          setAvatarUrl(profileData.avatar_url);
        } else {
          // Fallback to user metadata
          const metadata = user.user_metadata || {};
          setProfile({
            firstName:
              metadata.first_name || metadata.full_name?.split(" ")[0] || "",
            lastName:
              metadata.last_name ||
              metadata.full_name?.split(" ").slice(1).join(" ") ||
              "",
            email: user.email || "",
            phone: metadata.phone || "",
            company: metadata.company || "",
          });
        }

        // Load notification preferences from user metadata (legacy)
        if (user.user_metadata?.notifications) {
          setNotifications(user.user_metadata.notifications);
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
        } catch {
          // Notification preferences may not exist yet
        }
      }
      setIsLoading(false);
    }

    loadUserData();
  }, []);

  // Handle tab click with smooth scroll
  const handleTabClick = (tabId: TabId) => {
    setActiveTab(tabId);
    const element = document.getElementById(tabId);
    if (element && contentRef.current) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Save profile to both auth metadata and profiles table
  const handleSaveProfile = async () => {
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
      console.error("Failed to save profile:", error);
    } finally {
      setIsSaving(false);
    }
  };

  // Upload avatar
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Invalid file type", {
        description: "Please upload an image file",
      });
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error("File too large", { description: "Max size is 2MB" });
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
        .upload(fileName, file, { upsert: true });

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
      toast.success("Avatar updated!");
    } catch (error) {
      toast.error("Upload failed", {
        description:
          error instanceof Error ? error.message : "Please try again",
      });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Remove avatar
  const handleRemoveAvatar = async () => {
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
      console.error("Failed to remove avatar:", error);
    }
  };

  // Update password
  const handleUpdatePassword = async () => {
    setPasswordError("");

    if (passwords.new !== passwords.confirm) {
      setPasswordError("Passwords do not match");
      return;
    }

    if (passwords.new.length < 8) {
      setPasswordError("Password must be at least 8 characters");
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
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch {
      setPasswordError("Failed to update password. Please try again.");
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  // Save notification settings (legacy) - keeping for future use
  const _handleNotificationChange = async (
    key: keyof NotificationSettings,
    value: boolean,
  ) => {
    const newSettings = { ...notifications, [key]: value };
    setNotifications(newSettings);

    try {
      const supabase = createClient();
      await supabase.auth.updateUser({
        data: { notifications: newSettings },
      });
    } catch (error) {
      console.error("Failed to save notification settings:", error);
    }
  };

  // Save Phase 6 notification preferences using Server Action
  const handleSaveNotificationPrefs = async () => {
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
        toast.success("Notification preferences saved!");
      } else {
        throw new Error(result.error || "Failed to save");
      }
    } catch (error) {
      console.error("Failed to save notification preferences:", error);
      toast.error("Failed to save notification preferences");
    } finally {
      setIsSavingNotifications(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      {/* Header */}
      <header className="h-14 border-b border-white/5 flex items-center px-6 bg-zinc-950/50 backdrop-blur-xl shrink-0">
        <h1 className="text-lg font-medium text-white tracking-tight">
          {t("settings_title")}
        </h1>
      </header>

      {/* Error Alerts */}
      {(disconnectError || tokenExpiredError) && (
        <div className="px-6 pt-4">
          <Alert
            variant="destructive"
            className="border-red-500/50 bg-red-950/20"
          >
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>
              {tokenExpiredError
                ? t("google_token_expired")
                : t("google_disconnected")}
            </AlertTitle>
            <AlertDescription>
              {tokenExpiredError
                ? t("google_token_expired_desc")
                : t("google_disconnected_desc")}
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Content Grid */}
      <div className="flex-1 overflow-hidden">
        <div className="h-full flex flex-col md:flex-row">
          {/* Left Sidebar (Tabs) */}
          <aside className="w-full md:w-72 lg:w-80 border-r border-white/5 bg-zinc-900/20 overflow-y-auto shrink-0">
            <div className="p-5">
              {/* User Card */}
              <div className="flex items-center gap-3 mb-6 p-3 rounded-xl bg-gradient-to-br from-zinc-900 to-zinc-900/50 border border-white/5">
                <div className="relative">
                  <div className="w-11 h-11 rounded-full bg-zinc-800 flex items-center justify-center text-white font-medium border border-white/10 overflow-hidden">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt="Avatar"
                        className="w-full h-full object-cover"
                      />
                    ) : profile.firstName ? (
                      <span className="text-sm">
                        {profile.firstName.charAt(0)}
                        {profile.lastName.charAt(0)}
                      </span>
                    ) : (
                      <User className="w-5 h-5 text-zinc-400" />
                    )}
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-zinc-900" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-white font-medium text-sm truncate">
                    {profile.firstName || profile.lastName
                      ? `${profile.firstName} ${profile.lastName}`.trim()
                      : "User"}
                  </h3>
                  <p className="text-[11px] text-zinc-500 truncate">
                    {profile.email}
                  </p>
                  <div className="mt-1.5 inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium bg-green-500/10 text-green-400 border border-green-500/20">
                    {subscriptionTier === "free"
                      ? "Beta Access"
                      : subscriptionTier.charAt(0).toUpperCase() +
                        subscriptionTier.slice(1)}
                  </div>
                </div>
              </div>

              {/* Navigation */}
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
            className="flex-1 overflow-y-auto bg-zinc-950 p-5 md:p-8 scroll-smooth"
          >
            <div className="max-w-2xl mx-auto space-y-10">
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
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt="Avatar"
                          className="w-full h-full object-cover"
                        />
                      ) : profile.firstName ? (
                        <span className="text-xl">
                          {profile.firstName.charAt(0)}
                          {profile.lastName.charAt(0)}
                        </span>
                      ) : (
                        <User className="w-7 h-7 text-zinc-400" />
                      )}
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
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploadingAvatar}
                        className="px-3 py-1.5 text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-white rounded-md transition-colors flex items-center gap-1.5"
                      >
                        <Camera className="w-3 h-3" />
                        {avatarUrl ? t("change") : t("upload")}
                      </button>
                      {avatarUrl && (
                        <button
                          onClick={handleRemoveAvatar}
                          className="px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-red-400 rounded-md transition-colors flex items-center gap-1.5"
                        >
                          <X className="w-3 h-3" />
                          {t("remove")}
                        </button>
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
                      className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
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
                      className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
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
                      className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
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
                      className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                    />
                  </div>
                </div>

                <div className="pt-3 flex justify-end border-t border-white/5">
                  <Button
                    onClick={handleSaveProfile}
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
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
                        {t("new_password")}
                      </label>
                      <input
                        type="password"
                        value={passwords.new}
                        onChange={(e) =>
                          setPasswords({ ...passwords, new: e.target.value })
                        }
                        className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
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
                        className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                      />
                    </div>
                  </div>

                  {passwordError && (
                    <p className="text-sm text-red-400">{passwordError}</p>
                  )}

                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={handleUpdatePassword}
                      disabled={isUpdatingPassword || !passwords.new}
                      className="text-sm font-medium text-primary hover:text-primary/80 transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                      {isUpdatingPassword && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      {t("update_password")}
                    </button>
                  </div>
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

                    <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/50 border border-white/5">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-zinc-500"></span>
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
                    <div className="flex items-center gap-3 pt-2">
                      <div>
                        <label className="block text-xs text-zinc-500 mb-1">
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
                          className="bg-zinc-900 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                      <span className="text-zinc-500 mt-5">→</span>
                      <div>
                        <label className="block text-xs text-zinc-500 mb-1">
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
                          className="bg-zinc-900 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary"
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
                    onClick={handleSaveNotificationPrefs}
                    isLoading={isSavingNotifications}
                    loadingText={t("saving")}
                    className="shadow-[0_0_15px_rgba(255,107,0,0.3)]"
                  >
                    {t("save_notification_settings")}
                  </Button>
                </div>
              </section>

              {/* ═══════════════════════════════════════════════════════════════
                  BILLING SECTION
              ═══════════════════════════════════════════════════════════════ */}
              <section
                id="billing"
                className="space-y-5 pt-8 border-t border-white/5"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-medium text-white tracking-tight">
                      {t("billing")}
                    </h2>
                    <p className="text-sm text-zinc-500 mt-0.5">
                      {t("billing_desc")}
                    </p>
                  </div>
                  <span className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20 rounded-md">
                    {t("coming_soon")}
                  </span>
                </div>

                {/* Current Plan Card */}
                <div className="bg-gradient-to-br from-zinc-900 to-zinc-900/50 rounded-xl border border-white/5 p-5 relative overflow-hidden">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold text-zinc-400 tracking-wider uppercase">
                          {t("current_plan")}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-500/10 text-green-400 border border-green-500/20">
                          BETA
                        </span>
                      </div>
                      <h3 className="text-2xl font-medium text-white">
                        {t("free")}
                        <span className="text-base text-zinc-500 font-normal">
                          {" "}
                          {t("during_beta")}
                        </span>
                      </h3>
                      <p className="text-sm text-zinc-500 mt-0.5">
                        {t("full_access")}
                      </p>
                    </div>
                  </div>
                </div>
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
              <div className="h-20" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
