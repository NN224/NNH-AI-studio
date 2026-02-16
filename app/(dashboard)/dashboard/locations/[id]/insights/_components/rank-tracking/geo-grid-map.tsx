"use client";

// Interactive Google Maps visualization for geo-grid rank tracking
// Shows colored circle markers with ranks, grid lines, heatmap circles,
// and a center business pin on a dark-themed Google Map.

import { useEffect, useRef, useState, memo, useCallback } from "react";
import { MapIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { logError } from "@/lib/logger";

// ============================================================================
// Types
// ============================================================================

interface GridPoint {
  lat: number;
  lng: number;
  rank: number | null;
}

interface GeoGridMapProps {
  points: GridPoint[];
  center: { lat: number; lng: number };
  gridSize: number;
  className?: string;
  onError?: () => void;
}

// Google Maps types — accessed via runtime global, not @types/google.maps,
// to avoid triple-slash-reference issues in client components.
interface GmWindow extends Window {
  google?: {
    maps: {
      Map: new (
        el: HTMLElement,
        opts: Record<string, unknown>,
      ) => GmMapInstance;
      Marker: new (opts: Record<string, unknown>) => GmOverlay;
      Circle: new (opts: Record<string, unknown>) => GmOverlay;
      LatLngBounds: new () => GmBounds;
      Size: new (w: number, h: number) => { width: number; height: number };
      Point: new (x: number, y: number) => { x: number; y: number };
    };
  };
}

interface GmMapInstance {
  setCenter: (c: { lat: number; lng: number }) => void;
  fitBounds: (b: GmBounds, p: Record<string, number>) => void;
}

interface GmBounds {
  extend: (pt: { lat: number; lng: number }) => void;
}

interface GmOverlay {
  setMap: (map: GmMapInstance | null) => void;
}

// ============================================================================
// Dark Map Styles (matching app zinc theme)
// ============================================================================

const DARK_STYLES = [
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
] as const;

// ============================================================================
// Rank Color Helpers
// ============================================================================

function rankHex(rank: number | null): string {
  if (rank === null) return "#52525b";
  if (rank <= 3) return "#10b981";
  if (rank <= 10) return "#f59e0b";
  if (rank <= 20) return "#f97316";
  return "#71717a"; // 20+ = gray ("Out")
}

function rankStrokeHex(rank: number | null): string {
  if (rank === null) return "#3f3f46";
  if (rank <= 3) return "#065f46";
  if (rank <= 10) return "#92400e";
  if (rank <= 20) return "#9a3412";
  return "#52525b";
}

function rankTextHex(rank: number | null): string {
  if (rank === null) return "#d4d4d8";
  if (rank > 3 && rank <= 10) return "#18181b";
  return "#ffffff";
}

// ============================================================================
// SVG Icon Generators
// ============================================================================

interface MarkerIcon {
  url: string;
  scaledSize: { width: number; height: number };
  anchor: { x: number; y: number };
}

/** Generate a 4-pointed star SVG path with `n` points. */
function starPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  numPoints: number,
): string {
  const parts: string[] = [];
  const total = numPoints * 2;
  for (let i = 0; i < total; i++) {
    const angle = (Math.PI / numPoints) * i - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    parts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return parts.join(" ") + " Z";
}

function createRankIcon(rank: number | null, size: number): MarkerIcon {
  const bg = rankHex(rank);
  const stroke = rankStrokeHex(rank);
  const fg = rankTextHex(rank);
  const label = rank === null ? "–" : rank > 20 ? "20+" : String(rank);
  const isWideLabel = label.length > 2;
  const fs = isWideLabel ? Math.round(size * 0.28) : Math.round(size * 0.38);
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size / 2 - 1;
  const innerR = outerR * 0.55;
  const d = starPath(cx, cy, outerR, innerR, 4);

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">`,
    `<path d="${d}" fill="${bg}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/>`,
    `<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central"`,
    ` font-family="system-ui,-apple-system,sans-serif" font-size="${fs}" font-weight="700" fill="${fg}">${label}</text>`,
    `</svg>`,
  ].join("");

  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: { width: size, height: size },
    anchor: { x: size / 2, y: size / 2 },
  };
}

