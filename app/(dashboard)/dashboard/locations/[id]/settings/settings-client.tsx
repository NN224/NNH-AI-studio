"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  Settings,
  RefreshCw,
  Loader2,
  Trash2,
  AlertTriangle,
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
import { Button } from "@/components/ui/button";
import { deleteLocationAction } from "@/app/actions/location-settings";
import { syncLocationAction } from "@/app/actions/sync-enhanced";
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
}: SettingsSectionProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="rounded-xl border border-orange-500 bg-zinc-900/30 overflow-hidden">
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
              {badge !== null &&
                badge !== undefined &&
                (badge ?? "") !== "" && (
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
}

export function SettingsClient({
  locationId,
  locationName: initialLocationName,
  initialSettings,
  initialDna,
  lastSyncAt: initialLastSyncAt,
}: SettingsClientProps): React.ReactElement | null {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("settings");

  const [location, _setLocation] = useState<LocationData | null>({
    id: locationId,
    locationName: initialLocationName,
    lastSyncAt: initialLastSyncAt?.toISOString() ?? null,
    settings: initialSettings,
  });
  const [isLoading, _setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  // Brand DNA state - initialize from initialDna
  const [brandDNA, setBrandDNA] = useState<BusinessDNA | null>(
    initialDna as BusinessDNA | null,
  );
  const [isBrandDNALoading, _setIsBrandDNALoading] = useState(false);

  // Handle sync
  const handleSync = async (): Promise<void> => {
    setIsSyncing(true);
    try {
      const result = await syncLocationAction({ locationId });
      if (result.success !== true)
        throw new Error(
          (result.error ?? "") !== "" ? (result.error ?? "") : t("sync_failed"),
        );
      toast.success(t("sync_started"));
    } catch {
      toast.error(t("sync_failed"));
    } finally {
      setIsSyncing(false);
    }
  };

  // Handle remove location using Server Action
  const handleRemoveLocation = async (): Promise<void> => {
    setIsDeleting(true);
    try {
      const result = await deleteLocationAction({ locationId });
      if (result.success !== true)
        throw new Error(
          (result.error ?? "") !== ""
            ? (result.error ?? "")
            : t("failed_to_remove"),
        );
      toast.success(t("location_removed"));
      router.push("/dashboard/locations");
    } catch {
      toast.error(t("failed_to_remove"));
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading === true) return <PageSkeleton />;
  if (location === null || location === undefined) return null;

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
          <BrandDNAEditor
            locationId={locationId}
            initialDna={brandDNA}
            onSaved={setBrandDNA}
          />
        )}
      </SettingsSection>

      {/* ═══════════════════════════════════════════════════════
          NOTIFICATIONS NOTICE
      ═══════════════════════════════════════════════════════ */}
      <p className="text-xs text-zinc-500">
        <Link
          href="/dashboard/settings?tab=notifications"
          className="text-zinc-400 hover:text-white underline underline-offset-4 transition-colors"
        >
          {t("email_alerts_account_settings_notice")}
        </Link>
      </p>

      {/* ═══════════════════════════════════════════════════════
          SYNC & DATA
      ═══════════════════════════════════════════════════════ */}
      <SettingsSection
        icon={RefreshCw}
        title={t("sync")}
        description={
          location.lastSyncAt !== null &&
          location.lastSyncAt !== undefined &&
          (location.lastSyncAt ?? "") !== ""
            ? t("last_sync", {
                date: new Date(location.lastSyncAt).toLocaleDateString(locale, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                }),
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
          <AlertDialogContent className="bg-zinc-900 border-orange-500">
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
