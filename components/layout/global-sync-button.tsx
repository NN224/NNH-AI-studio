"use client";

import { useState } from "react";
import { RefreshCw, MapPin, MessageSquare, Sparkles, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { triggerGlobalSync, triggerSmartSync } from "@/app/actions/sync";
import { useServerAction } from "@/hooks/use-server-action";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

/**
 * Global Sync Button Component - Enhanced Version
 *
 * Single sync button for the entire application with smart options.
 * Replaces all local sync buttons for consistency.
 *
 * Features:
 * - Default: Full sync (locations + reviews + Q&A)
 * - Advanced options via dropdown
 * - Loading states with animations
 * - Smart tooltips showing last sync time
 * - Keyboard shortcuts support
 */
export function GlobalSyncButton() {
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Global sync action (default)
  const { execute: executeGlobal, isPending: isGlobalPending } = useServerAction(
    triggerGlobalSync,
    {
      successMessage: "Full sync started! All data will be updated shortly.",
      errorMessage: "Failed to start sync. Please try again.",
      onSuccess: () => {
        setLastSyncTime(new Date());
      },
    }
  );

  // Smart sync action (for specific scopes)
  const { execute: executeSmart, isPending: isSmartPending } = useServerAction(
    triggerSmartSync,
    {
      successMessage: (data) => `${data.scope} sync started successfully!`,
      errorMessage: "Failed to start sync. Please try again.",
      onSuccess: () => {
        setLastSyncTime(new Date());
      },
    }
  );

  const isPending = isGlobalPending || isSmartPending;

  const handleQuickSync = async () => {
    // Enforce minimum 2-second loading for better UX
    const syncPromise = executeGlobal({});
    const delayPromise = new Promise((resolve) => setTimeout(resolve, 2000));
    await Promise.all([syncPromise, delayPromise]);
  };

  const handleSmartSync = async (scope: "locations" | "reviews" | "questions") => {
    setIsDropdownOpen(false);
    const syncPromise = executeSmart({ scope });
    const delayPromise = new Promise((resolve) => setTimeout(resolve, 1500));
    await Promise.all([syncPromise, delayPromise]);
  };

  // Format last sync time for tooltip
  const getLastSyncText = () => {
    if (!lastSyncTime) return "Click to sync all data";
    const minutes = Math.floor((Date.now() - lastSyncTime.getTime()) / 60000);
    if (minutes < 1) return "Synced just now";
    if (minutes < 60) return `Last synced ${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `Last synced ${hours}h ago`;
    return `Last synced ${Math.floor(hours / 24)}d ago`;
  };

  return (
    <div className="flex items-center gap-1">
      {/* Main Sync Button */}
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleQuickSync}
              disabled={isPending}
              className="relative h-9 w-9"
              aria-label="Sync all data"
            >
              <RefreshCw
                className={cn(
                  "h-4 w-4 transition-all",
                  isPending && "animate-spin"
                )}
              />
              {lastSyncTime && !isPending && (
                <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p className="font-medium">Sync All Data</p>
            <p className="text-xs text-muted-foreground">{getLastSyncText()}</p>
            <p className="text-xs text-muted-foreground mt-1">
              <kbd className="px-1 py-0.5 text-[10px] bg-muted rounded">⌘</kbd>
              <span className="ml-1">+</span>
              <kbd className="px-1 py-0.5 text-[10px] bg-muted rounded ml-1">R</kbd>
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {/* Advanced Options Dropdown */}
      <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            disabled={isPending}
            className="h-9 w-6"
            aria-label="Sync options"
          >
            <ChevronDown className="h-3 w-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            ADVANCED SYNC OPTIONS
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          
          <DropdownMenuItem
            onClick={() => handleSmartSync("locations")}
            disabled={isPending}
            className="cursor-pointer"
          >
            <MapPin className="mr-2 h-4 w-4 text-blue-500" />
            <span>Sync Locations Only</span>
          </DropdownMenuItem>
          
          <DropdownMenuItem
            onClick={() => handleSmartSync("reviews")}
            disabled={isPending}
            className="cursor-pointer"
          >
            <MessageSquare className="mr-2 h-4 w-4 text-purple-500" />
            <span>Sync Reviews Only</span>
          </DropdownMenuItem>
          
          <DropdownMenuItem
            onClick={() => handleSmartSync("questions")}
            disabled={isPending}
            className="cursor-pointer"
          >
            <Sparkles className="mr-2 h-4 w-4 text-amber-500" />
            <span>Sync Q&A Only</span>
          </DropdownMenuItem>
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem
            onClick={handleQuickSync}
            disabled={isPending}
            className="cursor-pointer font-medium"
          >
            <RefreshCw className="mr-2 h-4 w-4 text-primary" />
            <span>Full Sync (Everything)</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
