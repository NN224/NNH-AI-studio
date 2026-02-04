/**
 * NNH AI Studio - Google Places API Integration
 *
 * Fetches competitor data from Google Places API
 */

import { logError } from "@/lib/logger/newrelic";

const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY;

interface PlaceSearchResult {
  placeId: string;
  name: string;
  address: string;
  rating?: number;
  userRatingsTotal?: number;
  priceLevel?: number;
  businessStatus?: string;
  types?: string[];
}

interface PlaceDetails {
  name: string;
  placeId: string;
  address: string;
  phone?: string;
  website?: string;
  rating: number;
  reviewCount: number;
  priceLevel?: number;
  businessStatus: string;
  photos?: number;
  hours?: Record<string, string>;
  types?: string[];
}

/**
 * Search for nearby places
 */
export async function searchNearbyPlaces(
  latitude: number,
  longitude: number,
  keyword: string,
  radius: number = 5000,
): Promise<PlaceSearchResult[]> {
  if (!GOOGLE_PLACES_API_KEY) {
    console.warn("[GooglePlaces] API key not configured");
    return [];
  }

  try {
    const url = new URL(
      "https://maps.googleapis.com/maps/api/place/nearbysearch/json",
    );
    url.searchParams.set("location", `${latitude},${longitude}`);
    url.searchParams.set("radius", radius.toString());
    url.searchParams.set("keyword", keyword);
    url.searchParams.set("key", GOOGLE_PLACES_API_KEY);

    const response = await fetch(url.toString());
    const data = await response.json();

    if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
      logError("[GooglePlaces] Search error:", data.status, data.error_message);
      return [];
    }

    return (data.results || []).map((place: Record<string, unknown>) => ({
      placeId: place.place_id as string,
      name: place.name as string,
      address: place.vicinity as string,
      rating: place.rating as number | undefined,
      userRatingsTotal: place.user_ratings_total as number | undefined,
      priceLevel: place.price_level as number | undefined,
      businessStatus: place.business_status as string | undefined,
      types: place.types as string[] | undefined,
    }));
  } catch (error) {
    logError("[GooglePlaces] Search failed:", error);
    return [];
  }
}

/**
 * Search places by text query
 */
export async function searchPlacesByText(
  query: string,
  location?: { lat: number; lng: number },
): Promise<PlaceSearchResult[]> {
  if (!GOOGLE_PLACES_API_KEY) {
    console.warn("[GooglePlaces] API key not configured");
    return [];
  }

  try {
    const url = new URL(
      "https://maps.googleapis.com/maps/api/place/textsearch/json",
    );
    url.searchParams.set("query", query);
    url.searchParams.set("key", GOOGLE_PLACES_API_KEY);

    if (location) {
      url.searchParams.set("location", `${location.lat},${location.lng}`);
      url.searchParams.set("radius", "10000");
    }

    const response = await fetch(url.toString());
    const data = await response.json();

    if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
      logError("[GooglePlaces] Text search error:", data.status);
      return [];
    }

    return (data.results || []).map((place: Record<string, unknown>) => ({
      placeId: place.place_id as string,
      name: place.name as string,
      address: place.formatted_address as string,
      rating: place.rating as number | undefined,
      userRatingsTotal: place.user_ratings_total as number | undefined,
      priceLevel: place.price_level as number | undefined,
      businessStatus: place.business_status as string | undefined,
      types: place.types as string[] | undefined,
    }));
  } catch (error) {
    logError("[GooglePlaces] Text search failed:", error);
    return [];
  }
}

/**
 * Get detailed place information
 */
export async function getPlaceDetails(
  placeId: string,
): Promise<PlaceDetails | null> {
  if (!GOOGLE_PLACES_API_KEY) {
    console.warn("[GooglePlaces] API key not configured");
    return null;
  }

  try {
    const url = new URL(
      "https://maps.googleapis.com/maps/api/place/details/json",
    );
    url.searchParams.set("place_id", placeId);
    url.searchParams.set(
      "fields",
      "name,place_id,formatted_address,formatted_phone_number,website,rating,user_ratings_total,price_level,business_status,photos,opening_hours,types",
    );
    url.searchParams.set("key", GOOGLE_PLACES_API_KEY);

    const response = await fetch(url.toString());
    const data = await response.json();

    if (data.status !== "OK") {
      logError("[GooglePlaces] Details error:", data.status);
      return null;
    }

    const result = data.result;

    // Parse opening hours
    const hours: Record<string, string> = {};
    if (result.opening_hours?.weekday_text) {
      for (const day of result.opening_hours.weekday_text) {
        const [dayName, ...hoursArr] = day.split(": ");
        hours[dayName] = hoursArr.join(": ");
      }
    }

    return {
      name: result.name,
      placeId: result.place_id,
      address: result.formatted_address,
      phone: result.formatted_phone_number,
      website: result.website,
      rating: result.rating || 0,
      reviewCount: result.user_ratings_total || 0,
      priceLevel: result.price_level,
      businessStatus: result.business_status || "OPERATIONAL",
      photos: result.photos?.length || 0,
      hours,
      types: result.types,
    };
  } catch (error) {
    logError("[GooglePlaces] Get details failed:", error);
    return null;
  }
}

/**
 * Find competitors for a business
 */
export async function findCompetitors(
  businessName: string,
  businessAddress: string,
  category?: string,
  maxResults: number = 10,
): Promise<PlaceSearchResult[]> {
  // Extract location from address (simplified - in production, use Geocoding API)
  const searchQuery = category
    ? `${category} near ${businessAddress}`
    : `businesses similar to ${businessName} near ${businessAddress}`;

  const results = await searchPlacesByText(searchQuery);

  // Filter out the business itself and limit results
  return results
    .filter(
      (place) =>
        place.name.toLowerCase() !== businessName.toLowerCase() &&
        place.rating !== undefined,
    )
    .slice(0, maxResults);
}

/**
 * Batch fetch place details
 */
export async function batchGetPlaceDetails(
  placeIds: string[],
): Promise<Map<string, PlaceDetails | null>> {
  const results = new Map<string, PlaceDetails | null>();

  // Process in parallel with rate limiting (10 per batch)
  const batchSize = 10;
  for (let i = 0; i < placeIds.length; i += batchSize) {
    const batch = placeIds.slice(i, i + batchSize);
    const promises = batch.map((id) => getPlaceDetails(id));
    const batchResults = await Promise.all(promises);

    batch.forEach((id, index) => {
      results.set(id, batchResults[index]);
    });

    // Rate limit: wait 100ms between batches
    if (i + batchSize < placeIds.length) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }

  return results;
}

/**
 * Check if Google Places API is configured
 */
export function isGooglePlacesConfigured(): boolean {
  return Boolean(GOOGLE_PLACES_API_KEY);
}
