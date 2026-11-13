"use client";

import { useTranslations } from "next-intl";
import { RefreshCw, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import type { LocationData } from "../location-card";
import type { LocationLimit } from "@/app/data/location-limit";
import { PROFILE_PICKER_HREF } from "@/lib/locations/add-location-action";
import { formatTimeAgo } from "./helpers";

interface LocationsHeaderProps {
  initialLocations: LocationData[];
  locationLimit?: LocationLimit | null;
  isSyncing: boolean;
  /** A connected Google account has never been synced yet. */
  hasPendingAccount?: boolean;
  onSyncAll: () => void;
}

export function LocationsHeader({
  initialLocations,
  locationLimit,
  isSyncing,
  hasPendingAccount = false,
  onSyncAll,
}: LocationsHeaderProps): React.JSX.Element {
  const t = useTranslations("locations");
  // One button for the whole page; its target depends on the account state.
  const addAction = locationLimit?.addAction ?? {
    kind: "import" as const,
    href: PROFILE_PICKER_HREF,
  };

  // "All synced" only when there is something synced, nothing still pending
  // and no profile cut off from Google by a disconnected account.
  // Locations not live on Google have no data to sync and are left out.
  const liveLocations = initialLocations.filter((loc) => loc.isLiveOnGoogle);
  const allSynced =
    !hasPendingAccount &&
    liveLocations.length > 0 &&
    // Any profile of a disconnected account, live or not: the warning row is
    // showing, so "All synced" beside it would contradict it.
    initialLocations.every((loc) => loc.isAccountConnected !== false) &&
    liveLocations.every(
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
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3 mb-1">
          <h1 className="text-2xl font-semibold text-ui-12">
            {t("locations")}
          </h1>
          {allSynced && (
            <span className="px-2 py-0.5 bg-success-bg/20 text-success text-xs font-medium rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-success-bg rounded-full animate-pulse" />
              {t("all_synced")}
            </span>
          )}
        </div>
        <p className="text-ui-6 text-sm">
          {lastSyncTime
            ? t("last_updated", { time: formatTimeAgo(lastSyncTime, t) })
            : t("manage_locations")}
        </p>
      </div>

      {/* Quick Actions: the page's one orange button is "Add" */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <Button variant="outline" onClick={onSyncAll} disabled={isSyncing}>
          <RefreshCw className={cn("size-4", isSyncing && "animate-spin")} />
          {isSyncing ? t("syncing") : t("sync_all")}
        </Button>
        <Button asChild>
          <Link href={addAction.href} scroll={false}>
            <Plus className="size-4" />
            {t(`add_action_${addAction.kind}`)}
          </Link>
        </Button>
      </div>
    </div>
  );
}
