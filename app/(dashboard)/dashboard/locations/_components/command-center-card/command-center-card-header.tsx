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

  return (
    <div className="flex items-center justify-between p-4 border-b border-ui-12/5">
      <div className="flex items-center gap-4">
        {/* Logo & Image Stack */}
        <div className="relative">
          <div className="w-16 h-16 rounded-xl overflow-hidden bg-ui-3">
            {(location.coverUrl ?? location.metadata?.coverUrl ?? "") !== "" ? (
              <Image
                src={(location.coverUrl ?? location.metadata?.coverUrl)!}
                alt={location.locationName}
                width={64}
                height={64}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center">
                <span className="text-2xl font-bold text-primary">
                  {location.locationName.charAt(0)}
                </span>
              </div>
            )}
          </div>
          {(location.logoUrl ?? location.metadata?.logoUrl ?? "") !== "" && (
            <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-lg bg-ui-2 border-2 border-ui-3 overflow-hidden">
              <Image
                src={(location.logoUrl ?? location.metadata?.logoUrl)!}
                alt={tCommon("logo_alt")}
                width={28}
                height={28}
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-ui-12 font-semibold line-clamp-1">
              {location.locationName}
            </h3>
            {isPaused ? (
              <span className="px-2 py-0.5 text-2xs font-semibold rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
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
          <div className="flex items-center gap-3 text-sm">
            {location.primaryCategory !== null &&
              location.primaryCategory !== undefined &&
              location.primaryCategory !== "" && (
                <span className="text-ui-6">
                  {location.primaryCategory}
                </span>
              )}
            <span className="text-ui-4">•</span>
            <span className="text-ui-7 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              {formatAddress(location.address, t)}
            </span>
            {openStatus && (
              <>
                <span className="text-ui-4">•</span>
                <span
                  className={cn(
                    "flex items-center gap-1",
                    openStatus.isOpen ? "text-emerald-400" : "text-ui-6",
                  )}
                >
                  <span
                    className={cn(
                      "w-1.5 h-1.5 rounded-full",
                      openStatus.isOpen ? "bg-emerald-400" : "bg-ui-6",
                    )}
                  />
                  {openStatus.text}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={onSync}
          disabled={isSyncing || isPaused}
          title={t("sync_this_location")}
        >
          <RefreshCw className={cn("size-5", isSyncing && "animate-spin")} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          title={t("settings")}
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
