"use client";

import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { Pagination } from "../pagination";
import type { LocationData } from "../location-card";

interface LocationsFooterProps {
  filteredLocations: LocationData[];
  paginatedLocations: LocationData[];
  currentPage: number;
  totalPages: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  onItemsPerPageChange: (newItemsPerPage: number) => void;
}

export function LocationsFooter({
  filteredLocations,
  paginatedLocations,
  currentPage,
  totalPages,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
}: LocationsFooterProps): React.JSX.Element | null {
  const t = useTranslations("locations");

  // Hide the count/rating legend when there is only 1 or 0 locations
  if (filteredLocations.length <= 1) {
    return null;
  }

  return (
    <div className="mt-auto pt-6 border-t border-border/40">
      {/* Pagination - only show if more than 10 items */}
      {filteredLocations.length > 10 && (
        <Card size="compact" className="p-0 mb-3">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredLocations.length}
            itemsPerPage={itemsPerPage}
            onPageChange={onPageChange}
            onItemsPerPageChange={onItemsPerPageChange}
          />
        </Card>
      )}

      {/* Rating Legend */}
      <div className="flex items-center justify-between text-sm text-ui-6">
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
            <span className="w-2.5 h-2.5 bg-success-bg rounded-full" />
            <span>4.5+</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-warning-bg rounded-full" />
            <span>3.5-4.4</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-danger-bg rounded-full" />
            <span>&lt;3.5</span>
          </div>
        </div>
      </div>
    </div>
  );
}
