"use client";

import { useState } from "react";
import { RefreshCw, MapPin, MessageSquare, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { triggerGlobalSync } from "@/app/actions/sync-enhanced";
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
import { useTranslations } from "next-intl";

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
  const t = useTranslations("sync");
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // استخدام Action واحد للجميع
  const { execute, isPending } = useServerAction(triggerGlobalSync, {
    // دالة لتخصيص رسالة النجاح بناءً على المدخلات
    successMessage: (data) => data?.message || t("sync_started"),
    errorMessage: t("sync_failed"),
    onSuccess: () => {
      setLastSyncTime(new Date());
    },
  });

  const handleQuickSync = async () => {
    // Full Sync (No scope provided)
    const syncPromise = execute({ manual: true });
    const delayPromise = new Promise((resolve) => setTimeout(resolve, 2000));
    await Promise.all([syncPromise, delayPromise]);
  };

  const handleSmartSync = async (scope: "locations" | "reviews") => {
    setIsDropdownOpen(false);
    // Smart Sync (Pass scope)
    const syncPromise = execute({ manual: true, scope });
    const delayPromise = new Promise((resolve) => setTimeout(resolve, 1500));
    await Promise.all([syncPromise, delayPromise]);
  };

  // Format last sync time for tooltip
  const getLastSyncText = () => {
    if (!lastSyncTime) return t("click_to_sync");
    const minutes = Math.floor((Date.now() - lastSyncTime.getTime()) / 60000);
    if (minutes < 1) return t("synced_just_now");
    if (minutes < 60) return t("last_synced_minutes", { minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t("last_synced_hours", { hours });
    return t("last_synced_days", { days: Math.floor(hours / 24) });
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
                  isPending && "animate-spin",
                )}
              />
              {lastSyncTime && !isPending && (
                <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p className="font-medium">{t("sync_all_data")}</p>
            <p className="text-xs text-muted-foreground">{getLastSyncText()}</p>
            <p className="text-xs text-muted-foreground mt-1">
              <kbd className="px-1 py-0.5 text-[10px] bg-muted rounded">⌘</kbd>
              <span className="ml-1">+</span>
              <kbd className="px-1 py-0.5 text-[10px] bg-muted rounded ml-1">
                R
              </kbd>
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
            {t("advanced_sync_options")}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={() => handleSmartSync("locations")}
            disabled={isPending}
            className="cursor-pointer"
          >
            <MapPin className="mr-2 h-4 w-4 text-blue-500" />
            <span>{t("sync_locations_only")}</span>
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => handleSmartSync("reviews")}
            disabled={isPending}
            className="cursor-pointer"
          >
            <MessageSquare className="mr-2 h-4 w-4 text-purple-500" />
            <span>{t("sync_reviews_only")}</span>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={handleQuickSync}
            disabled={isPending}
            className="cursor-pointer font-medium"
          >
            <RefreshCw className="mr-2 h-4 w-4 text-primary" />
            <span>{t("full_sync")}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
