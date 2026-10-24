/// <reference types="@types/google.maps" />

// Shared config, types and module-level state for the dashboard locations map.

export interface Location {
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

export function getMarkerColor(rating: string | null): string {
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

// Store map instance outside component to persist (client-side navigations
// keep reusing the same map node).
export const mapState: { instance: google.maps.Map | null } = {
  instance: null,
};
export const markersMap: Map<string, google.maps.Marker> = new Map();

export function createMarkerIcon(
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
