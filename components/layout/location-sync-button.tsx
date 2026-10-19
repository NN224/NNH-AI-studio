"use client";

import React, { useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { triggerLocationSync } from "@/app/actions/sync-enhanced";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { logError } from "@/lib/logger";
import { useTranslations } from "next-intl";

interface LocationSyncButtonProps {
  locationId: string;
  locationName?: string;
}

/**
 * Location-specific Sync Button
 * Syncs only the current location (reviews, media, etc.)
 */
export function LocationSyncButton({
  locationId,
  locationName,
}: LocationSyncButtonProps): React.JSX.Element {
  const t = useTranslations("location_layout");
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);

  const fallbackLocationName =
    (locationName ?? "").trim() !== ""
      ? locationName!
      : t("sync_fallback_location");

  const handleSync = async (): Promise<void> => {
    setIsSyncing(true);
    try {
      const result = await triggerLocationSync({
        locationId,
        syncReviews: true,
        syncMedia: false,
      });

      if (result.success) {
        const resolvedName =
          (result.data?.locationName ?? "").trim() !== ""
            ? result.data!.locationName!
            : fallbackLocationName;

        toast.success(t("syncing_location", { name: resolvedName }));
        setLastSyncTime(new Date());
      } else {
        toast.error(
          (result.error ?? "").trim() !== "" ? result.error! : t("sync_failed"),
        );
      }
    } catch (err) {
      logError("Sync failed:", err);
      toast.error(t("sync_start_failed"));
    } finally {
      setIsSyncing(false);
    }
  };

  const getLastSyncText = (): string => {
    if (!lastSyncTime) return t("sync_click_to_sync");
    const minutes = Math.floor((Date.now() - lastSyncTime.getTime()) / 60000);
    if (minutes < 1) return t("sync_just_now");
    if (minutes < 60) return t("sync_minutes_ago", { minutes });
    return t("sync_hours_ago", { hours: Math.floor(minutes / 60) });
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => void handleSync()}
            disabled={isSyncing}
            className="relative h-9 w-9"
            aria-label={t("sync_aria_label")}
          >
            <RefreshCw
              className={cn(
                "h-4 w-4 transition-all",
                isSyncing && "animate-spin",
              )}
            />
            {lastSyncTime && !isSyncing && (
              <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-green-500 animate-pulse" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p className="font-medium">
            {t("sync_tooltip_title", { name: fallbackLocationName })}
          </p>
          <p className="text-xs text-muted-foreground">{getLastSyncText()}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
