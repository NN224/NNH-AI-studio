"use client";

/// <reference types="@types/google.maps" />

import { useEffect } from "react";
import { createMarkerIcon, getMarkerColor, mapState, markersMap } from "./config";
import type { Location } from "./config";

interface UseMapMarkersArgs {
  locations: Location[];
  selectedLocationId: string | null;
  isLoading: boolean;
  onLocationSelect: (locationId: string | null) => void;
  onLocationHover: (locationId: string | null) => void;
}

// Create markers for each location and restyle them when the selection changes.
export function useMapMarkers({
  locations,
  selectedLocationId,
  isLoading,
  onLocationSelect,
  onLocationHover,
}: UseMapMarkersArgs): void {
  // Create markers
  useEffect(() => {
    if (
      mapState.instance === null ||
      mapState.instance === undefined ||
      locations.length === 0 ||
      window.google?.maps === null ||
      window.google?.maps === undefined ||
      isLoading === true
    )
      return;

    const geocoder = new google.maps.Geocoder();
    const bounds = new google.maps.LatLngBounds();
    const currentIds = new Set(locations.map((l) => l.id));

    // Remove old markers
    markersMap.forEach((marker, id) => {
      if (!currentIds.has(id)) {
        marker.setMap(null);
        markersMap.delete(id);
      }
    });

    let processed = 0;
    const total = locations.length;

    locations.forEach((location) => {
      void (async (): Promise<void> => {
        // Skip existing
        if (markersMap.has(location.id)) {
          const m = markersMap.get(location.id)!;
          if (m.getPosition()) bounds.extend(m.getPosition()!);
          processed++;
          if (processed === total) fitBounds();
          return;
        }

        const latitude =
          location.latitude !== null &&
          location.latitude !== undefined &&
          location.latitude !== ""
            ? Number(location.latitude)
            : Number.NaN;
        const longitude =
          location.longitude !== null &&
          location.longitude !== undefined &&
          location.longitude !== ""
            ? Number(location.longitude)
            : Number.NaN;

        const hasCoordinates =
          Number.isFinite(latitude) && Number.isFinite(longitude);

        const parts = [
          ...(location.address?.addressLines || []),
          location.address?.locality,
          location.address?.administrativeArea,
          location.address?.regionCode,
        ].filter((p) => p !== null && p !== undefined && p !== "");

        if (!hasCoordinates && parts.length === 0) {
          processed++;
          if (processed === total) fitBounds();
          return;
        }

        try {
          const position = hasCoordinates
            ? new google.maps.LatLng(latitude, longitude)
            : await (async (): Promise<google.maps.LatLng | null> => {
                const { results } = await geocoder.geocode({
                  address: parts.join(", "),
                });

                if (
                  results === null ||
                  results === undefined ||
                  results.length === 0 ||
                  results[0] === null ||
                  results[0] === undefined
                ) {
                  return null;
                }

                return results[0].geometry.location;
              })();

          if (position === null) {
            processed++;
            if (processed === total) fitBounds();
            return;
          }

          bounds.extend(position);

          const color = getMarkerColor(location.averageRating);
          const rating =
            location.averageRating !== null &&
            location.averageRating !== undefined &&
            location.averageRating !== ""
              ? parseFloat(location.averageRating).toFixed(1)
              : "—";

          const marker = new google.maps.Marker({
            position,
            map: mapState.instance,
            title: location.locationName,
            icon: createMarkerIcon(color, rating, false),
          });

          marker.addListener("click", () => onLocationSelect(location.id));
          marker.addListener("mouseover", () => onLocationHover(location.id));
          marker.addListener("mouseout", () => onLocationHover(null));

          markersMap.set(location.id, marker);
          processed++;
          if (processed === total) fitBounds();
        } catch {
          processed++;
          if (processed === total) fitBounds();
        }
      })();
    });

    function fitBounds(): void {
      if (
        markersMap.size > 0 &&
        mapState.instance !== null &&
        mapState.instance !== undefined
      ) {
        mapState.instance!.fitBounds(bounds, 60);
        google.maps.event.addListenerOnce(mapState.instance!, "idle", () => {
          const zoom = mapState.instance?.getZoom();
          if (
            (zoom !== null && zoom !== undefined && !Number.isNaN(zoom)
              ? zoom
              : 0) > 15
          )
            mapState.instance?.setZoom(15);
        });
      }
    }
  }, [locations, isLoading, onLocationSelect, onLocationHover]);

  // Update selected marker
  useEffect(() => {
    markersMap.forEach((marker, id) => {
      const loc = locations.find((l) => l.id === id);
      const isSelected = id === selectedLocationId;
      const color = isSelected
        ? "#ff6b00"
        : getMarkerColor(
            loc?.averageRating !== null &&
              loc?.averageRating !== undefined &&
              loc.averageRating !== ""
              ? loc.averageRating
              : null,
          );
      const rating =
        loc?.averageRating !== null &&
        loc?.averageRating !== undefined &&
        loc.averageRating !== ""
          ? parseFloat(loc.averageRating).toFixed(1)
          : "—";

      marker.setIcon(createMarkerIcon(color, rating, isSelected));
      marker.setZIndex(isSelected ? 999 : 1);
    });
  }, [selectedLocationId, locations]);
}
