"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Settings,
  RefreshCw,
  Loader2,
  Trash2,
  AlertTriangle,
  Bot,
  Bell,
  Mail,
  Clock,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from "lucide-react";
import { BrandDNAEditor } from "@/components/locations/brand-dna-editor";
import type { BusinessDNA } from "@/lib/db/schema";
import type { LocationSettings as LocationSettingsType } from "@/lib/db/schema";
import type { BusinessDnaData } from "@/app/data/settings";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { SectionHeader, PageSkeleton } from "@/components/locations/shared";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { deleteLocationAction } from "@/app/actions/location-settings";
import {
  getNotificationPreferencesAction,
  updateNotificationPreferencesAction,
} from "@/app/actions/notification-preferences";
import { saveAutonomousSettingsAction } from "@/app/actions/locations";
import { syncLocationAction } from "@/app/actions/sync-enhanced";
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

// ============================================================================
// Types
// ============================================================================

interface LocationData {
  id: string;
  locationName: string;
  lastSyncAt?: string | null;
  settings?: LocationSettingsType | null;
  autonomousEnabled?: boolean;
  autonomousSettings?: {
    autoReplyPositive?: boolean;
    autoReplyNegative?: boolean;
    monitorRatings?: boolean;
    createTickets?: boolean;
    notifyOnAnomaly?: boolean;
    maxActionsPerDay?: number;
  } | null;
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

// ============================================================================
// Settings Section Component
// ============================================================================

interface SettingsSectionProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  badge?: string;
  badgeVariant?: "default" | "success" | "warning";
  children: React.ReactNode;
  collapsible?: boolean;
  defaultOpen?: boolean;
}

