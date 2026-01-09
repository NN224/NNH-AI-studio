"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Settings,
  RefreshCw,
  Loader2,
  Trash2,
  Zap,
  AlertTriangle,
  Bot,
  Bell,
  Mail,
  Clock,
  Star,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from "lucide-react";
import { BrandDNAEditor } from "@/components/locations/brand-dna-editor";
import type { BusinessDNA } from "@/lib/db/schema";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { SectionHeader, PageSkeleton } from "@/components/locations/shared";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  patchAutoReplySettings,
  deleteLocationAction,
} from "@/app/actions/location-settings";
import { getBrandDnaAction } from "@/app/actions/brand-dna";
import {
  getNotificationPreferencesAction,
  updateNotificationPreferencesAction,
} from "@/app/actions/notification-preferences";
import {
  getLocationAction,
  syncLocationAction,
  saveAutonomousSettingsAction,
} from "@/app/actions/locations";
import {
  Select,
  SelectContent,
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

interface AutoReplyRule {
  action: "auto" | "manual";
  tone?: "friendly" | "professional" | "grateful";
  delay?: "immediate" | "1h" | "6h" | "24h";
  notify?: boolean;
  notifyEmail?: boolean;
}

interface LocationSettings {
  autoReply?: {
    enabled?: boolean;
    rules?: {
      fiveStar?: AutoReplyRule;
      fourStar?: AutoReplyRule;
      threeStar?: AutoReplyRule;
      negative?: AutoReplyRule;
    };
  };
}

interface LocationData {
  id: string;
  locationName: string;
  lastSyncAt?: string | null;
  settings?: LocationSettings | null;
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
// Star Rating Rule Component
// ============================================================================

interface StarRuleProps {
  stars: number;
  label: string;
  rule: AutoReplyRule;
  onChange: (rule: AutoReplyRule) => void;
  disabled?: boolean;
  recommended?: string;
}

function StarRule({
  stars,
  label,
  rule,
  onChange,
  disabled,
  recommended,
}: StarRuleProps) {
  const t = useTranslations("settings");
  return (
    <div className="p-3 rounded-lg bg-zinc-800/50 border border-white/5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="flex">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={cn(
                  "h-3.5 w-3.5",
                  i < stars ? "text-amber-400 fill-amber-400" : "text-zinc-600",
                )}
              />
            ))}
          </div>
          <span className="text-sm text-white">{label}</span>
        </div>
        {recommended && (
          <span className="text-[10px] text-zinc-500">{recommended}</span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1 block">
            {t("action")}
          </label>
          <Select
            value={rule.action}
            onValueChange={(v) =>
              onChange({ ...rule, action: v as "auto" | "manual" })
            }
            disabled={disabled}
          >
            <SelectTrigger className="h-8 text-xs bg-zinc-900 border-white/10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">{t("auto_reply")}</SelectItem>
              <SelectItem value="manual">{t("manual_review")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {rule.action === "auto" ? (
          <>
            <div>
              <label className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1 block">
                {t("tone")}
              </label>
              <Select
                value={rule.tone || "friendly"}
                onValueChange={(v) =>
                  onChange({ ...rule, tone: v as AutoReplyRule["tone"] })
                }
                disabled={disabled}
              >
                <SelectTrigger className="h-8 text-xs bg-zinc-900 border-white/10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="friendly">{t("friendly")}</SelectItem>
                  <SelectItem value="professional">
                    {t("professional")}
                  </SelectItem>
                  <SelectItem value="empathetic">{t("empathetic")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="col-span-2">
              <label className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1 block">
                {t("delay")}
              </label>
              <Select
                value={rule.delay || "immediate"}
                onValueChange={(v) =>
                  onChange({ ...rule, delay: v as AutoReplyRule["delay"] })
                }
                disabled={disabled}
              >
                <SelectTrigger className="h-8 text-xs bg-zinc-900 border-white/10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="immediate">{t("immediate")}</SelectItem>
                  <SelectItem value="1h">{t("after_1_hour")}</SelectItem>
                  <SelectItem value="2h">{t("after_2_hours")}</SelectItem>
                  <SelectItem value="4h">{t("after_4_hours")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        ) : (
          <div className="col-span-2 space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={rule.notify ?? false}
                onChange={(e) =>
                  onChange({ ...rule, notify: e.target.checked })
                }
                disabled={disabled}
                className="rounded border-white/20 bg-zinc-800 text-primary focus:ring-primary"
              />
              <span className="text-xs text-zinc-400">
                {t("dashboard_notification")}
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={rule.notifyEmail ?? false}
                onChange={(e) =>
                  onChange({ ...rule, notifyEmail: e.target.checked })
                }
                disabled={disabled}
                className="rounded border-white/20 bg-zinc-800 text-primary focus:ring-primary"
              />
              <span className="text-xs text-zinc-400">
                {t("email_notification")}
              </span>
            </label>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export default function SettingsPage() {
  const params = useParams();
  const router = useRouter();
  const t = useTranslations("settings");
  const locationId = params.id as string;

  const [location, setLocation] = useState<LocationData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Brand DNA state
  const [brandDNA, setBrandDNA] = useState<BusinessDNA | null>(null);
  const [isBrandDNALoading, setIsBrandDNALoading] = useState(true);

  // Auto-Reply state
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(false);
  const [autoReplyRules, setAutoReplyRules] = useState<
    LocationSettings["autoReply"]
  >({
    enabled: false,
    rules: {
      fiveStar: { action: "auto", tone: "friendly", delay: "immediate" },
      fourStar: { action: "auto", tone: "professional", delay: "1h" },
      threeStar: { action: "manual", notify: true },
      negative: { action: "manual", notify: true, notifyEmail: true },
    },
  });

  // Autonomous Agent state
  const [autonomousEnabled, setAutonomousEnabled] = useState(false);
  const [autonomousSettings, setAutonomousSettings] = useState({
    monitorRatings: true,
    createTickets: true,
    notifyOnAnomaly: true,
    maxActionsPerDay: 10,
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

  // Fetch location data using Server Action
  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch location using Server Action
        const locResult = await getLocationAction({ locationId });
        if (!locResult.success || !locResult.data?.location) {
          throw new Error(locResult.error || "Location not found");
        }
        const loc = locResult.data.location;
        // Map to expected type (Date -> string for lastSyncAt)
        const locData: LocationData = {
          id: loc.id,
          locationName: loc.locationName,
          lastSyncAt: loc.lastSyncAt?.toISOString() ?? null,
          settings: loc.settings,
          autonomousEnabled: loc.autonomousEnabled,
          autonomousSettings: loc.autonomousSettings,
        };
        setLocation(locData);

        // Set auto-reply settings
        if (locData.settings?.autoReply) {
          setAutoReplyEnabled(locData.settings.autoReply.enabled ?? false);
          setAutoReplyRules(locData.settings.autoReply);
        }

        // Set autonomous settings
        setAutonomousEnabled(locData.autonomousEnabled ?? false);
        if (locData.autonomousSettings) {
          setAutonomousSettings({
            monitorRatings: locData.autonomousSettings.monitorRatings ?? true,
            createTickets: locData.autonomousSettings.createTickets ?? true,
            notifyOnAnomaly: locData.autonomousSettings.notifyOnAnomaly ?? true,
            maxActionsPerDay: locData.autonomousSettings.maxActionsPerDay ?? 10,
          });
        }

        // Fetch Brand DNA using Server Action
        try {
          const dnaResult = await getBrandDnaAction({ locationId });
          if (dnaResult.success && dnaResult.data?.exists) {
            setBrandDNA(dnaResult.data.dna);
          }
        } catch {
          // Brand DNA may not exist yet
        } finally {
          setIsBrandDNALoading(false);
        }

        // Fetch notification preferences using Server Action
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
      } catch {
        toast.error(t("failed_to_load"));
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, [locationId, t]);

  // Save auto-reply settings using Server Action
  const handleSaveAutoReply = async () => {
    setIsSaving(true);
    try {
      const result = await patchAutoReplySettings({
        locationId,
        autoReply: {
          enabled: autoReplyEnabled,
          rules: autoReplyRules?.rules,
        },
      });

      if (!result.success) throw new Error(result.error || t("failed_to_save"));
      toast.success(t("auto_reply_saved"));
    } catch {
      toast.error(t("failed_to_save"));
    } finally {
      setIsSaving(false);
    }
  };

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
      // Refresh location data using Server Action
      const refreshResult = await getLocationAction({ locationId });
      if (refreshResult.success && refreshResult.data?.location) {
        const loc = refreshResult.data.location;
        setLocation({
          id: loc.id,
          locationName: loc.locationName,
          lastSyncAt: loc.lastSyncAt?.toISOString() ?? null,
          settings: loc.settings,
          autonomousEnabled: loc.autonomousEnabled,
          autonomousSettings: loc.autonomousSettings,
        });
      }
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
          AUTO-REPLY SECTION
      ═══════════════════════════════════════════════════════ */}
      <SettingsSection
        icon={Zap}
        title={t("auto_reply_reviews")}
        description={t("auto_reply_reviews_desc")}
        badge={autoReplyEnabled ? t("active") : t("inactive")}
        badgeVariant={autoReplyEnabled ? "success" : "default"}
        collapsible
        defaultOpen={true}
      >
        {/* Main Toggle */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/30 border border-white/5">
          <div>
            <p className="text-sm text-white">{t("enable_auto_reply")}</p>
            <p className="text-xs text-zinc-500">{t("auto_reply_hint")}</p>
          </div>
          <Switch
            checked={autoReplyEnabled}
            onCheckedChange={setAutoReplyEnabled}
          />
        </div>

        {/* Rules */}
        <div
          className={cn(
            "space-y-3",
            !autoReplyEnabled && "opacity-50 pointer-events-none",
          )}
        >
          <StarRule
            stars={5}
            label={t("five_stars")}
            rule={
              autoReplyRules?.rules?.fiveStar || {
                action: "auto",
                tone: "friendly",
                delay: "immediate",
              }
            }
            onChange={(rule) =>
              setAutoReplyRules({
                ...autoReplyRules,
                rules: { ...autoReplyRules?.rules, fiveStar: rule },
              })
            }
            disabled={!autoReplyEnabled}
          />

          <StarRule
            stars={4}
            label={t("four_stars")}
            rule={
              autoReplyRules?.rules?.fourStar || {
                action: "auto",
                tone: "professional",
                delay: "1h",
              }
            }
            onChange={(rule) =>
              setAutoReplyRules({
                ...autoReplyRules,
                rules: { ...autoReplyRules?.rules, fourStar: rule },
              })
            }
            disabled={!autoReplyEnabled}
          />

          <StarRule
            stars={3}
            label={t("three_stars")}
            rule={
              autoReplyRules?.rules?.threeStar || {
                action: "manual",
                notify: true,
              }
            }
            onChange={(rule) =>
              setAutoReplyRules({
                ...autoReplyRules,
                rules: { ...autoReplyRules?.rules, threeStar: rule },
              })
            }
            disabled={!autoReplyEnabled}
            recommended={t("recommended_manual")}
          />

          <StarRule
            stars={1}
            label={t("negative_stars")}
            rule={
              autoReplyRules?.rules?.negative || {
                action: "manual",
                notify: true,
                notifyEmail: true,
              }
            }
            onChange={(rule) =>
              setAutoReplyRules({
                ...autoReplyRules,
                rules: { ...autoReplyRules?.rules, negative: rule },
              })
            }
            disabled={!autoReplyEnabled}
            recommended={t("recommended_manual_warning")}
          />
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <Button
            onClick={handleSaveAutoReply}
            isLoading={isSaving}
            loadingText={t("saving")}
            size="sm"
            className="bg-primary hover:bg-primary/90"
          >
            {t("save_auto_reply_settings")}
          </Button>
        </div>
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
                <SelectContent>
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
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <Button
            onClick={handleSaveAutonomous}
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
            onClick={handleSaveNotifications}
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
          onClick={handleSync}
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
                onClick={handleRemoveLocation}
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
