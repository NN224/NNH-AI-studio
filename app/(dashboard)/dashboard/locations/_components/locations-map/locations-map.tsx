"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { useMapScript } from "./use-map-script";
import { useMapMarkers } from "./use-map-markers";
import type { Location } from "./config";

interface LocationsMapProps {
  locations: Location[];
  selectedLocationId: string | null;
  onLocationSelect: (locationId: string | null) => void;
  onLocationHover: (locationId: string | null) => void;
}

export function LocationsMap({
  locations,
  selectedLocationId,
  onLocationSelect,
  onLocationHover,
}: LocationsMapProps): React.ReactElement {
  const t = useTranslations("locations");
  const { mapRef, isLoading, error } = useMapScript();

  useMapMarkers({
    locations,
    selectedLocationId,
    isLoading,
    onLocationSelect,
    onLocationHover,
  });

  if (error !== null && error !== undefined && error !== "") {
    return (
      <Card
        size="compact"
        className="h-full w-full items-center justify-center"
      >
        <div className="text-center p-6">
          <p className="text-danger font-medium mb-2">{error}</p>
          <p className="text-sm text-ui-6">{t("map_check_config")}</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="relative h-full w-full rounded-xl overflow-hidden border border-border">
      {isLoading === true ? (
        <div className="absolute inset-0 flex items-center justify-center bg-ui-2 z-10">
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <span className="text-sm text-ui-7">{t("loading_map")}</span>
          </div>
        </div>
      ) : null}
      <div
        ref={mapRef}
        className="h-full w-full"
        style={{ background: "#18181b" }}
      />
    </div>
  );
}
