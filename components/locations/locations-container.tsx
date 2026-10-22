"use client";

import type React from "react";
import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Search,
  List,
  Map as MapIcon,
  RefreshCw,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyLocationsState } from "./empty-state";
import { AIInsightsBanner } from "./ai-insights-banner";
import { CommandCenterCard } from "./command-center-card";
import { LocationsMap } from "./locations-map";
import { Pagination } from "./pagination";
import { SyncProgressBar } from "./sync-progress-bar";
import { disconnectGoogleAction } from "@/app/actions/auth";
import {
  triggerGlobalSync,
  triggerInitialSync,
  checkSyncStatus,
} from "@/app/actions/sync-enhanced";
import { useServerAction } from "@/hooks/use-server-action";
import type { LocationData } from "./location-card";
import { LocationLimitNotice } from "./location-limit-notice";
import { RemovedLocationsNotice } from "./removed-locations-notice";
import { LocationClaimConflictsNotice } from "./location-claim-conflicts-notice";
import type {
  LocationLimit,
  LocationPerformanceSummary,
} from "@/app/data/locations";
import Link from "next/link";
import { logError } from "@/lib/logger";

interface LocationsContainerProps {
  initialLocations: LocationData[];
  hasGoogleAccount: boolean;
  error?: string;
  errorCode?: "NO_AUTH" | "NO_GOOGLE_ACCOUNT" | "TOKEN_EXPIRED" | "SYNC_ERROR";
  isSyncing?: boolean;
  locationLimit?: LocationLimit | null;
  performanceMap?: Record<string, LocationPerformanceSummary | null>;
}

// Calculate summary stats
function calculateStats(locations: LocationData[]): {
  totalPending: number;
  locationWithMostPending: LocationData | undefined;
} {
  const totalPending = locations.reduce((sum, loc) => {
    return sum + (loc.pendingReviewsCount ?? 0);
  }, 0);

  // Find location with most pending reviews for insights
  const locationWithMostPending = locations.reduce((max, loc) => {
    const pending = loc.pendingReviewsCount ?? 0;
    const maxPending = max?.pendingReviewsCount ?? 0;
    return pending > maxPending ? loc : max;
  }, locations[0]);

  return { totalPending, locationWithMostPending };
}

// About 5 minutes at one poll every 3 seconds
const MAX_SYNC_POLLS = 100;
// The background job flags locations as syncing a few seconds after the trigger;
// until then "not syncing" means "not started yet", not "finished".
const SYNC_START_GRACE_POLLS = 10;