function createCenterPinIcon(): MarkerIcon {
  const w = 40;
  const h = 52;

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`,
    `<path d="M20 2 C9.507 2 1 10.507 1 21 C1 33 20 50 20 50 C20 50 39 33 39 21 C39 10.507 30.493 2 20 2Z" `,
    `fill="#6366f1" stroke="#4338ca" stroke-width="2"/>`,
    `<circle cx="20" cy="20" r="8" fill="white"/>`,
    `<circle cx="20" cy="20" r="4" fill="#6366f1"/>`,
    `</svg>`,
  ].join("");

  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: { width: w, height: h },
    anchor: { x: w / 2, y: h - 2 },
  };
}

// ============================================================================
// Geometry Helpers
// ============================================================================

/** Haversine distance between two adjacent grid points in meters */
function calcSpacingMeters(points: GridPoint[]): number {
  if (points.length < 2) return 500;
  const p0 = points[0];
  const p1 = points[1];
  const R = 6371000;
  const dLat = ((p1.lat - p0.lat) * Math.PI) / 180;
  const dLng = ((p1.lng - p0.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((p0.lat * Math.PI) / 180) *
      Math.cos((p1.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getMarkerSize(gridSize: number): number {
  if (gridSize <= 3) return 52;
  if (gridSize <= 5) return 44;
  if (gridSize <= 7) return 38;
  return 32;
}

// ============================================================================
// Google Maps API Helpers
// ============================================================================

function gmWindow(): GmWindow {
  return window as unknown as GmWindow;
}

function isMapsReady(): boolean {
  const w = gmWindow();
  // Check not just google object, but that maps.Map constructor is available
  return (
    w.google !== undefined &&
    w.google !== null &&
    w.google.maps !== undefined &&
    w.google.maps !== null &&
    typeof w.google.maps.Map === "function"
  );
}

function getMapsApi(): NonNullable<GmWindow["google"]>["maps"] | null {
  const g = gmWindow().google;
  if (g === undefined || g === null) return null;
  return g.maps;
}

/** Unique callback name for Google Maps API initialization */
const MAPS_CALLBACK_NAME = "__geoGridMapsCallback";

function loadMapsScript(apiKey: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (isMapsReady()) {
      resolve();
      return;
    }

    const existing = document.querySelector(
      'script[src*="maps.googleapis.com"]',
    );
    if (existing !== null) {
      // Script exists, poll until Maps is fully ready
      const pollId = setInterval((): void => {
        if (isMapsReady()) {
          clearInterval(pollId);
          resolve();
        }
      }, 50);
      const timeoutId = setTimeout((): void => {
        clearInterval(pollId);
        reject(new Error("Google Maps load timeout"));
      }, 15000);
      existing.addEventListener("error", (): void => {
        clearInterval(pollId);
        clearTimeout(timeoutId);
        reject(new Error("Google Maps script error"));
      });
      return;
    }

    // Define global callback for Google Maps to call when ready
    const w = window as unknown as Window & {
      [MAPS_CALLBACK_NAME]?: () => void;
    };
    w[MAPS_CALLBACK_NAME] = (): void => {
      // Clean up callback
      delete w[MAPS_CALLBACK_NAME];
      // Final verification that Map constructor is available
      if (isMapsReady()) {
        resolve();
      } else {
        reject(new Error("Google Maps loaded but Map constructor unavailable"));
      }
    };

    const script = document.createElement("script");
    // Use callback parameter instead of loading=async for reliable initialization
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&callback=${MAPS_CALLBACK_NAME}`;
    script.async = true;
    script.defer = true;
    script.onerror = (): void => {
      delete w[MAPS_CALLBACK_NAME];
      reject(new Error("Failed to load Google Maps"));
    };

    // Timeout fallback
    const timeoutId = setTimeout((): void => {
      if (!isMapsReady()) {
        delete w[MAPS_CALLBACK_NAME];
        reject(new Error("Google Maps load timeout"));
      }
    }, 15000);

    // Clear timeout if callback fires successfully
    const originalCallback = w[MAPS_CALLBACK_NAME];
    w[MAPS_CALLBACK_NAME] = (): void => {
      clearTimeout(timeoutId);
      originalCallback?.();
    };

    document.head.appendChild(script);
  });
}

/** Convert our MarkerIcon to a Google Maps Icon object */
function toGmIcon(
  icon: MarkerIcon,
  maps: NonNullable<GmWindow["google"]>["maps"],
): Record<string, unknown> {
  return {
    url: icon.url,
    scaledSize: new maps.Size(icon.scaledSize.width, icon.scaledSize.height),
    anchor: new maps.Point(icon.anchor.x, icon.anchor.y),
  };
}

// ============================================================================
// Component
// ============================================================================

