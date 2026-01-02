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
  AlertCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { GoogleConnectionCard } from "@/components/settings/google-connection-card";
import { createClient } from "@/lib/supabase/client";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { toast } from "sonner";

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

type TabId = "profile" | "security" | "notifications" | "billing" | "connected";

interface NavItem {
  id: TabId;
  label: string;
  icon: React.ElementType;
}

const navItems: NavItem[] = [
  { id: "profile", label: "Profile", icon: User },
  { id: "security", label: "Security", icon: Lock },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "billing", label: "Billing", icon: CreditCard },
  { id: "connected", label: "Connected Accounts", icon: Link2 },
];

export function SettingsClient() {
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

  // Notifications state
  const [notifications, setNotifications] = useState<NotificationSettings>({
    marketing: true,
    security: true,
    reviews: false,
  });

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
      const { data: { user } } = await supabase.auth.getUser();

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
            firstName: metadata.first_name || metadata.full_name?.split(" ")[0] || "",
            lastName: metadata.last_name || metadata.full_name?.split(" ").slice(1).join(" ") || "",
            email: user.email || "",
            phone: metadata.phone || "",
            company: metadata.company || "",
          });
        }

        // Load notification preferences from user metadata
        if (user.user_metadata?.notifications) {
          setNotifications(user.user_metadata.notifications);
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
      const { data: { user } } = await supabase.auth.getUser();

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
        }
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
      toast.error("Invalid file type", { description: "Please upload an image file" });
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
      const { data: { user } } = await supabase.auth.getUser();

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
      const { data: { publicUrl } } = supabase.storage
        .from("avatars")
        .getPublicUrl(fileName);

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
        description: error instanceof Error ? error.message : "Please try again"
      });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Remove avatar
  const handleRemoveAvatar = async () => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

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
        password: passwords.new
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

  // Save notification settings
  const handleNotificationChange = async (key: keyof NotificationSettings, value: boolean) => {
    const newSettings = { ...notifications, [key]: value };
    setNotifications(newSettings);

    try {
      const supabase = createClient();
      await supabase.auth.updateUser({
        data: { notifications: newSettings }
      });
    } catch (error) {
      console.error("Failed to save notification settings:", error);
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
        <h1 className="text-lg font-medium text-white tracking-tight">Settings</h1>
      </header>

      {/* Error Alerts */}
      {(disconnectError || tokenExpiredError) && (
        <div className="px-6 pt-4">
          <Alert variant="destructive" className="border-red-500/50 bg-red-950/20">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>
              {tokenExpiredError ? "Google Token Expired" : "Google Business Profile Disconnected"}
            </AlertTitle>
            <AlertDescription>
              {tokenExpiredError
                ? "Your Google authentication has expired. Please reconnect your account below to continue using the dashboard."
                : "Your Google Business Profile connection has been disconnected. Please reconnect your account below to continue using the dashboard."}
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
                      <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                    ) : profile.firstName ? (
                      <span className="text-sm">{profile.firstName.charAt(0)}{profile.lastName.charAt(0)}</span>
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
                  <p className="text-[11px] text-zinc-500 truncate">{profile.email}</p>
                  <div className="mt-1.5 inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium bg-green-500/10 text-green-400 border border-green-500/20">
                    {subscriptionTier === "free" ? "Beta Access" : subscriptionTier.charAt(0).toUpperCase() + subscriptionTier.slice(1)}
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
                          : "text-zinc-400 hover:bg-white/5 hover:text-white border-l-[3px] border-transparent"
                      )}
                    >
                      <Icon className={cn(
                        "w-4 h-4 mr-3 transition-opacity",
                        isActive ? "opacity-100" : "opacity-70 group-hover:opacity-100"
                      )} />
                      {item.label}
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
                  <h2 className="text-lg font-medium text-white tracking-tight">Profile</h2>
                  <p className="text-sm text-zinc-500 mt-0.5">Manage your public profile and personal details.</p>
                </div>

                {/* Avatar Upload */}
                <div className="flex items-center gap-4 p-4 rounded-xl bg-zinc-900/30 border border-white/5">
                  <div className="relative group">
                    <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center text-white font-medium border border-white/10 overflow-hidden">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                      ) : profile.firstName ? (
                        <span className="text-xl">{profile.firstName.charAt(0)}{profile.lastName.charAt(0)}</span>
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
                    <h3 className="text-sm font-medium text-white mb-1">Profile Photo</h3>
                    <p className="text-xs text-zinc-500 mb-2">JPG, PNG or GIF. Max 2MB.</p>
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
                        {avatarUrl ? "Change" : "Upload"}
                      </button>
                      {avatarUrl && (
                        <button
                          onClick={handleRemoveAvatar}
                          className="px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-red-400 rounded-md transition-colors flex items-center gap-1.5"
                        >
                          <X className="w-3 h-3" />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
                      First Name
                    </label>
                    <input
                      type="text"
                      value={profile.firstName}
                      onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
                      placeholder="First Name"
                      className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={profile.lastName}
                      onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
                      placeholder="Last Name"
                      className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
                      Email Address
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
                    <p className="mt-1 text-[11px] text-zinc-600">Email is managed via your authentication provider.</p>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      placeholder="+1 (555) 123-4567"
                      className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
                      Company / Business
                    </label>
                    <input
                      type="text"
                      value={profile.company}
                      onChange={(e) => setProfile({ ...profile, company: e.target.value })}
                      placeholder="Company Name"
                      className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                    />
                  </div>
                </div>

                <div className="pt-3 flex justify-end border-t border-white/5">
                  <button
                    onClick={handleSaveProfile}
                    disabled={isSaving}
                    className="px-4 py-2 bg-primary hover:bg-primary/90 text-white text-sm font-medium rounded-lg transition-colors shadow-[0_0_15px_rgba(255,107,0,0.3)] disabled:opacity-50 flex items-center gap-2"
                  >
                    {isSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : saveSuccess ? (
                      <Check className="h-4 w-4" />
                    ) : null}
                    {saveSuccess ? "Saved!" : "Save Changes"}
                  </button>
                </div>
              </section>

              {/* ═══════════════════════════════════════════════════════════════
                  SECURITY SECTION
              ═══════════════════════════════════════════════════════════════ */}
              <section id="security" className="space-y-5 pt-8 border-t border-white/5">
                <div>
                  <h2 className="text-lg font-medium text-white tracking-tight">Security</h2>
                  <p className="text-sm text-zinc-500 mt-0.5">Update your password and security settings.</p>
                </div>

                <div className="bg-zinc-900/30 rounded-xl border border-white/5 p-5 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
                        New Password
                      </label>
                      <input
                        type="password"
                        value={passwords.new}
                        onChange={(e) => setPasswords({ ...passwords, new: e.target.value })}
                        className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        value={passwords.confirm}
                        onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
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
                      {isUpdatingPassword && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Update Password
                    </button>
                  </div>
                </div>
              </section>

              {/* ═══════════════════════════════════════════════════════════════
                  NOTIFICATIONS SECTION
              ═══════════════════════════════════════════════════════════════ */}
              <section id="notifications" className="space-y-5 pt-8 border-t border-white/5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-medium text-white tracking-tight">Notifications</h2>
                    <p className="text-sm text-zinc-500 mt-0.5">Configure how you receive alerts.</p>
                  </div>
                  <span className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20 rounded-md">
                    Coming Soon
                  </span>
                </div>

                <div className="space-y-4 opacity-50 pointer-events-none">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/30 border border-white/5">
                    <div>
                      <h3 className="text-sm font-medium text-white">New Reviews</h3>
                      <p className="text-xs text-zinc-500">Get notified when customers leave new reviews.</p>
                    </div>
                    <Switch
                      checked={notifications.reviews}
                      onCheckedChange={(checked) => handleNotificationChange("reviews", checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/30 border border-white/5">
                    <div>
                      <h3 className="text-sm font-medium text-white">Security Alerts</h3>
                      <p className="text-xs text-zinc-500">Get notified about login attempts and password changes.</p>
                    </div>
                    <Switch
                      checked={notifications.security}
                      disabled
                      className="data-[state=checked]:bg-primary/50"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/30 border border-white/5">
                    <div>
                      <h3 className="text-sm font-medium text-white">Marketing Emails</h3>
                      <p className="text-xs text-zinc-500">Receive updates about new features and promotions.</p>
                    </div>
                    <Switch
                      checked={notifications.marketing}
                      onCheckedChange={(checked) => handleNotificationChange("marketing", checked)}
                    />
                  </div>
                </div>
              </section>

              {/* ═══════════════════════════════════════════════════════════════
                  BILLING SECTION
              ═══════════════════════════════════════════════════════════════ */}
              <section id="billing" className="space-y-5 pt-8 border-t border-white/5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-medium text-white tracking-tight">Billing</h2>
                    <p className="text-sm text-zinc-500 mt-0.5">Manage your subscription and payment methods.</p>
                  </div>
                  <span className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20 rounded-md">
                    Coming Soon
                  </span>
                </div>

                {/* Current Plan Card */}
                <div className="bg-gradient-to-br from-zinc-900 to-zinc-900/50 rounded-xl border border-white/5 p-5 relative overflow-hidden">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold text-zinc-400 tracking-wider uppercase">Current Plan</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-500/10 text-green-400 border border-green-500/20">
                          BETA
                        </span>
                      </div>
                      <h3 className="text-2xl font-medium text-white">
                        Free<span className="text-base text-zinc-500 font-normal"> during beta</span>
                      </h3>
                      <p className="text-sm text-zinc-500 mt-0.5">Full access to all features</p>
                    </div>
                  </div>
                </div>
              </section>

              {/* ═══════════════════════════════════════════════════════════════
                  CONNECTED ACCOUNTS SECTION
              ═══════════════════════════════════════════════════════════════ */}
              <section id="connected" className="space-y-5 pt-8 border-t border-white/5">
                <div>
                  <h2 className="text-lg font-medium text-white tracking-tight">Connected Accounts</h2>
                  <p className="text-sm text-zinc-500 mt-0.5">Manage external services connected to your account.</p>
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