function SettingsSection({
  icon: Icon,
  title,
  description,
  badge,
  badgeVariant = "default",
  children,
  collapsible = false,
  defaultOpen = true,
}: SettingsSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="rounded-xl border border-white/10 bg-zinc-900/30 overflow-hidden">
      <div
        className={cn(
          "flex items-center justify-between p-4",
          collapsible && "cursor-pointer hover:bg-white/5",
        )}
        onClick={() => collapsible && setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-white/5">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-medium text-white">{title}</h3>
              {badge && (
                <span
                  className={cn(
                    "px-2 py-0.5 text-[10px] font-medium rounded-full",
                    badgeVariant === "success" &&
                      "bg-emerald-500/10 text-emerald-400",
                    badgeVariant === "warning" &&
                      "bg-amber-500/10 text-amber-400",
                    badgeVariant === "default" &&
                      "bg-zinc-500/10 text-zinc-400",
                  )}
                >
                  {badge}
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500">{description}</p>
          </div>
        </div>
        {collapsible &&
          (isOpen ? (
            <ChevronUp className="h-4 w-4 text-zinc-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-zinc-500" />
          ))}
      </div>
      {(!collapsible || isOpen) && (
        <div className="px-4 pb-4 space-y-4">{children}</div>
      )}
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

interface SettingsClientProps {
  locationId: string;
  locationName: string;
  initialSettings: LocationSettingsType | null;
  initialDna: BusinessDnaData;
  lastSyncAt: Date | null;
  autonomousState: {
    enabled: boolean;
    settings: {
      autoReplyPositive?: boolean;
      autoReplyNegative?: boolean;
      monitorRatings?: boolean;
      createTickets?: boolean;
      notifyOnAnomaly?: boolean;
      maxActionsPerDay?: number;
      requireApprovalFor?: string[];
    } | null;
  };
}

export function SettingsClient({
  locationId,
  locationName: initialLocationName,
  initialSettings,
  initialDna,
  lastSyncAt: initialLastSyncAt,
  autonomousState,
}: SettingsClientProps) {
  const router = useRouter();
  const t = useTranslations("settings");

  const [location, _setLocation] = useState<LocationData | null>({
    id: locationId,
    locationName: initialLocationName,
    lastSyncAt: initialLastSyncAt?.toISOString() ?? null,
    settings: initialSettings,
    autonomousEnabled: autonomousState.enabled,
    autonomousSettings: autonomousState.settings,
  });
  const [isLoading, _setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Brand DNA state - initialize from initialDna
  const [brandDNA, _setBrandDNA] = useState<BusinessDNA | null>(
    initialDna as BusinessDNA | null,
  );
  const [isBrandDNALoading, _setIsBrandDNALoading] = useState(false);

  // Autonomous Agent state - initialize from autonomousState
  const [autonomousEnabled, setAutonomousEnabled] = useState(
    autonomousState.enabled,
  );
  const [autonomousSettings, setAutonomousSettings] = useState({
    autoReplyPositive: autonomousState.settings?.autoReplyPositive ?? false,
    autoReplyNegative: autonomousState.settings?.autoReplyNegative ?? false,
    monitorRatings: autonomousState.settings?.monitorRatings ?? true,
    createTickets: autonomousState.settings?.createTickets ?? true,
    notifyOnAnomaly: autonomousState.settings?.notifyOnAnomaly ?? true,
    maxActionsPerDay: autonomousState.settings?.maxActionsPerDay ?? 10,
    requireApprovalFor: autonomousState.settings?.requireApprovalFor ?? [],
  });

  // Notification preferences state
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

  // Fetch notification preferences (still needed as it's not part of DAL yet)
  useEffect(() => {
    async function fetchNotificationPreferences() {
      try {
        const notifResult = await getNotificationPreferencesAction({
          locationId,
        });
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
    void fetchNotificationPreferences();
  }, [locationId]);

  // Save autonomous settings
  const handleSaveAutonomous = async () => {
    setIsSaving(true);
    try {
      const result = await saveAutonomousSettingsAction({
        locationId,
        enabled: autonomousEnabled,
        settings: autonomousSettings,
      });

      if (!result.success) throw new Error(result.error || t("failed_to_save"));
      toast.success(t("ai_agent_saved"));
    } catch {
      toast.error(t("failed_to_save"));
    } finally {
      setIsSaving(false);
    }
  };

  // Save notification preferences using Server Action
  const handleSaveNotifications = async () => {
    setIsSaving(true);
    try {
      const result = await updateNotificationPreferencesAction({
        locationId,
        ...notificationPrefs,
      });

      if (!result.success) throw new Error(result.error || t("failed_to_save"));
      toast.success(t("notifications_saved"));
    } catch {
      toast.error(t("failed_to_save"));
    } finally {
      setIsSaving(false);
    }
  };

  // Handle sync
  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const result = await syncLocationAction({ locationId });
      if (!result.success) throw new Error(result.error || t("sync_failed"));
      toast.success(t("sync_completed"));
      // Refresh the page to get updated data from Server Component
      // This ensures we have the latest data after sync
      window.location.reload();
    } catch {
      toast.error(t("sync_failed"));
    } finally {
      setIsSyncing(false);
    }
  };

  // Handle remove location using Server Action
  const handleRemoveLocation = async () => {
    setIsDeleting(true);
    try {
      const result = await deleteLocationAction({ locationId });
      if (!result.success)
        throw new Error(result.error || t("failed_to_remove"));
      toast.success(t("location_removed"));
      router.push("/dashboard/locations");
    } catch {
      toast.error(t("failed_to_remove"));
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) return <PageSkeleton />;
  if (!location) return null;

  return (
    <div className="p-6 space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <SectionHeader
        icon={Settings}
        title={t("location_settings")}
        description={location.locationName}
      />

      {/* ═══════════════════════════════════════════════════════
          BRAND DNA SECTION
      ═══════════════════════════════════════════════════════ */}
      <SettingsSection
        icon={Sparkles}
        title={t("brand_voice_tone")}
        description={t("brand_voice_tone_desc")}
        badge={brandDNA ? t("configured") : t("not_configured")}
        badgeVariant={brandDNA ? "success" : "warning"}
        collapsible
        defaultOpen={true}
      >
        {isBrandDNALoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
          </div>
        ) : (
          <BrandDNAEditor locationId={locationId} initialDna={brandDNA} />
        )}
      </SettingsSection>

      {/* ═══════════════════════════════════════════════════════
          AUTONOMOUS AGENT SECTION
          ═══════════════════════════════════════════════════════ */}
      <SettingsSection
        icon={Bot}
        title={t("ai_agent_247")}
        description={t("ai_agent_desc")}
        badge={autonomousEnabled ? t("active") : t("inactive")}
        badgeVariant={autonomousEnabled ? "success" : "default"}
        collapsible
        defaultOpen={false}
      >
        {/* Main Toggle */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/30 border border-white/5">
          <div>
            <p className="text-sm text-white">{t("enable_ai_agent")}</p>
            <p className="text-xs text-zinc-500">{t("ai_agent_hint")}</p>
          </div>
          <Switch
            checked={autonomousEnabled}
            onCheckedChange={setAutonomousEnabled}
          />
        </div>

        {/* Settings */}
        <div
          className={cn(
            "space-y-3",
            !autonomousEnabled && "opacity-50 pointer-events-none",
          )}
        >
          <div className="p-3 rounded-lg bg-zinc-800/50 border border-white/5 space-y-3">
            {/* Auto-Reply Settings - Critical for review handling */}
            <div className="pb-3 mb-3 border-b border-white/5">
              <p className="text-xs text-zinc-500 uppercase tracking-wider mb-3">
                Auto-Reply Settings
              </p>

              <label className="flex items-center justify-between cursor-pointer mb-3">
                <div>
                  <p className="text-sm text-white">
                    Auto-Reply to Positive Reviews (4-5⭐)
                  </p>
                  <p className="text-xs text-zinc-500">
                    Automatically generate replies for positive reviews
                  </p>
                </div>
                <Switch
                  checked={autonomousSettings.autoReplyPositive}
                  onCheckedChange={(v) =>
                    setAutonomousSettings({
                      ...autonomousSettings,
                      autoReplyPositive: v,
                    })
                  }
                  disabled={!autonomousEnabled}
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <p className="text-sm text-white">
                    Auto-Reply to Negative Reviews (1-3⭐)
                  </p>
                  <p className="text-xs text-zinc-500">
                    Automatically generate replies for negative reviews
                    (requires approval)
                  </p>
                </div>
                <Switch
                  checked={autonomousSettings.autoReplyNegative}
                  onCheckedChange={(v) =>
                    setAutonomousSettings({
                      ...autonomousSettings,
                      autoReplyNegative: v,
                    })
                  }
                  disabled={!autonomousEnabled}
                />
              </label>
            </div>

            {/* Monitoring Settings */}
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm text-white">{t("rating_monitoring")}</p>
                <p className="text-xs text-zinc-500">
                  {t("rating_monitoring_desc")}
                </p>
              </div>
              <Switch
                checked={autonomousSettings.monitorRatings}
                onCheckedChange={(v) =>
                  setAutonomousSettings({
                    ...autonomousSettings,
                    monitorRatings: v,
                  })
                }
                disabled={!autonomousEnabled}
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm text-white">{t("create_tickets")}</p>
                <p className="text-xs text-zinc-500">
                  {t("create_tickets_desc")}
                </p>
              </div>
              <Switch
                checked={autonomousSettings.createTickets}
                onCheckedChange={(v) =>
                  setAutonomousSettings({
                    ...autonomousSettings,
                    createTickets: v,
                  })
                }
                disabled={!autonomousEnabled}
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm text-white">{t("anomaly_alerts")}</p>
                <p className="text-xs text-zinc-500">
                  {t("anomaly_alerts_desc")}
                </p>
              </div>
              <Switch
                checked={autonomousSettings.notifyOnAnomaly}
                onCheckedChange={(v) =>
                  setAutonomousSettings({
                    ...autonomousSettings,
                    notifyOnAnomaly: v,
                  })
                }
                disabled={!autonomousEnabled}
              />
            </label>

            <div>
              <label className="text-xs text-zinc-500 mb-1 block">
                {t("daily_action_limit")}
              </label>
              <Select
                value={String(autonomousSettings.maxActionsPerDay)}
                onValueChange={(v) =>
                  setAutonomousSettings({
                    ...autonomousSettings,
                    maxActionsPerDay: Number(v),
                  })
                }
                disabled={!autonomousEnabled}
              >
                <SelectTrigger className="h-8 text-xs bg-zinc-900 border-white/10">
                  <SelectValue />
                </SelectTrigger>
                <CustomSelectContent>
                  <SelectItem value="5">
                    {t("n_actions", { count: 5 })}
                  </SelectItem>
                  <SelectItem value="10">
                    {t("n_actions", { count: 10 })}
                  </SelectItem>
                  <SelectItem value="20">
                    {t("n_actions", { count: 20 })}
                  </SelectItem>
                  <SelectItem value="50">
                    {t("n_actions", { count: 50 })}
                  </SelectItem>
                </CustomSelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <Button
            onClick={() => void handleSaveAutonomous()}
            isLoading={isSaving}
            loadingText={t("saving")}
            size="sm"
            className="bg-primary hover:bg-primary/90"
          >
            {t("save_agent_settings")}
          </Button>
        </div>
      </SettingsSection>

      {/* ═══════════════════════════════════════════════════════
          NOTIFICATIONS SECTION
      ═══════════════════════════════════════════════════════ */}
      <SettingsSection
        icon={Bell}
        title={t("notifications")}
        description={t("control_alerts")}
        collapsible
        defaultOpen={false}
      >
        {/* Channels */}
        <div className="p-3 rounded-lg bg-zinc-800/50 border border-white/5 space-y-3">
          <p className="text-xs text-zinc-500 uppercase tracking-wider">
            {t("channels")}
          </p>

          <label className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-zinc-400" />
              <span className="text-sm text-white">
                {t("dashboard_notifications")}
              </span>
            </div>
            <Switch
              checked={notificationPrefs.inAppEnabled}
              onCheckedChange={(v) =>
                setNotificationPrefs({ ...notificationPrefs, inAppEnabled: v })
              }
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-zinc-400" />
              <span className="text-sm text-white">{t("email")}</span>
            </div>
            <Switch
              checked={notificationPrefs.emailEnabled}
              onCheckedChange={(v) =>
                setNotificationPrefs({ ...notificationPrefs, emailEnabled: v })
              }
            />
          </label>
        </div>

        {/* Priorities */}
        <div className="p-3 rounded-lg bg-zinc-800/50 border border-white/5 space-y-3">
          <p className="text-xs text-zinc-500 uppercase tracking-wider">
            {t("priorities")}
          </p>

          <label className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              <span className="text-sm text-white">{t("urgent")}</span>
              <span className="text-xs text-zinc-500">
                {t("negative_review_sharp_drop")}
              </span>
            </div>
            <Switch
              checked={notificationPrefs.urgentEnabled}
              onCheckedChange={(v) =>
                setNotificationPrefs({ ...notificationPrefs, urgentEnabled: v })
              }
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span className="text-sm text-white">{t("important")}</span>
              <span className="text-xs text-zinc-500">
                {t("changes_warnings")}
              </span>
            </div>
            <Switch
              checked={notificationPrefs.importantEnabled}
              onCheckedChange={(v) =>
                setNotificationPrefs({
                  ...notificationPrefs,
                  importantEnabled: v,
                })
              }
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-sm text-white">{t("opportunities")}</span>
              <span className="text-xs text-zinc-500">
                {t("positive_review_edge")}
              </span>
            </div>
            <Switch
              checked={notificationPrefs.opportunityEnabled}
              onCheckedChange={(v) =>
                setNotificationPrefs({
                  ...notificationPrefs,
                  opportunityEnabled: v,
                })
              }
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-zinc-500" />
              <span className="text-sm text-white">{t("general_info")}</span>
            </div>
            <Switch
              checked={notificationPrefs.infoEnabled}
              onCheckedChange={(v) =>
                setNotificationPrefs({ ...notificationPrefs, infoEnabled: v })
              }
            />
          </label>
        </div>

        {/* Quiet Hours */}
        <div className="p-3 rounded-lg bg-zinc-800/50 border border-white/5 space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-zinc-400" />
              <div>
                <p className="text-sm text-white">{t("quiet_hours")}</p>
                <p className="text-xs text-zinc-500">
                  {t("pause_emails_hint")}
                </p>
              </div>
            </div>
            <Switch
              checked={notificationPrefs.quietHoursEnabled}
              onCheckedChange={(v) =>
                setNotificationPrefs({
                  ...notificationPrefs,
                  quietHoursEnabled: v,
                })
              }
            />
          </label>

          {notificationPrefs.quietHoursEnabled && (
            <div className="flex items-center gap-2 ml-6">
              <span className="text-xs text-zinc-500">{t("from")}</span>
              <input
                type="time"
                value={notificationPrefs.quietHoursStart}
                onChange={(e) =>
                  setNotificationPrefs({
                    ...notificationPrefs,
                    quietHoursStart: e.target.value,
                  })
                }
                className="bg-zinc-900 border border-white/10 rounded px-2 py-1 text-xs text-white"
              />
              <span className="text-xs text-zinc-500">{t("to")}</span>
              <input
                type="time"
                value={notificationPrefs.quietHoursEnd}
                onChange={(e) =>
                  setNotificationPrefs({
                    ...notificationPrefs,
                    quietHoursEnd: e.target.value,
                  })
                }
                className="bg-zinc-900 border border-white/10 rounded px-2 py-1 text-xs text-white"
              />
            </div>
          )}
        </div>

        {/* Daily Digest */}
        <div className="p-3 rounded-lg bg-zinc-800/50 border border-white/5">
          <label className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-zinc-400" />
              <div>
                <p className="text-sm text-white">{t("daily_digest")}</p>
                <p className="text-xs text-zinc-500">
                  {t("summary_email_9am")}
                </p>
              </div>
            </div>
            <Switch
              checked={notificationPrefs.dailyDigestEnabled}
              onCheckedChange={(v) =>
                setNotificationPrefs({
                  ...notificationPrefs,
                  dailyDigestEnabled: v,
                })
              }
            />
          </label>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <Button
            onClick={() => void handleSaveNotifications()}
            isLoading={isSaving}
            loadingText={t("saving")}
            size="sm"
            className="bg-primary hover:bg-primary/90"
          >
            {t("save_notification_settings")}
          </Button>
        </div>
      </SettingsSection>

      {/* ═══════════════════════════════════════════════════════
          SYNC & DATA
      ═══════════════════════════════════════════════════════ */}
      <SettingsSection
        icon={RefreshCw}
        title={t("sync")}
        description={
          location.lastSyncAt
            ? t("last_sync", {
                date: new Date(location.lastSyncAt).toLocaleDateString(
                  "en-US",
                  {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  },
                ),
              })
            : t("not_synced_yet")
        }
        collapsible
        defaultOpen={false}
      >
        <Button
          onClick={() => void handleSync()}
          isLoading={isSyncing}
          loadingText={t("saving")}
          variant="outline"
          className="w-full border-primary/30 text-primary hover:bg-primary/10"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          {t("sync_now")}
        </Button>
      </SettingsSection>

      {/* ═══════════════════════════════════════════════════════
          DANGER ZONE
      ═══════════════════════════════════════════════════════ */}
      <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-red-500/10">
            <Trash2 className="h-5 w-5 text-red-400" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-red-400">
              {t("danger_zone")}
            </h3>
            <p className="text-xs text-zinc-500">{t("danger_zone_desc")}</p>
          </div>
        </div>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="outline"
              className="w-full border-red-500/30 text-red-400 hover:bg-red-500/10"
            >
              {t("remove_location")}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="bg-zinc-900 border-zinc-800">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 text-white">
                <AlertTriangle className="h-5 w-5 text-red-400" />
                {t("remove_location_confirm_title")}
              </AlertDialogTitle>
              <AlertDialogDescription className="text-zinc-400">
                {t("remove_location_confirm_desc")}{" "}
                <strong className="text-white">{location.locationName}</strong>?
                <br />
                <br />
                {t("remove_location_warning")}
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>{t("remove_warning_ai")}</li>
                  <li>{t("remove_warning_reviews")}</li>
                  <li>{t("remove_warning_config")}</li>
                </ul>
                <br />
                {t("remove_warning_google")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700">
                {t("cancel")}
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => void handleRemoveLocation()}
                disabled={isDeleting}
                className="bg-red-500 text-white hover:bg-red-600"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    {t("removing")}
                  </>
                ) : (
                  t("yes_remove_location")
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
