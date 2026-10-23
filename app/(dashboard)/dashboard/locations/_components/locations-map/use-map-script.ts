"use client";

/// <reference types="@types/google.maps" />

import type React from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { logError } from "@/lib/logger";
import { darkMapStyles, mapState } from "./config";

// Load the Google Maps script once and initialize the (reused) map instance.
export function useMapScript(): {
  mapRef: React.RefObject<HTMLDivElement | null>;
  isLoading: boolean;
  error: string | null;
} {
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
      if (mapState.instance !== null && mapState.instance !== undefined) {
        mapRef.current.appendChild(mapState.instance.getDiv());
        setIsLoading(false);
        return;
      }

      try {
        mapState.instance = new google.maps.Map(mapRef.current, {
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

  return { mapRef, isLoading, error };
}
