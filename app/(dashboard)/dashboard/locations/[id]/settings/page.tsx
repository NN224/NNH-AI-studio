"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Settings,
  RefreshCw,
  Shield,
  Loader2,
  Trash2,
  Bell,
  BellOff,
  Zap,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  SectionHeader,
  Card,
  PageSkeleton,
} from "@/components/locations/shared";
import { Switch } from "@/components/ui/switch";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

// ============================================================================
// Types
// ============================================================================

interface LocationData {
  id: string;
  locationName: string;
  lastSyncAt?: string | null;
  settings?: {
    autoReply?: {
      enabled?: boolean;
    };
  } | null;
}

// ============================================================================
// Settings Row Component
// ============================================================================

interface SettingsRowProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
  variant?: "default" | "danger";
}

function SettingsRow({
  icon: Icon,
  title,
  description,
  action,
  variant = "default",
}: SettingsRowProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between p-4 rounded-xl border transition-all",
        variant === "danger"
          ? "border-red-500/20 bg-red-500/5"
          : "border-white/10 bg-zinc-900/50"
      )}
    >
      <div className="flex items-center gap-4">
        <div
          className={cn(
            "p-2.5 rounded-lg",
            variant === "danger"
              ? "bg-red-500/10 text-red-400"
              : "bg-white/5 text-zinc-400"
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="text-left">
          <h4 className="text-sm font-medium text-white">{title}</h4>
          <p className="text-xs text-zinc-500">{description}</p>
        </div>
      </div>
      {action}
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
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Settings state
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(false);

  // Fetch data
  useEffect(() => {
    async function fetchLocation() {
      try {
        const response = await fetch(`/api/locations/${locationId}`);
        if (!response.ok) throw new Error("Location not found");
        const data = await response.json();
        setLocation(data);
        // Set initial settings from location data
        setAutoReplyEnabled(data.settings?.autoReply?.enabled ?? false);
      } catch {
        toast.error("Failed to load location data");
      } finally {
        setIsLoading(false);
      }
    }
    fetchLocation();
  }, [locationId]);

  // Handle auto-reply toggle
  const handleAutoReplyToggle = async (enabled: boolean) => {
    setAutoReplyEnabled(enabled);
    setIsSavingSettings(true);

    try {
      const response = await fetch(`/api/locations/${locationId}/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          autoReply: {
            enabled,
            rules: {
              fiveStar: { action: "auto", tone: "friendly", delay: "immediate" },
              fourStar: { action: "auto", tone: "professional", delay: "1h" },
              threeStar: { action: "manual", notify: true },
              negative: { action: "manual", notifyEmail: true, notify: true },
            },
          },
        }),
      });

      if (!response.ok) throw new Error("Failed to save settings");

      toast.success(enabled ? "Auto-reply enabled" : "Auto-reply disabled");

      if (enabled) {
        toast.info("Configure response rules in Brand DNA tab", {
          action: {
            label: "Go to Brand DNA",
            onClick: () => router.push(`/dashboard/locations/${locationId}/brand-dna`),
          },
        });
      }
    } catch {
      // Revert on error
      setAutoReplyEnabled(!enabled);
      toast.error("Failed to save settings");
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Handle sync
  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const response = await fetch(`/api/locations/${locationId}/sync`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("Sync failed");
      toast.success("Location synced successfully!");
      // Refresh data
      const refreshResponse = await fetch(`/api/locations/${locationId}`);
      if (refreshResponse.ok) {
        const data = await refreshResponse.json();
        setLocation(data);
      }
    } catch {
      toast.error("Failed to sync location");
    } finally {
      setIsSyncing(false);
    }
  };

  // Handle remove location
  const handleRemoveLocation = async () => {
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/locations/${locationId}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to remove location");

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
    <div className="p-6 space-y-8 max-w-3xl mx-auto">
      {/* Header */}
      <SectionHeader
        icon={Settings}
        title="Location Settings"
        description={`Manage settings for ${location.locationName}`}
      />

      {/* ═══════════════════════════════════════════════════════
          AI & AUTOMATION
      ═══════════════════════════════════════════════════════ */}
      <section className="space-y-3">
        <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
          AI & Automation
        </h3>

        <SettingsRow
          icon={Zap}
          title="Auto-Reply to Reviews"
          description="Automatically respond to reviews using AI based on your Brand DNA settings"
          action={
            <div className="flex items-center gap-3">
              {isSavingSettings && (
                <Loader2 className="h-4 w-4 animate-spin text-zinc-500" />
              )}
              <Switch
                checked={autoReplyEnabled}
                onCheckedChange={handleAutoReplyToggle}
                disabled={isSavingSettings}
              />
            </div>
          }
        />

        {autoReplyEnabled && (
          <div className="ml-4 p-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5" />
              <div>
                <p className="text-xs text-emerald-300 font-medium">Auto-reply is active</p>
                <p className="text-xs text-zinc-500 mt-1">
                  AI will respond to 5-star and 4-star reviews automatically. 
                  3-star and negative reviews will be flagged for manual review.
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ═══════════════════════════════════════════════════════
          SYNC & DATA
      ═══════════════════════════════════════════════════════ */}
      <section className="space-y-3">
        <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
          Sync & Data
        </h3>

        <SettingsRow
          icon={RefreshCw}
          title="Sync with Google"
          description={
            location.lastSyncAt
              ? `Last synced: ${new Date(location.lastSyncAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
              : "Never synced"
          }
          action={
            <Button
              onClick={handleSync}
              disabled={isSyncing}
              variant="outline"
              size="sm"
              className="border-primary/30 text-primary hover:bg-primary/10"
            >
              {isSyncing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Syncing...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Sync Now
                </>
              )}
            </Button>
          }
        />
      </section>

      {/* ═══════════════════════════════════════════════════════
          DANGER ZONE
      ═══════════════════════════════════════════════════════ */}
      <section className="space-y-3">
        <h3 className="text-xs font-medium text-red-400/80 uppercase tracking-wider">
          Danger Zone
        </h3>

        <SettingsRow
          icon={Trash2}
          title="Remove Location"
          description="Disconnect this location from NNH AI Studio. This won't affect your Google Business Profile."
          variant="danger"
          action={
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                >
                  Remove
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="bg-zinc-900 border-zinc-800">
                <AlertDialogHeader>
                  <AlertDialogTitle className="flex items-center gap-2 text-white">
                    <AlertTriangle className="h-5 w-5 text-red-400" />
                    Remove Location
                  </AlertDialogTitle>
                  <AlertDialogDescription className="text-zinc-400">
                    Are you sure you want to remove <strong className="text-white">{location.locationName}</strong> from NNH AI Studio?
                    <br /><br />
                    This will:
                    <ul className="list-disc list-inside mt-2 space-y-1">
                      <li>Remove all AI settings and Brand DNA</li>
                      <li>Delete saved reviews and analytics data</li>
                      <li>Stop auto-reply functionality</li>
                    </ul>
                    <br />
                    Your Google Business Profile will not be affected.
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
          }
        />
      </section>
    </div>
  );
}
