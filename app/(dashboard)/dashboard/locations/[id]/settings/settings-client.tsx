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
import type { BusinessDnaData } from "@/app/data/settings";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { SectionHeader } from "@/components/locations/shared";
import { Button } from "@/components/ui/button";
import { deleteLocationAction } from "@/app/actions/location-settings";
import { triggerLocationSync } from "@/app/actions/sync-enhanced";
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
    <div className="rounded-xl border border-border bg-zinc-900/30 overflow-hidden">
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
  initialDna: BusinessDnaData;
  lastSyncAt: Date | null;
  isGoogleExpired: boolean;
}

export function SettingsClient({
  locationId,
  locationName,
  initialDna,
  lastSyncAt,
  isGoogleExpired,
}: SettingsClientProps): React.ReactElement {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("settings");

  const [isSyncing, setIsSyncing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [brandDNA, setBrandDNA] = useState<BusinessDNA | null>(
    initialDna as BusinessDNA | null,
  );

  // Handle sync
  const handleSync = async (): Promise<void> => {
    setIsSyncing(true);
    try {
      const result = await triggerLocationSync({
        locationId,
        syncReviews: true,
        syncMedia: true,
      });
      if (!result?.success) {
        throw new Error(
          result?.error && result.error.trim() !== ""
            ? result.error
            : t("sync_failed"),
        );
      }
      toast.success(t("sync_started"));
    } catch (error) {
      const message =
        error instanceof Error && error.message.trim() !== ""
          ? error.message
          : t("sync_failed");
      toast.error(message);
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

  return (
    <div className="p-6 space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <SectionHeader
        icon={Settings}
        title={t("location_settings")}
        description={locationName}
      />

      {/* Expired Google Banner */}
      {isGoogleExpired && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-sm"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="size-4 text-amber-400 shrink-0" />
            <span dir="auto" className="truncate">
              {t("expired_google_banner_title")}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            asChild
            className="shrink-0 h-8 text-xs border-amber-500/30 text-amber-300 hover:bg-amber-500/20 hover:text-amber-100 ms-auto sm:ms-0"
          >
            <Link href="/dashboard/settings?tab=connected">
              {t("expired_google_banner_reconnect")}
            </Link>
          </Button>
        </div>
      )}

      {/* Top Notice: AI Writing vs Google Profile */}
      <div className="rounded-xl border border-border bg-zinc-900/30 p-4 text-xs sm:text-sm text-zinc-400">
        <p>
          {t("ai_settings_notice_text")}{" "}
          <Link
            href={`/dashboard/locations/${locationId}/profile`}
            className="text-primary hover:underline font-medium"
          >
            {t("ai_settings_notice_link")}
          </Link>
          {t("ai_settings_notice_suffix")}
        </p>
      </div>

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
        <BrandDNAEditor
          locationId={locationId}
          initialDna={brandDNA}
          onSaved={setBrandDNA}
        />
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
        title={t("refresh_from_google")}
        description={t("refresh_from_google_desc")}
        collapsible
        defaultOpen={true}
      >
        <div className="space-y-3">
          <p className="text-xs text-zinc-400">
            {lastSyncAt
              ? t("last_sync", {
                  date: new Date(lastSyncAt).toLocaleDateString(locale, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }),
                })
              : t("not_synced_yet")}
          </p>
          <Button
            onClick={() => void handleSync()}
            disabled={isGoogleExpired || isSyncing}
            isLoading={isSyncing}
            loadingText={t("refreshing")}
            variant="outline"
            className="w-full border-primary/30 text-primary hover:bg-primary/10"
          >
            <RefreshCw
              className={cn("h-4 w-4 me-2", isSyncing && "animate-spin")}
            />
            {t("refresh_from_google")}
          </Button>
        </div>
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
          <AlertDialogContent className="bg-zinc-900 border-border">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 text-white">
                <AlertTriangle className="h-5 w-5 text-red-400" />
                {t("remove_location_confirm_title")}
              </AlertDialogTitle>
              <AlertDialogDescription className="text-zinc-400">
                {t("remove_location_confirm_desc")}{" "}
                <strong className="text-white">{locationName}</strong>?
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
                    <Loader2 className="h-4 w-4 animate-spin me-2" />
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
