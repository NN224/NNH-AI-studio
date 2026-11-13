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
  readonly isDisconnected: boolean;
  readonly isSyncing: boolean;
  readonly statusBadge: { label: string; color: string };
  readonly openStatus: { isOpen: boolean; text: string } | null;
  readonly onSync: () => void;
}

export function CommandCenterCardHeader({
  location,
  isPaused,
  isDisconnected,
  isSyncing,
  statusBadge,
  openStatus,
  onSync,
}: CommandCenterCardHeaderProps): React.JSX.Element {
  const t = useTranslations("commandCenter");
  const tCommon = useTranslations("common");
  const tPaused = useTranslations("location_paused");
  const tAccount = useTranslations("account_sync");
  const coverUrl = location.coverUrl ?? location.metadata?.coverUrl ?? "";
  const logoUrl = location.logoUrl ?? location.metadata?.logoUrl ?? coverUrl;

  return (
    <div className="relative">
      {/* Mini Cover Banner */}
      <div className="relative h-28 w-full overflow-hidden bg-muted">
        {coverUrl !== "" ? (
          <>
            <Image
              src={coverUrl}
              alt={location.locationName}
              fill
              sizes="(max-width: 768px) 100vw, 400px"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-black/30" />
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-muted via-muted/80 to-muted/40 flex items-center justify-center">
            <span className="text-4xl font-bold text-muted-foreground/20 select-none">
              {location.locationName.charAt(0)}
            </span>
          </div>
        )}

        {/* Top Badges & Actions over banner */}
        <div className="absolute inset-x-0 top-0 p-3 flex items-center justify-between gap-2 z-10">
          {/* Status & Open/Close */}
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {isPaused ? (
              <span className="px-2.5 py-0.5 text-2xs font-semibold rounded-full bg-warning-bg text-primary-foreground border border-warning/40 shadow-xs">
                {tPaused("badge")}
              </span>
            ) : isDisconnected ? (
              <span className="px-2.5 py-0.5 text-2xs font-semibold rounded-full bg-warning-bg text-primary-foreground border border-warning/40 shadow-xs">
                {tAccount("badge")}
              </span>
            ) : (
              <span
                className={cn(
                  "px-2.5 py-0.5 text-2xs font-semibold rounded-full shadow-xs backdrop-blur-md bg-background/90 text-foreground border border-border/40",
                )}
              >
                {statusBadge.label}
              </span>
            )}

            {openStatus && (
              <span className="px-2 py-0.5 text-2xs font-medium rounded-full bg-black/50 text-background backdrop-blur-md flex items-center gap-1.5 shadow-xs">
                <span
                  className={cn(
                    "w-1.5 h-1.5 rounded-full",
                    openStatus.isOpen ? "bg-success-bg" : "bg-ui-5",
                  )}
                />
                {openStatus.text}
              </span>
            )}
          </div>

          {/* Quick Actions (Sync & Settings) */}
          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onSync();
              }}
              disabled={isSyncing || isPaused || isDisconnected}
              title={t("sync_this_location")}
              aria-label={t("sync_this_location")}
              className="size-7 rounded-full bg-black/40 hover:bg-black/60 text-background backdrop-blur-md border border-background/20 transition-colors"
            >
              <RefreshCw
                className={cn("size-3.5", isSyncing && "animate-spin")}
              />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              title={t("settings")}
              aria-label={t("settings")}
              asChild
              className="size-7 rounded-full bg-black/40 hover:bg-black/60 text-background backdrop-blur-md border border-background/20 transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <Link href={`/dashboard/locations/${location.id}/settings`}>
                <Settings className="size-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Floating Logo + Info Header */}
      <div className="px-4 pt-0 pb-3">
        <div className="flex items-end justify-between -mt-7 mb-2.5 relative z-10">
          <div className="size-14 rounded-xl bg-card border-2 border-background shadow-md overflow-hidden shrink-0">
            {logoUrl !== "" ? (
              <Image
                src={logoUrl}
                alt={tCommon("logo_alt")}
                width={56}
                height={56}
                className="size-full object-cover"
              />
            ) : (
              <div className="size-full flex items-center justify-center font-bold text-lg bg-muted text-foreground">
                {location.locationName.charAt(0)}
              </div>
            )}
          </div>
        </div>

        {/* Name & Address */}
        <div>
          <h3 className="text-base font-semibold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
            {location.locationName}
          </h3>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground mt-1">
            {location.primaryCategory && (
              <span className="font-medium text-foreground/80">
                {location.primaryCategory}
              </span>
            )}
            {location.primaryCategory && location.address && <span>•</span>}
            <span
              className="flex items-center gap-1 truncate max-w-full"
              dir="auto"
            >
              <MapPin className="size-3 shrink-0 text-muted-foreground" />
              <span className="truncate">
                {formatAddress(location.address, t)}
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