export function LocationsContainer({
  initialLocations,
  hasGoogleAccount,
  error,
  errorCode,
  isSyncing: initialIsSyncing = false,
  locationLimit,
  performanceMap,
}: LocationsContainerProps): React.JSX.Element {
  const t = useTranslations("locations");
  // One button for the whole page; its target depends on the account state.
  const addAction = locationLimit?.addAction ?? {
    kind: "import" as const,
    href: "/onboarding?add=true",
  };
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [isSyncing, setIsSyncing] = useState(initialIsSyncing);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasTriggeredInitialSync = useRef(false); // Prevent multiple auto-sync triggers
  const hasShownCompletionToast = useRef(false); // Prevent duplicate completion toasts
  const syncPollCount = useRef(0);
  const hasSeenSyncing = useRef(false);

  // Use useServerAction hook for triggerInitialSync
  const { execute: triggerInitialSyncAction, isPending: isInitialSyncPending } =
    useServerAction(triggerInitialSync, {
      showSuccessToast: false, // We'll handle toast manually
      showErrorToast: true,
      onSuccess: () => {
        setIsSyncing(true);
      },
    });

  // Sync state with prop changes (covers SSR revalidation)
  useEffect(() => {
    setIsSyncing(initialIsSyncing);
  }, [initialIsSyncing]);

  // Poll for sync status while syncing - auto-refresh when complete
  useEffect(() => {
    // Clear any existing interval
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }

    // Only poll if we're currently syncing
    if (!isSyncing) return;

    // Reset completion toast flag when starting a new sync
    hasShownCompletionToast.current = false;
    syncPollCount.current = 0;
    hasSeenSyncing.current = false;

    const pollSyncStatus = async (): Promise<void> => {
      syncPollCount.current += 1;
      if (syncPollCount.current > MAX_SYNC_POLLS) {
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
          pollIntervalRef.current = null;
        }
        setIsSyncing(false);
        logError(
          `Sync status polling stopped after ${MAX_SYNC_POLLS} polls; sync still reported in progress`,
        );
        return;
      }

      try {
        const result = await checkSyncStatus();
        if (result?.data?.isSyncing === true) {
          hasSeenSyncing.current = true;
          return;
        }
        if (
          result?.data &&
          !hasSeenSyncing.current &&
          syncPollCount.current <= SYNC_START_GRACE_POLLS
        ) {
          return;
        }
        if (result?.data) {
          // Clear interval immediately to prevent duplicate calls
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
          }

          // Sync completed - refresh the page to get fresh data
          setIsSyncing(false);
          router.refresh();

          // Show success toast only once
          if (
            hasSeenSyncing.current &&
            result.data.locationsCount > 0 &&
            !hasShownCompletionToast.current
          ) {
            hasShownCompletionToast.current = true;
            toast.success(t("sync_completed"));
          }
        }
      } catch (err) {
        logError("Failed to check sync status:", err);
      }
    };

    // Start polling every 3 seconds
    pollIntervalRef.current = setInterval(() => {
      void pollSyncStatus();
    }, 3000);

    // Also check immediately
    void pollSyncStatus();

    // Cleanup on unmount or when isSyncing changes
    return (): void => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [isSyncing, router, t]);

  // Show error toast on mount if there's an error
  useEffect(() => {
    if (
      error !== null &&
      error !== undefined &&
      error !== "" &&
      errorCode !== "NO_GOOGLE_ACCOUNT"
    ) {
      toast.error(error);
    }
  }, [error, errorCode]);

  // Auto-Sync: Trigger initial sync if locations list is empty and user has Google account
  useEffect(() => {
    // Only trigger if:
    // 1. Locations list is empty
    // 2. User has a connected Google account
    // 3. Not currently syncing
    // 4. Not already triggered (prevent multiple calls)
    // 5. Not pending initial sync
    // 6. No error (especially not NO_GOOGLE_ACCOUNT error)
    if (
      initialLocations.length === 0 &&
      hasGoogleAccount &&
      !isSyncing &&
      !hasTriggeredInitialSync.current &&
      !isInitialSyncPending &&
      (error === null || error === undefined || error === "")
    ) {
      // Mark as triggered to prevent multiple calls
      hasTriggeredInitialSync.current = true;

      // Small delay to avoid race conditions with page load
      const timeoutId = setTimeout(() => {
        void triggerInitialSyncAction({});
        toast.info(
          t("sync_started") !== ""
            ? t("sync_started")
            : "Initial sync started. Your locations will appear shortly.",
        );
      }, 500);

      return (): void => {
        clearTimeout(timeoutId);
      };
    }
  }, [
    initialLocations.length,
    hasGoogleAccount,
    isSyncing,
    isInitialSyncPending,
    error,
    triggerInitialSyncAction,
    t,
  ]);

  // Handle disconnect - redirect to onboarding
  const handleDisconnect = useCallback(async (): Promise<void> => {
    try {
      await disconnectGoogleAction();
      window.location.href = "/onboarding";
    } catch (err) {
      logError("Failed to disconnect:", err);
      toast.error(t("failed_to_disconnect"));
    }
  }, [t]);

  // Handle contact support
  const handleContactSupport = useCallback(() => {
    window.open(
      "mailto:support@nnh.ai?subject=Google Business Profile Issue",
      "_blank",
    );
  }, []);

  // Handle sync all
  const handleSyncAll = useCallback(async (): Promise<void> => {
    setIsSyncing(true);
    try {
      const result = await triggerGlobalSync({ manual: true });
      if (result.success) {
        toast.success(t("sync_started"));
        // Don't set isSyncing to false here - let polling detect completion
      } else {
        toast.error(result.error ?? t("sync_failed"));
        setIsSyncing(false); // Only stop on error
      }
    } catch (err) {
      logError("Sync failed:", err);
      toast.error(t("failed_to_start_sync"));
      setIsSyncing(false); // Only stop on error
    }
  }, [t]);

  // Calculate stats
  const stats = useMemo(
    () => calculateStats(initialLocations),
    [initialLocations],
  );

  // Filter locations
  const filteredLocations = useMemo(() => {
    if (!searchQuery.trim()) return initialLocations;
    const query = searchQuery.toLowerCase();
    return initialLocations.filter(
      (location) =>
        location.locationName.toLowerCase().includes(query) ||
        location.storeCode?.toLowerCase().includes(query) === true ||
        location.primaryCategory?.toLowerCase().includes(query) === true,
    );
  }, [initialLocations, searchQuery]);

  // Paginate locations
  const totalPages = Math.ceil(filteredLocations.length / itemsPerPage);
  const paginatedLocations = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredLocations.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredLocations, currentPage, itemsPerPage]);

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  // Handle items per page change (reset to page 1)
  const handleItemsPerPageChange = useCallback((newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  }, []);

  // Check if all synced
  const allSynced = initialLocations.every(
    (loc) =>
      loc.lastSyncAt !== null &&
      loc.lastSyncAt !== undefined &&
      loc.isSyncing !== true,
  );
  const lastSyncTime = initialLocations.reduce<Date | null>(
    (latest, location) => {
      if (location.lastSyncAt === null || location.lastSyncAt === undefined) {
        return latest;
      }

      const syncedAt = new Date(location.lastSyncAt);
      if (latest === null || syncedAt > latest) {
        return syncedAt;
      }

      return latest;
    },
    null,
  );

  return (
    <div className="space-y-6">
      {/* Header with Quick Actions */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-semibold text-white">
              {t("locations")}
            </h1>
            {allSynced && (
              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-xs font-medium rounded-full flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                {t("all_synced")}
              </span>
            )}
          </div>
          <p className="text-zinc-500 text-sm">
            {lastSyncTime
              ? t("last_updated", { time: formatTimeAgo(lastSyncTime, t) })
              : t("manage_locations")}
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="border-white/10 text-zinc-300 hover:bg-white/5"
            onClick={() => void handleSyncAll()}
            disabled={isSyncing}
          >
            <RefreshCw
              className={cn("w-4 h-4 mr-2", isSyncing && "animate-spin")}
            />
            {isSyncing ? t("syncing") : t("sync_all")}
          </Button>
          <Button className="bg-primary hover:bg-primary/90 text-white" asChild>
            <Link href={addAction.href}>
              <Plus className="w-4 h-4 mr-2" />
              {t(`add_action_${addAction.kind}`)}
            </Link>
          </Button>
        </div>
      </div>

      {/* Sync Progress Bar */}
      {isSyncing && initialLocations.length > 0 && (
        <SyncProgressBar isSyncing={isSyncing} />
      )}

      {/* Token Expired Error */}
      {errorCode === "TOKEN_EXPIRED" ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-amber-500/20 bg-amber-500/5 px-8 py-16 text-center"
        >
          <div className="relative mb-6">
            <div className="absolute inset-0 rounded-full bg-amber-500/20 blur-xl" />
            <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-amber-500/20 bg-zinc-900/80">
              <AlertCircle className="h-10 w-10 text-amber-500" />
            </div>
          </div>
          <h3 className="mb-2 text-xl font-semibold text-white">
            {t("connection_expired")}
          </h3>
          <p className="mb-6 max-w-md text-sm text-zinc-400">
            {t("connection_expired_desc")}
          </p>
          <Button
            className="gap-2 bg-primary text-primary-foreground shadow-[0_0_15px_rgba(255,107,0,0.2)] hover:bg-primary/90"
            asChild
          >
            <Link href="/dashboard/settings?tab=connected">
              {t("reconnect_google")}
            </Link>
          </Button>
        </motion.div>
      ) : initialLocations.length === 0 && isSyncing ? (
        /* First-Sync Loading State - Shows when syncing but no locations yet */
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-zinc-900/30 px-8 py-16 text-center"
        >
          <div className="relative mb-6">
            <div className="absolute inset-0 rounded-full bg-primary/20 blur-xl animate-pulse" />
            <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-border bg-zinc-900/80">
              <RefreshCw className="h-10 w-10 text-primary animate-spin" />
            </div>
          </div>
          <h3 className="mb-2 text-xl font-semibold text-white">
            {t("syncing_business")}
          </h3>
          <p className="mb-4 max-w-md text-sm text-zinc-400">
            {t("syncing_business_desc")}
          </p>
          {/* Skeleton Cards */}
          <div className="w-full max-w-2xl space-y-3 mt-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-20 bg-zinc-800/50 rounded-xl animate-pulse"
                style={{ animationDelay: `${i * 150}ms` }}
              />
            ))}
          </div>
        </motion.div>
      ) : initialLocations.length === 0 ? (
        <div className="space-y-6">
          <LocationClaimConflictsNotice />
          <EmptyLocationsState
            hasGoogleAccount={hasGoogleAccount}
            onDisconnect={handleDisconnect}
            onContactSupport={handleContactSupport}
          />
        </div>
      ) : (
        <>
          {/* AI Insights Banner */}
          {stats.totalPending > 0 &&
            stats.locationWithMostPending !== null &&
            stats.locationWithMostPending !== undefined && (
              <AIInsightsBanner
                locationId={stats.locationWithMostPending.id}
                pendingReviews={stats.totalPending}
              />
            )}

          {/* Search & Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                type="search"
                placeholder={t("search_locations")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-zinc-900 border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus-visible:border-primary/50"
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center bg-zinc-900 border border-border rounded-lg p-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewMode("list")}
                  className={cn(
                    "h-8 px-3 gap-1.5",
                    viewMode === "list"
                      ? "bg-primary/20 text-primary"
                      : "text-zinc-400 hover:text-white hover:bg-white/5",
                  )}
                >
                  <List className="h-4 w-4" />
                  {t("list")}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewMode("map")}
                  className={cn(
                    "h-8 px-3 gap-1.5",
                    viewMode === "map"
                      ? "bg-primary/20 text-primary"
                      : "text-zinc-400 hover:text-white hover:bg-white/5",
                  )}
                >
                  <MapIcon className="h-4 w-4" />
                  {t("map")}
                </Button>
              </div>
            </div>
          </div>

          {/* Content */}
          {viewMode === "list" ? (
            <div className="space-y-4">
              <LocationLimitNotice locationLimit={locationLimit} />

              {/* Location Cards */}
              {filteredLocations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center rounded-2xl border border-dashed border-border bg-zinc-900/30">
                  <Search className="h-12 w-12 text-zinc-600 mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">
                    {t("no_results_found")}
                  </h3>
                  <p className="text-sm text-zinc-400 mb-4">
                    {t("no_locations_match", { query: searchQuery })}
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => setSearchQuery("")}
                    className="border-white/10 text-zinc-300 hover:bg-white/5"
                  >
                    {t("clear_search")}
                  </Button>
                </div>
              ) : (
                paginatedLocations.map((location) => (
                  <CommandCenterCard
                    key={location.id}
                    location={location}
                    performance={performanceMap?.[location.id] ?? null}
                  />
                ))
              )}

              <RemovedLocationsNotice />
              <LocationClaimConflictsNotice />
            </div>
          ) : (
            <div className="h-[500px] rounded-2xl overflow-hidden border border-border">
              <LocationsMap
                locations={filteredLocations}
                selectedLocationId={null}
                onLocationSelect={() => {}}
                onLocationHover={() => {}}
              />
            </div>
          )}

          {/* Footer - Pagination & Rating Legend */}
          <div className="mt-6 pt-4 border-t border-white/10">
            {/* Pagination - only show if more than 10 items */}
            {filteredLocations.length > 10 && (
              <div className="bg-zinc-900/50 border border-border rounded-xl mb-3">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={filteredLocations.length}
                  itemsPerPage={itemsPerPage}
                  onPageChange={setCurrentPage}
                  onItemsPerPageChange={handleItemsPerPageChange}
                />
              </div>
            )}

            {/* Rating Legend */}
            <div className="flex items-center justify-between text-sm text-zinc-500">
              <span>
                {filteredLocations.length !== 1
                  ? t("showing_locations_plural", {
                      count: paginatedLocations.length,
                      total: filteredLocations.length,
                    })
                  : t("showing_locations", {
                      count: paginatedLocations.length,
                      total: filteredLocations.length,
                    })}
              </span>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-emerald-400 rounded-full" />
                  <span>4.5+</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-amber-400 rounded-full" />
                  <span>3.5-4.4</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-red-400 rounded-full" />
                  <span>&lt;3.5</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// Helper function to format time ago with translations

function formatTimeAgo(
  date: Date,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return t("time_just_now");
  if (diffMins < 60) {
    return diffMins === 1
      ? t("time_minutes_ago", { count: diffMins })
      : t("time_minutes_ago_plural", { count: diffMins });
  }
  if (diffHours < 24) {
    return diffHours === 1
      ? t("time_hours_ago", { count: diffHours })
      : t("time_hours_ago_plural", { count: diffHours });
  }
  return diffDays === 1
    ? t("time_days_ago", { count: diffDays })
    : t("time_days_ago_plural", { count: diffDays });
}
