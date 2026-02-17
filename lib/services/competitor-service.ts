import { db } from "@/lib/db";
import {
  competitorSnapshots,
  competitorTracking,
  locations,
} from "@/lib/db/schema";
import { and, desc, eq, gte } from "drizzle-orm";

// Google Places API base URL
const PLACES_API_BASE = "https://places.googleapis.com/v1/places";

export interface PlaceDetails {
  id: string;
  displayName: { text: string };
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  formattedAddress?: string;
  googleMapsUri?: string;
}

/**
 * Search for competitors using Google Places API.
 */
export async function searchCompetitors(
  query: string,
  locationBias: { lat: number; lng: number },
  radius: number = 5000,
): Promise<PlaceDetails[]> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (apiKey === null || apiKey === undefined || (apiKey ?? "") === "") {
    throw new Error("Google Places API key not configured");
  }

  const response = await fetch(`${PLACES_API_BASE}:searchText`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.rating,places.userRatingCount,places.priceLevel,places.formattedAddress,places.googleMapsUri",
    },
    body: JSON.stringify({
      textQuery: query,
      locationBias: {
        circle: {
          center: { latitude: locationBias.lat, longitude: locationBias.lng },
          radius,
        },
      },
      maxResultCount: 20,
    }),
  });

  if (!response.ok) {
    const error = (await response.json()) as {
      error?: { message?: string };
    };
    const errMsg =
      error?.error?.message !== null &&
      error?.error?.message !== undefined &&
      (error.error.message ?? "") !== ""
        ? (error.error.message ?? "")
        : "Failed to search places";
    throw new Error(errMsg);
  }

  const data = (await response.json()) as { places?: PlaceDetails[] };
  return Array.isArray(data.places) ? data.places : [];
}

/**
 * Get details for a specific place (competitor).
 */
export async function getCompetitorDetails(
  placeId: string,
): Promise<PlaceDetails | null> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (apiKey === null || apiKey === undefined || (apiKey ?? "") === "") {
    throw new Error("Google Places API key not configured");
  }

  const response = await fetch(`${PLACES_API_BASE}/${placeId}`, {
    headers: {
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "id,displayName,rating,userRatingCount,priceLevel,formattedAddress,googleMapsUri",
    },
  });

  if (!response.ok) {
    return null;
  }

  return response.json();
}

/**
 * Refresh competitor data and create a snapshot.
 */
export async function refreshCompetitorData(trackingId: string): Promise<void> {
  const competitor = await db.query.competitorTracking.findFirst({
    where: eq(competitorTracking.id, trackingId),
  });

  if (!competitor) {
    throw new Error("Competitor not found");
  }

  const details = await getCompetitorDetails(competitor.competitorPlaceId);
  if (!details) {
    throw new Error("Failed to fetch competitor details");
  }

  await db
    .update(competitorTracking)
    .set({
      currentRating: details.rating?.toString() ?? null,
      currentReviewCount: details.userRatingCount ?? 0,
      lastCheckedAt: new Date(),
    })
    .where(eq(competitorTracking.id, trackingId));

  await db.insert(competitorSnapshots).values({
    trackingId,
    rating: details.rating?.toString() ?? null,
    reviewCount: details.userRatingCount ?? 0,
    capturedAt: new Date(),
  });
}

/**
 * Get competitor comparison data for a location.
 */
export async function getCompetitorComparison(locationId: string): Promise<{
  yourBusiness: {
    name: string | null;
    rating: string | null;
    reviews: number;
  };
  competitors: Array<unknown>;
}> {
  const location = await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
  });

  if (!location) {
    throw new Error("Location not found");
  }

  const competitors = await db
    .select()
    .from(competitorTracking)
    .where(eq(competitorTracking.locationId, locationId));

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const competitorData = await Promise.all(
    competitors.map(async (comp) => {
      const snapshots = await db
        .select()
        .from(competitorSnapshots)
        .where(
          and(
            eq(competitorSnapshots.trackingId, comp.id),
            gte(competitorSnapshots.capturedAt, thirtyDaysAgo),
          ),
        )
        .orderBy(desc(competitorSnapshots.capturedAt));

      return {
        ...comp,
        snapshots,
        trend: calculateTrend(snapshots),
      };
    }),
  );

  return {
    yourBusiness: {
      name: location.locationName,
      rating: location.averageRating,
      reviews: location.totalReviewCount ?? 0,
    },
    competitors: competitorData,
  };
}

function calculateTrend(
  snapshots: Array<{ rating: string | null }>,
): "up" | "down" | "stable" {
  // Handle edge cases
  if (
    snapshots === null ||
    snapshots === undefined ||
    !Array.isArray(snapshots) ||
    snapshots.length < 2
  )
    return "stable";

  const latestRating = snapshots[0]?.rating;
  const oldestRating = snapshots[snapshots.length - 1]?.rating;

  // Return stable if either rating is null or undefined
  if (
    (latestRating ?? "") === "" ||
    (oldestRating ?? "") === "" ||
    latestRating === null ||
    latestRating === undefined ||
    oldestRating === null ||
    oldestRating === undefined
  )
    return "stable";

  const latest = parseFloat(latestRating);
  const oldest = parseFloat(oldestRating);

  // Handle NaN cases
  if (isNaN(latest) || isNaN(oldest)) return "stable";

  if (latest > oldest) return "up";
  if (latest < oldest) return "down";
  return "stable";
}
