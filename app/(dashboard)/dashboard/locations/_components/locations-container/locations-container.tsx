"use client";

import type React from "react";
import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { AIInsightsBanner } from "../ai-insights-banner";
import { SyncProgressBar } from "../sync-progress-bar";
import { LocationsMap } from "../locations-map/locations-map";
import type { LocationData } from "../location-card";
import type { LocationLimit } from "@/app/data/location-limit";
import type { LocationPerformanceSummary } from "@/app/data/locations";
import { useSyncPolling } from "./use-sync-polling";
import { calculateStats } from "./helpers";
import { LocationsHeader } from "./locations-header";
import { TokenExpiredState } from "./token-expired-state";
import { FirstSyncState } from "./first-sync-state";
import { LocationsEmptyState } from "./locations-empty-state";
import { LocationsToolbar } from "./locations-toolbar";
import { LocationsList } from "./locations-list";
import { LocationsFooter } from "./locations-footer";
import { usePendingAccountsRefresh } from "./use-pending-accounts-refresh";
import { AccountSyncNotices } from "../account-sync-notices";
import { ProfilePickerDialog } from "../profile-picker/profile-picker-dialog";
import type { AccountSyncNotices as AccountSyncNoticesData } from "@/lib/locations/account-sync-notices";

interface LocationsContainerProps {
  initialLocations: LocationData[];
  hasGoogleAccount: boolean;
  error?: string;
  errorCode?: "NO_AUTH" | "NO_GOOGLE_ACCOUNT" | "TOKEN_EXPIRED" | "SYNC_ERROR";
  isSyncing?: boolean;
  locationLimit?: LocationLimit | null;
  accountSyncNotices?: AccountSyncNoticesData;
  performanceMap?: Record<string, LocationPerformanceSummary | null>;
}

const NO_ACCOUNT_NOTICES: AccountSyncNoticesData = {
  pending: [],
  empty: [],
  unimported: [],
  notConnected: [],
};

export function LocationsContainer({
  initialLocations,
  hasGoogleAccount,
  error,
  errorCode,
  isSyncing: initialIsSyncing = false,
  locationLimit,
  accountSyncNotices = NO_ACCOUNT_NOTICES,
  performanceMap,
}: LocationsContainerProps): React.JSX.Element {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const hasUnimported = accountSyncNotices.unimported.length > 0;
  const { isSyncing, handleSyncAll, startPolling } = useSyncPolling({
    initialLocations,
    hasGoogleAccount,
    error,
    initialIsSyncing,
    autoSync: !hasUnimported,
  });
  // The profile picker is open while the URL carries ?pick=1 (every entry
  // point links there, so it also opens after a Google connect or onboarding).
  const pickerOpen = useSearchParams().get("pick") === "1";
  const closePicker = useCallback(
    () => router.replace("/dashboard/locations", { scroll: false }),
    [router],
  );
  const handleImported = useCallback(() => {
    closePicker();
    startPolling();
    router.refresh();
  }, [closePicker, startPolling, router]);
  const hasPendingAccount = accountSyncNotices.pending.length > 0;
  const pendingTimedOut = usePendingAccountsRefresh(hasPendingAccount);

  // An account's first sync just listed its profiles; their reviews and
  // stats are still arriving. Keep polling so the cards fill in by themselves.
  const wasPending = useRef(hasPendingAccount);
  useEffect(() => {
    if (wasPending.current && !hasPendingAccount) startPolling();
    wasPending.current = hasPendingAccount;
  }, [hasPendingAccount, startPolling]);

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

  // Calculate stats (live locations only: the others have no reviews or tabs)
  const stats = useMemo(
    () => calculateStats(initialLocations.filter((l) => l.isLiveOnGoogle)),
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

  return (
    <div
      className={cn(
        "flex-1 flex flex-col space-y-6 w-full",
        initialLocations.length === 1 && "max-w-5xl mx-auto",
      )}
    >
      <ProfilePickerDialog
        open={pickerOpen && hasGoogleAccount}
        onClose={closePicker}
        onImported={handleImported}
      />

      {/* Header with Quick Actions */}
      <LocationsHeader
        initialLocations={initialLocations}
        locationLimit={locationLimit}
        isSyncing={isSyncing}
        hasPendingAccount={hasPendingAccount}
        onSyncAll={() => void handleSyncAll()}
      />

      {/* Sync Progress Bar */}
      {isSyncing && initialLocations.length > 0 && (
        <SyncProgressBar isSyncing={isSyncing} />
      )}

      {errorCode !== "TOKEN_EXPIRED" && (
        <AccountSyncNotices
          notices={accountSyncNotices}
          timedOut={pendingTimedOut}
        />
      )}

      {/* Token Expired Error */}
      {errorCode === "TOKEN_EXPIRED" ? (
        <TokenExpiredState />
      ) : initialLocations.length === 0 &&
        (isSyncing || (hasPendingAccount && !pendingTimedOut)) ? (
        /* First-Sync Loading State - Shows when syncing but no locations yet */
        <FirstSyncState />
      ) : initialLocations.length === 0 &&
        hasPendingAccount /* First sync is late: the notice above says so; "no locations" would be untrue */ ? null : initialLocations.length ===
        0 ? (
        <LocationsEmptyState
          hasGoogleAccount={hasGoogleAccount}
          hasUnimported={hasUnimported}
        />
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

          {/* Search & Filter Toolbar (List / Map view switcher) */}
          {(initialLocations.length !== 1 || searchQuery !== "") && (
            <LocationsToolbar
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
            />
          )}

          {/* Content */}
          {viewMode === "list" ? (
            <LocationsList
              locationLimit={locationLimit}
              filteredLocations={filteredLocations}
              paginatedLocations={paginatedLocations}
              searchQuery={searchQuery}
              onClearSearch={() => setSearchQuery("")}
              performanceMap={performanceMap}
            />
          ) : (
            <div className="h-[500px]">
              <LocationsMap
                locations={filteredLocations.filter((l) => l.isLiveOnGoogle)}
                selectedLocationId={null}
                onLocationSelect={(id) => {
                  if (id) {
                    router.push(`/dashboard/locations/${id}/overview`);
                  }
                }}
                onLocationHover={() => {}}
              />
            </div>
          )}

          {/* Footer - Pagination & Rating Legend */}
          <LocationsFooter
            filteredLocations={filteredLocations}
            paginatedLocations={paginatedLocations}
            currentPage={currentPage}
            totalPages={totalPages}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={handleItemsPerPageChange}
          />
        </>
      )}
    </div>
  );
}
