"use client";

import type React from "react";
import Image from "next/image";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useTranslations } from "next-intl";
import { MapPin, Settings, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { LocationData } from "../location-card";
import { formatAddress } from "./helpers";

interface CommandCenterCardHeaderProps {
  readonly location: LocationData;
  readonly isPaused: boolean;
  readonly isSyncing: boolean;
  readonly statusBadge: { label: string; color: string };
  readonly openStatus: { isOpen: boolean; text: string } | null;
  readonly onSync: () => void;
}

export function CommandCenterCardHeader({
  location,
  isPaused,
  isSyncing,
  statusBadge,
  openStatus,
  onSync,
}: CommandCenterCardHeaderProps): React.JSX.Element {
  const t = useTranslations("commandCenter");
  const tCommon = useTranslations("common");
  const tPaused = useTranslations("location_paused");
  const coverUrl = location.coverUrl ?? location.metadata?.coverUrl ?? "";
  const logoUrl = location.logoUrl ?? location.metadata?.logoUrl ?? "";

  return (
    <div className="flex items-start gap-3 p-4 border-b border-ui-12/5">
      {/* Logo & Image Stack */}
      <div className="relative shrink-0">
        <div className="w-16 h-16 rounded-xl overflow-hidden bg-ui-3">
          {coverUrl !== "" ? (
            <Image
              src={coverUrl}
              alt={location.locationName}
              width={64}
              height={64}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-2xl font-bold text-ui-9">
                {location.locationName.charAt(0)}
              </span>
            </div>
          )}
        </div>
        {logoUrl !== "" && (
          <div className="absolute -bottom-1 -end-1 w-7 h-7 rounded-lg bg-ui-2 border-2 border-ui-3 overflow-hidden">
            <Image
              src={logoUrl}
              alt={tCommon("logo_alt")}
              width={28}
              height={28}
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </div>

      {/* Info: shrinks and wraps, so the card fits 375px */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <h3 className="text-ui-12 font-semibold line-clamp-1">
            {location.locationName}
          </h3>
          {isPaused ? (
            <span className="px-2 py-0.5 text-2xs font-semibold rounded-full bg-warning-bg/10 text-warning border border-warning-border/20">
              {tPaused("badge")}
            </span>
          ) : (
            <span
              className={cn(
                "px-2 py-0.5 text-2xs font-semibold rounded-full",
                statusBadge.color,
              )}
            >
              {statusBadge.label}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {location.primaryCategory !== null &&
            location.primaryCategory !== undefined &&
            location.primaryCategory !== "" && (
              <span className="text-ui-6">{location.primaryCategory}</span>
            )}
          <span className="text-ui-7 flex items-center gap-1 min-w-0 max-w-full">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate" dir="auto">
              {formatAddress(location.address, t)}
            </span>
          </span>
          {openStatus && (
            <span
              className={cn(
                "flex items-center gap-1",
                openStatus.isOpen ? "text-success" : "text-ui-6",
              )}
            >
              <span
                className={cn(
                  "w-1.5 h-1.5 rounded-full",
                  openStatus.isOpen ? "bg-success-bg" : "bg-ui-6",
                )}
              />
              {openStatus.text}
            </span>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex items-center gap-1 shrink-0">
        <Button
          variant="ghost"
          size="icon"
          onClick={onSync}
          disabled={isSyncing || isPaused}
          title={t("sync_this_location")}
          aria-label={t("sync_this_location")}
        >
          <RefreshCw className={cn("size-5", isSyncing && "animate-spin")} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          title={t("settings")}
          aria-label={t("settings")}
          asChild
        >
          <Link href={`/dashboard/locations/${location.id}/settings`}>
            <Settings className="size-5" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
