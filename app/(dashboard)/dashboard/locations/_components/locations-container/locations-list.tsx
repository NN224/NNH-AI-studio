"use client";

import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { CommandCenterCard } from "../command-center-card/command-center-card";
import { SingleLocationShowcase } from "../command-center-card/single-location-showcase";
import { NotLiveLocationCard } from "../not-live-location-card";
import { LocationLimitNotice } from "../location-limit-notice";
import { RemovedLocationsNotice } from "../removed-locations-notice";
import { LocationClaimConflictsNotice } from "../location-claim-conflicts-notice";
import type { LocationData } from "../location-card";
import type { LocationLimit } from "@/app/data/location-limit";
import type { LocationPerformanceSummary } from "@/app/data/locations";

interface LocationsListProps {
  locationLimit?: LocationLimit | null;
  filteredLocations: LocationData[];
  paginatedLocations: LocationData[];
  searchQuery: string;
  onClearSearch: () => void;
  performanceMap?: Record<string, LocationPerformanceSummary | null>;
}

export function LocationsList({
  locationLimit,
  filteredLocations,
  paginatedLocations,
  searchQuery,
  onClearSearch,
  performanceMap,
}: LocationsListProps): React.JSX.Element {
  const t = useTranslations("locations");

  return (
    <div className="space-y-4">
      <LocationLimitNotice locationLimit={locationLimit} />

      {/* Location Cards */}
      {filteredLocations.length === 0 ? (
        <EmptyState
          icon={Search}
          bordered
          title={t("no_results_found")}
          description={t("no_locations_match", { query: searchQuery })}
          actions={
            <Button variant="outline" onClick={onClearSearch}>
              {t("clear_search")}
            </Button>
          }
        />
      ) : filteredLocations.length === 1 &&
        !searchQuery.trim() &&
        filteredLocations[0].isLiveOnGoogle ? (
        <SingleLocationShowcase
          location={filteredLocations[0]}
          performance={performanceMap?.[filteredLocations[0].id] ?? null}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {paginatedLocations.map((location) =>
            location.isLiveOnGoogle ? (
              <CommandCenterCard
                key={location.id}
                location={location}
                performance={performanceMap?.[location.id] ?? null}
              />
            ) : (
              <NotLiveLocationCard key={location.id} location={location} />
            ),
          )}
        </div>
      )}

      <RemovedLocationsNotice />
      <LocationClaimConflictsNotice />
    </div>
  );
}
