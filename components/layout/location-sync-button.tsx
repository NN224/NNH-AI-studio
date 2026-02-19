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
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);

  const handleSync = async (): Promise<void> => {
    setIsSyncing(true);
    try {
      const result = await triggerLocationSync({
        locationId,
        syncReviews: true,
        syncMedia: false,
      });

      if (result.success) {
        toast.success(
          `Syncing ${(result.data?.locationName ?? "").trim() !== "" ? result.data?.locationName : "location"}...`,
        );
        setLastSyncTime(new Date());
      } else {
        toast.error(
          (result.error ?? "").trim() !== "" ? result.error! : "Sync failed",
        );
      }
    } catch (err) {
      logError("Sync failed:", err);
      toast.error("Failed to start sync");
    } finally {
      setIsSyncing(false);
    }
  };

  const getLastSyncText = (): string => {
    if (!lastSyncTime) return "Click to sync this location";
    const minutes = Math.floor((Date.now() - lastSyncTime.getTime()) / 60000);
    if (minutes < 1) return "Synced just now";
    if (minutes < 60) return `Last synced ${minutes}m ago`;
    return `Last synced ${Math.floor(minutes / 60)}h ago`;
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
            aria-label="Sync this location"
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
            Sync{" "}
            {(locationName ?? "").trim() !== "" ? locationName : "Location"}
          </p>
          <p className="text-xs text-muted-foreground">{getLastSyncText()}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
