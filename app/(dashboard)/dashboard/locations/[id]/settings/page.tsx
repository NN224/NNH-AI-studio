"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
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
            Action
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
              <SelectItem value="auto">Auto Reply</SelectItem>
              <SelectItem value="manual">Manual Review</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {rule.action === "auto" ? (
          <>
            <div>
              <label className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1 block">
                Tone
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
                  <SelectItem value="friendly">Friendly</SelectItem>
                  <SelectItem value="professional">Professional</SelectItem>
                  <SelectItem value="empathetic">Empathetic</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="col-span-2">
              <label className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1 block">
                Delay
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
                  <SelectItem value="immediate">Immediate</SelectItem>
                  <SelectItem value="1h">After 1 hour</SelectItem>
                  <SelectItem value="2h">After 2 hours</SelectItem>
                  <SelectItem value="4h">After 4 hours</SelectItem>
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
                Dashboard notification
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
              <span className="text-xs text-zinc-400">Email notification</span>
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
        toast.error("Failed to load data");
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, [locationId]);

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

      if (!result.success) throw new Error(result.error || "Failed to save");
      toast.success("Auto-reply settings saved!");
    } catch {
      toast.error("Failed to save settings");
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

      if (!result.success) throw new Error(result.error || "Failed to save");
      toast.success("AI Agent settings saved!");
    } catch {
      toast.error("Failed to save settings");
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

      if (!result.success) throw new Error(result.error || "Failed to save");
      toast.success("Notification settings saved!");
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  // Handle sync
  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const result = await syncLocationAction({ locationId });
      if (!result.success) throw new Error(result.error || "Sync failed");
      toast.success("Sync completed successfully!");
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
      toast.error("Sync failed");
    } finally {
      setIsSyncing(false);
    }
  };

  // Handle remove location using Server Action
  const handleRemoveLocation = async () => {
    setIsDeleting(true);
    try {
      const result = await deleteLocationAction({ locationId });
      if (!result.success) throw new Error(result.error || "Failed to remove");
      toast.success("Location removed successfully");
      router.push("/dashboard/locations");
    } catch {
      toast.error("Failed to remove location");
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
        title="Location Settings"
        description={location.locationName}
      />

      {/* ═══════════════════════════════════════════════════════
          BRAND DNA SECTION
      ═══════════════════════════════════════════════════════ */}
      <SettingsSection
        icon={Sparkles}
        title="Brand Voice & Tone"
        description="Configure how AI responds on behalf of your business"
        badge={brandDNA ? "Configured" : "Not Set"}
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
        title="Auto-Reply to Reviews"
        description="AI automatically responds based on star rating"
        badge={autoReplyEnabled ? "Active" : "Inactive"}
        badgeVariant={autoReplyEnabled ? "success" : "default"}
        collapsible
        defaultOpen={true}
      >
        {/* Main Toggle */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/30 border border-white/5">
          <div>
            <p className="text-sm text-white">Enable Auto-Reply</p>
            <p className="text-xs text-zinc-500">
              AI will respond to reviews based on rules below
            </p>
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
            label="5 Stars"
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
            label="4 Stars"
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
            label="3 Stars"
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
            recommended="Recommended: Manual review"
          />

          <StarRule
            stars={1}
            label="1-2 Stars (Negative)"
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
            recommended="⚠️ Recommended: Manual review"
          />
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <Button
            onClick={handleSaveAutoReply}
            isLoading={isSaving}
            loadingText="Saving..."
            size="sm"
            className="bg-primary hover:bg-primary/90"
          >
            Save Auto-Reply Settings
          </Button>
        </div>
      </SettingsSection>

      {/* ═══════════════════════════════════════════════════════
          AUTONOMOUS AGENT SECTION
      ═══════════════════════════════════════════════════════ */}
      <SettingsSection
        icon={Bot}
        title="AI Agent (24/7)"
        description="AI monitors your business and suggests actions automatically"
        badge={autonomousEnabled ? "Active" : "Inactive"}
        badgeVariant={autonomousEnabled ? "success" : "default"}
        collapsible
        defaultOpen={false}
      >
        {/* Main Toggle */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/30 border border-white/5">
          <div>
            <p className="text-sm text-white">Enable AI Agent</p>
            <p className="text-xs text-zinc-500">
              Monitors, analyzes, predicts, and suggests actions
            </p>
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
                <p className="text-sm text-white">Rating Monitoring</p>
                <p className="text-xs text-zinc-500">Alert when rating drops</p>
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
                <p className="text-sm text-white">Create Tickets</p>
                <p className="text-xs text-zinc-500">
                  Auto-create tickets for recurring issues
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
                <p className="text-sm text-white">Anomaly Alerts</p>
                <p className="text-xs text-zinc-500">
                  Notify when unusual patterns detected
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
                Daily Action Limit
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
                  <SelectItem value="5">5 actions</SelectItem>
                  <SelectItem value="10">10 actions</SelectItem>
                  <SelectItem value="20">20 actions</SelectItem>
                  <SelectItem value="50">50 actions</SelectItem>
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
            loadingText="Saving..."
            size="sm"
            className="bg-primary hover:bg-primary/90"
          >
            Save Agent Settings
          </Button>
        </div>
      </SettingsSection>

      {/* ═══════════════════════════════════════════════════════
          NOTIFICATIONS SECTION
      ═══════════════════════════════════════════════════════ */}
      <SettingsSection
        icon={Bell}
        title="Notifications"
        description="Control how you receive alerts"
        collapsible
        defaultOpen={false}
      >
        {/* Channels */}
        <div className="p-3 rounded-lg bg-zinc-800/50 border border-white/5 space-y-3">
          <p className="text-xs text-zinc-500 uppercase tracking-wider">
            Channels
          </p>

          <label className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-zinc-400" />
              <span className="text-sm text-white">
                Dashboard Notifications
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
              <span className="text-sm text-white">Email</span>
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
            Priorities
          </p>

          <label className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              <span className="text-sm text-white">Urgent</span>
              <span className="text-xs text-zinc-500">
                (negative review, sharp drop)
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
              <span className="text-sm text-white">Important</span>
              <span className="text-xs text-zinc-500">(changes, warnings)</span>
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
              <span className="text-sm text-white">Opportunities</span>
              <span className="text-xs text-zinc-500">
                (positive review, competitive edge)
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
              <span className="text-sm text-white">General Info</span>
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
                <p className="text-sm text-white">Quiet Hours</p>
                <p className="text-xs text-zinc-500">
                  Pause emails during specific times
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
              <span className="text-xs text-zinc-500">From</span>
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
              <span className="text-xs text-zinc-500">to</span>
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
                <p className="text-sm text-white">Daily Digest</p>
                <p className="text-xs text-zinc-500">
                  Summary email every morning at 9 AM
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
            loadingText="Saving..."
            size="sm"
            className="bg-primary hover:bg-primary/90"
          >
            Save Notification Settings
          </Button>
        </div>
      </SettingsSection>

      {/* ═══════════════════════════════════════════════════════
          SYNC & DATA
      ═══════════════════════════════════════════════════════ */}
      <SettingsSection
        icon={RefreshCw}
        title="Sync"
        description={
          location.lastSyncAt
            ? `Last sync: ${new Date(location.lastSyncAt).toLocaleDateString(
                "en-US",
                {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                },
              )}`
            : "Not synced yet"
        }
        collapsible
        defaultOpen={false}
      >
        <Button
          onClick={handleSync}
          isLoading={isSyncing}
          loadingText="Syncing..."
          variant="outline"
          className="w-full border-primary/30 text-primary hover:bg-primary/10"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Sync Now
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
            <h3 className="text-sm font-medium text-red-400">Danger Zone</h3>
            <p className="text-xs text-zinc-500">
              Remove this location from NNH AI Studio
            </p>
          </div>
        </div>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="outline"
              className="w-full border-red-500/30 text-red-400 hover:bg-red-500/10"
            >
              Remove Location
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="bg-zinc-900 border-zinc-800">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 text-white">
                <AlertTriangle className="h-5 w-5 text-red-400" />
                Remove Location
              </AlertDialogTitle>
              <AlertDialogDescription className="text-zinc-400">
                Are you sure you want to remove{" "}
                <strong className="text-white">{location.locationName}</strong>?
                <br />
                <br />
                This will delete:
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>All AI settings and Brand DNA</li>
                  <li>Saved reviews and analytics</li>
                  <li>Auto-reply configuration</li>
                </ul>
                <br />
                Your Google Business account will not be affected.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleRemoveLocation}
                disabled={isDeleting}
                className="bg-red-500 text-white hover:bg-red-600"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Removing...
                  </>
                ) : (
                  "Yes, Remove Location"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
