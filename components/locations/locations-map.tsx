"use client";

import { useEffect, useRef, useState, useCallback } from "react";

interface Location {
  id: string;
  locationName: string;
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

// Get marker color based on rating
function getMarkerColor(rating: string | null): string {
  const ratingNum = rating ? parseFloat(rating) : 0;
  if (ratingNum >= 4.5) return "#10b981"; // emerald
  if (ratingNum >= 4.0) return "#22c55e"; // green
  if (ratingNum >= 3.5) return "#eab308"; // yellow
  if (ratingNum >= 3.0) return "#f97316"; // orange
  return "#ef4444"; // red
}

// Dark map styles
const darkMapStyles = [
  { elementType: "geometry", stylers: [{ color: "#1a1a1a" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#1a1a1a" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#757575" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#2c2c2c" }] },
  { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#8a8a8a" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0e0e0e" }] },
  { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
];

export function LocationsMap({ 
  locations, 
  selectedLocationId, 
  onLocationSelect,
  onLocationHover 
}: LocationsMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [markers, setMarkers] = useState<Map<string, google.maps.marker.AdvancedMarkerElement>>(new Map());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load Google Maps using script tag
  useEffect(() => {
    const initMap = async () => {
      // Check if already loaded
      if (window.google?.maps) {
        createMap();
        return;
      }

      // Load the script
      const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
      if (!apiKey) {
        setError("Google Maps API key not configured");
        setIsLoading(false);
        return;
      }

      const script = document.createElement("script");
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,marker&v=weekly`;
      script.async = true;
      script.defer = true;
      
      script.onload = () => {
        createMap();
      };
      
      script.onerror = () => {
        setError("Failed to load Google Maps");
        setIsLoading(false);
      };

      document.head.appendChild(script);
    };

    const createMap = () => {
      if (!mapRef.current || !window.google?.maps) return;

      try {
        const mapInstance = new google.maps.Map(mapRef.current, {
          center: { lat: 25.2048, lng: 55.2708 }, // Dubai default
          zoom: 11,
          mapId: "locations-map-dark",
          disableDefaultUI: true,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          styles: darkMapStyles,
        });

        setMap(mapInstance);
        setIsLoading(false);
      } catch (err) {
        console.error("Error creating map:", err);
        setError("Failed to initialize map");
        setIsLoading(false);
      }
    };

    initMap();
  }, []);

  // Create/update markers when map or locations change
  useEffect(() => {
    if (!map || locations.length === 0 || !window.google?.maps) return;

    const geocoder = new google.maps.Geocoder();
    const bounds = new google.maps.LatLngBounds();
    const newMarkers = new Map<string, google.maps.marker.AdvancedMarkerElement>();

    // Clear existing markers
    markers.forEach(marker => marker.map = null);

    const createMarker = async (location: Location) => {
      // Build address string
      const addressParts: string[] = [];
      if (location.address?.addressLines?.length) {
        addressParts.push(...location.address.addressLines);
      }
      if (location.address?.locality) addressParts.push(location.address.locality);
      if (location.address?.administrativeArea) addressParts.push(location.address.administrativeArea);
      if (location.address?.regionCode) addressParts.push(location.address.regionCode);
      
      const addressString = addressParts.join(", ");
      if (!addressString) return;

      try {
        const result = await geocoder.geocode({ address: addressString });
        if (!result.results[0]) return;

        const position = result.results[0].geometry.location;
        bounds.extend(position);

        // Create custom marker element
        const markerContent = document.createElement("div");
        const color = getMarkerColor(location.averageRating);
        const rating = location.averageRating ? parseFloat(location.averageRating).toFixed(1) : "—";
        
        markerContent.innerHTML = `
          <div class="location-marker" data-id="${location.id}" style="
            display: flex;
            align-items: center;
            gap: 6px;
            background: #18181b;
            border: 2px solid ${color};
            border-radius: 24px;
            padding: 4px 10px 4px 4px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.5);
            cursor: pointer;
            transition: all 0.2s ease;
            transform-origin: bottom center;
          ">
            <div style="
              width: 28px;
              height: 28px;
              border-radius: 50%;
              background: ${location.metadata?.logoUrl ? `url(${location.metadata.logoUrl}) center/cover` : `linear-gradient(135deg, ${color}, ${color}88)`};
              display: flex;
              align-items: center;
              justify-content: center;
              font-weight: bold;
              color: white;
              font-size: 12px;
            ">${location.metadata?.logoUrl ? '' : location.locationName.charAt(0)}</div>
            <div style="
              display: flex;
              align-items: center;
              gap: 4px;
            ">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="${color}" stroke="none">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
              </svg>
              <span style="color: white; font-size: 12px; font-weight: 600;">${rating}</span>
            </div>
          </div>
        `;

        const marker = new google.maps.marker.AdvancedMarkerElement({
          map,
          position,
          content: markerContent,
          title: location.locationName,
        });

        // Add click listener
        marker.addListener("click", () => {
          onLocationSelect(location.id);
        });

        // Add hover listeners
        markerContent.addEventListener("mouseenter", () => {
          onLocationHover(location.id);
          markerContent.style.transform = "scale(1.1)";
          markerContent.style.zIndex = "1000";
        });

        markerContent.addEventListener("mouseleave", () => {
          onLocationHover(null);
          markerContent.style.transform = "scale(1)";
          markerContent.style.zIndex = "auto";
        });

        newMarkers.set(location.id, marker);
      } catch (error) {
        console.error("Geocoding error for:", location.locationName, error);
      }
    };

    // Create markers for all locations
    Promise.all(locations.map(createMarker)).then(() => {
      setMarkers(newMarkers);
      
      // Fit map to bounds if we have markers
      if (newMarkers.size > 0) {
        map.fitBounds(bounds, { padding: 50 });
        
        // Don't zoom in too much for single location
        const listener = google.maps.event.addListener(map, "idle", () => {
          if (map.getZoom()! > 15) map.setZoom(15);
          google.maps.event.removeListener(listener);
        });
      }
    });

    return () => {
      newMarkers.forEach(marker => marker.map = null);
    };
  }, [map, locations]);

  // Highlight selected marker
  useEffect(() => {
    markers.forEach((marker, id) => {
      const content = marker.content as HTMLElement;
      const markerDiv = content.querySelector(".location-marker") as HTMLElement;
      
      if (markerDiv) {
        if (id === selectedLocationId) {
          markerDiv.style.transform = "scale(1.15)";
          markerDiv.style.zIndex = "1000";
          markerDiv.style.boxShadow = "0 0 20px rgba(255, 107, 0, 0.5)";
        } else {
          markerDiv.style.transform = "scale(1)";
          markerDiv.style.zIndex = "auto";
          markerDiv.style.boxShadow = "0 4px 12px rgba(0,0,0,0.5)";
        }
      }
    });
  }, [selectedLocationId, markers]);

  if (error) {
    return (
      <div className="relative h-full w-full rounded-xl overflow-hidden border border-white/[0.06] bg-zinc-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-2">{error}</p>
          <p className="text-sm text-zinc-500">Please check your Google Maps API configuration</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full rounded-xl overflow-hidden border border-white/[0.06]">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-900 z-10">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <span className="text-sm text-zinc-400">Loading map...</span>
          </div>
        </div>
      )}
      <div ref={mapRef} className="h-full w-full" />
    </div>
  );
}
