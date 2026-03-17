"use client";

/// <reference types="@types/google.maps" />

import type React from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { logError } from "@/lib/logger";

interface Location {
  id: string;
  locationName: string;
  latitude?: string | null;
  longitude?: string | null;
  address: {
    addressLines?: string[] | null;
    locality?: string | null;
    administrativeArea?: string | null;
    postalCode?: string | null;
    regionCode?: string | null;
  } | null;
  averageRating: string | null;
  primaryCategory: string | null;
  metadata?: {
    logoUrl?: string | null;
    placeId?: string | null;
  } | null;
}

interface LocationsMapProps {
  locations: Location[];
  selectedLocationId: string | null;
  onLocationSelect: (locationId: string | null) => void;
  onLocationHover: (locationId: string | null) => void;
}

function getMarkerColor(rating: string | null): string {
  const ratingNum =
    rating !== null && rating !== undefined && rating !== ""
      ? parseFloat(rating)
      : 0;
  if (ratingNum >= 4.5) return "#10b981";
  if (ratingNum >= 4.0) return "#22c55e";
  if (ratingNum >= 3.5) return "#eab308";
  if (ratingNum >= 3.0) return "#f97316";
  return "#ef4444";
}

const darkMapStyles: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#18181b" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#18181b" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#71717a" }] },
  {
    featureType: "administrative",
    elementType: "geometry.stroke",
    stylers: [{ color: "#27272a" }],
  },
  {
    featureType: "landscape",
    elementType: "geometry",
    stylers: [{ color: "#18181b" }],
  },
  {
    featureType: "poi",
    elementType: "geometry",
    stylers: [{ color: "#27272a" }],
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#71717a" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#1f2a1f" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#27272a" }],
  },
  {
    featureType: "road",
    elementType: "geometry.stroke",
    stylers: [{ color: "#18181b" }],
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#a1a1aa" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#3f3f46" }],
  },
  {
    featureType: "transit",
    elementType: "geometry",
    stylers: [{ color: "#27272a" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#0c1929" }],
  },
];

// Store map instance outside component to persist
let mapInstance: google.maps.Map | null = null;
const markersMap: Map<string, google.maps.Marker> = new Map();

export function LocationsMap({
  locations,
  selectedLocationId,
  onLocationSelect,
  onLocationHover,
}: LocationsMapProps): React.ReactElement {
  const t = useTranslations("locations");
  const mapRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialized = useRef(false);

  // Load script and init map
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (apiKey === null || apiKey === undefined || apiKey === "") {
      setError(t("map_api_not_configured"));
      setIsLoading(false);
      return;
    }

    const initMap = (): void => {
      if (mapRef.current === null || mapRef.current === undefined) return;

      // Reuse existing map
      if (mapInstance !== null && mapInstance !== undefined) {
        mapRef.current.appendChild(mapInstance.getDiv());
        setIsLoading(false);
        return;
      }

      try {
        mapInstance = new google.maps.Map(mapRef.current, {
          center: { lat: 25.2048, lng: 55.2708 },
          zoom: 12,
          styles: darkMapStyles,
          disableDefaultUI: true,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          backgroundColor: "#18181b",
        });
        setIsLoading(false);
      } catch (err) {
        logError("Map init error:", err);
        setError(t("map_init_failed"));
        setIsLoading(false);
      }
    };

    // Check if already loaded
    if (
      window.google !== null &&
      window.google !== undefined &&
      window.google.maps !== null &&
      window.google.maps !== undefined &&
      typeof window.google.maps.Map === "function"
    ) {
      initMap();
      return;
    }

    // Check for existing script
    const existingScript = document.querySelector(
      'script[src*="maps.googleapis.com"]',
    );
    if (existingScript !== null && existingScript !== undefined) {
      const waitForLoad = setInterval(() => {
        if (
          window.google !== null &&
          window.google !== undefined &&
          window.google.maps !== null &&
          window.google.maps !== undefined &&
          typeof window.google.maps.Map === "function"
        ) {
          clearInterval(waitForLoad);
          initMap();
        }
      }, 100);
      return;
    }

    // Load script
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
    script.async = true;
    script.onload = (): void => {
      setTimeout(initMap, 100);
    };
    script.onerror = (): void => {
      setError(t("map_load_failed"));
      setIsLoading(false);
    };
    document.head.appendChild(script);
  }, [t]);

  // Create markers
  useEffect(() => {
    if (
      mapInstance === null ||
      mapInstance === undefined ||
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
            map: mapInstance,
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
        mapInstance !== null &&
        mapInstance !== undefined
      ) {
        mapInstance.fitBounds(bounds, 60);
        google.maps.event.addListenerOnce(mapInstance, "idle", () => {
          const zoom = mapInstance?.getZoom();
          if (
            (zoom !== null && zoom !== undefined && !Number.isNaN(zoom)
              ? zoom
              : 0) > 15
          )
            mapInstance?.setZoom(15);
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

  if (error !== null && error !== undefined && error !== "") {
    return (
      <div className="h-full w-full rounded-xl border border-orange-500 bg-zinc-900 flex items-center justify-center">
        <div className="text-center p-6">
          <p className="text-red-400 font-medium mb-2">{error}</p>
          <p className="text-sm text-zinc-500">{t("map_check_config")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full rounded-xl overflow-hidden border border-orange-500">
      {isLoading === true ? (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-900 z-10">
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <span className="text-sm text-zinc-400">{t("loading_map")}</span>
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

function createMarkerIcon(
  color: string,
  rating: string,
  isSelected: boolean,
): google.maps.Symbol | google.maps.Icon {
  const size = isSelected ? 52 : 44;
  const height = isSelected ? 62 : 52;

  return {
    url: `data:image/svg+xml,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${height}" viewBox="0 0 44 52">
        <path d="M22 50 L4 28 Q0 20 4 10 Q10 0 22 0 Q34 0 40 10 Q44 20 40 28 Z" fill="${color}" stroke="${isSelected ? "#fff" : "#18181b"}" stroke-width="2"/>
        <circle cx="22" cy="18" r="12" fill="#18181b"/>
        <text x="22" y="22" text-anchor="middle" fill="${color}" font-size="11" font-weight="bold" font-family="system-ui">${rating}</text>
      </svg>
    `)}`,
    scaledSize: new google.maps.Size(size, height),
    anchor: new google.maps.Point(size / 2, height),
  };
}