export const GeoGridMap = memo(function GeoGridMap({
  points,
  center,
  gridSize,
  className,
  onError,
}: GeoGridMapProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<GmMapInstance | null>(null);
  const overlaysRef = useRef<GmOverlay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const clearOverlays = useCallback((): void => {
    overlaysRef.current.forEach((o) => o.setMap(null));
    overlaysRef.current = [];
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function init(): Promise<void> {
      const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
      if (apiKey === undefined || apiKey === null || apiKey === "") {
        setError("Maps API key not configured");
        setLoading(false);
        onError?.();
        return;
      }

      try {
        await loadMapsScript(apiKey);
      } catch (err) {
        if (cancelled) return;
        logError("[GeoGridMap] Script load failed:", err);
        setError("Failed to load map");
        setLoading(false);
        onError?.();
        return;
      }

      if (cancelled || containerRef.current === null) return;

      const maps = getMapsApi();
      if (maps === null) {
        setError("Google Maps not available");
        setLoading(false);
        onError?.();
        return;
      }

      // Verify Map constructor is available (defensive check)
      if (typeof maps.Map !== "function") {
        logError("[GeoGridMap] maps.Map is not a constructor");
        setError("Google Maps not initialized correctly");
        setLoading(false);
        onError?.();
        return;
      }

      // Clean up previous render
      clearOverlays();

      // Create or reuse map instance
      try {
        if (mapRef.current === null) {
          mapRef.current = new maps.Map(containerRef.current, {
            center,
            zoom: 13,
            styles: DARK_STYLES,
            disableDefaultUI: true,
            zoomControl: true,
            zoomControlOptions: { position: 6 }, // LEFT_BOTTOM
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
            backgroundColor: "#18181b",
            gestureHandling: "cooperative",
            keyboardShortcuts: false,
          });
        } else {
          mapRef.current.setCenter(center);
        }

        const map = mapRef.current;
        const bounds = new maps.LatLngBounds();
        const mSize = getMarkerSize(gridSize);
        const spacing = calcSpacingMeters(points);

        // ── Layer 1: Heatmap circles (background glow) ──
        points.forEach((pt) => {
          if (pt.rank === null) return;

          const circle = new maps.Circle({
            map,
            center: { lat: pt.lat, lng: pt.lng },
            radius: spacing * 0.6,
            fillColor: rankHex(pt.rank),
            fillOpacity: pt.rank <= 3 ? 0.3 : pt.rank <= 10 ? 0.22 : 0.15,
            strokeColor: rankHex(pt.rank),
            strokeOpacity: 0.1,
            strokeWeight: 1,
            clickable: false,
            zIndex: 1,
          });
          overlaysRef.current.push(circle);
        });

        // ── Layer 2: Rank markers (stars) ──
        points.forEach((pt) => {
          const marker = new maps.Marker({
            map,
            position: { lat: pt.lat, lng: pt.lng },
            icon: toGmIcon(createRankIcon(pt.rank, mSize), maps),
            zIndex: 10,
            title:
              pt.rank !== null
                ? `Rank #${pt.rank}`
                : "Not ranking at this point",
            optimized: true,
          });
          overlaysRef.current.push(marker);
          bounds.extend({ lat: pt.lat, lng: pt.lng });
        });

        // ── Layer 3: Business center pin (offset slightly above center) ──
        // Offset the pin up a tiny bit so it doesn't fully cover the center
        // rank marker — keeps both visible.
        const pinOffset = spacing * 0.00015;
        const centerPin = new maps.Marker({
          map,
          position: { lat: center.lat + pinOffset, lng: center.lng },
          icon: toGmIcon(createCenterPinIcon(), maps),
          zIndex: 20,
          title: "Your business location",
        });
        overlaysRef.current.push(centerPin);

        // Auto-fit to show all points with padding
        if (points.length > 0) {
          map.fitBounds(bounds, { top: 50, right: 50, bottom: 50, left: 50 });
        }

        if (!cancelled) setLoading(false);
      } catch (mapErr) {
        if (cancelled) return;
        logError("[GeoGridMap] Map initialization error:", mapErr);
        setError("Failed to initialize map");
        setLoading(false);
        onError?.();
      }
    }

    void init();

    return (): void => {
      cancelled = true;
    };
  }, [points, center, gridSize, onError, clearOverlays]);

  // Cleanup on unmount
  useEffect((): (() => void) => {
    return (): void => {
      clearOverlays();
    };
  }, [clearOverlays]);

  if (error !== null) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-zinc-950/50 rounded-xl",
          className,
        )}
      >
        <div className="text-center text-zinc-500 p-8">
          <MapIcon className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("relative rounded-xl overflow-hidden", className)}>
      {loading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-zinc-950">
          <Skeleton className="w-full h-full" />
        </div>
      )}
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
});
