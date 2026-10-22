import { NextRequest, NextResponse } from "next/server";
import { logError } from "@/lib/logger";
import { applyRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  buildComparison,
  pickComparableType,
  TOP_COUNT,
  usableNeighbours,
  type Comparison,
  type Neighbour,
} from "@/lib/venue-check/compare";

export const dynamic = "force-dynamic";

const PLACES = "https://maps.googleapis.com/maps/api/place";
const RADIUS_M = 2000;
const CACHE_MAX_ENTRIES = 500;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
// shortcut: per-process cache, not shared across replicas or restarts; move to Redis if we scale out.
const cache = new Map<string, { expiresAt: number; body: VenueCheckResponse }>();

export interface VenueCheckResponse {
  placeId: string;
  name: string;
  address: string;
  rating: number | null;
  reviewCount: number;
  hasPhone: boolean;
  hasWebsite: boolean;
  hasHours: boolean;
  /** Places returns at most 10 photos, so this can only say "10 or more". */
  photoCount: number;
  businessStatus: string;
  comparison: Comparison | null;
}

interface PlacesReview {
  time?: number;
}

interface PlacesResult {
  place_id?: string;
  name?: string;
  formatted_address?: string;
  formatted_phone_number?: string;
  rating?: number;
  user_ratings_total?: number;
  photos?: unknown[];
  opening_hours?: { periods?: unknown[] };
  website?: string;
  types?: string[];
  business_status?: string;
  geometry?: { location?: { lat: number; lng: number } };
  reviews?: PlacesReview[];
}

async function places<T>(path: string, params: Record<string, string>, key: string): Promise<T> {
  const url = new URL(`${PLACES}/${path}/json`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("key", key);
  const res = await fetch(url.toString());
  return (await res.json()) as T;
}

function newestReviewAt(reviews: PlacesReview[] | undefined): number | null {
  const times = (reviews ?? []).flatMap((r) => (typeof r.time === "number" ? [r.time * 1000] : []));
  return times.length === 0 ? null : Math.max(...times);
}

/** Newest review of one place; one failed lookup must not sink the whole check. */
async function fetchNewestReview(placeId: string, key: string): Promise<number | null> {
  try {
    const data = await places<{ result?: PlacesResult }>(
      "details",
      { place_id: placeId, fields: "reviews", reviews_sort: "newest", reviews_no_translations: "true" },
      key,
    );
    return newestReviewAt(data.result?.reviews);
  } catch {
    return null;
  }
}

async function compareWithNeighbours(
  r: PlacesResult,
  placeId: string,
  key: string,
): Promise<Comparison | null> {
  const type = pickComparableType(r.types ?? []);
  const location = r.geometry?.location;
  if (type === null || location === undefined) return null;

  // shortcut: first results page only (20 places, by prominence); add next_page_token if 2 km gets crowded.
  const nearby = await places<{ status?: string; results?: PlacesResult[] }>(
    "nearbysearch",
    { location: `${location.lat},${location.lng}`, radius: String(RADIUS_M), type },
    key,
  );
  if (nearby.status !== "OK" && nearby.status !== "ZERO_RESULTS") return null;

  const neighbours = usableNeighbours(
    placeId,
    (nearby.results ?? []).map(
      (x): Neighbour => ({
        placeId: x.place_id ?? "",
        name: x.name ?? "",
        rating: x.rating ?? null,
        reviewCount: x.user_ratings_total ?? 0,
        businessStatus: x.business_status,
      }),
    ),
  );

  const top = [...neighbours].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, TOP_COUNT);
  const topTimes = await Promise.all(top.map((n) => fetchNewestReview(n.placeId, key)));

  return buildComparison(
    {
      placeId,
      rating: r.rating ?? null,
      reviewCount: r.user_ratings_total ?? 0,
      newestReviewAt: newestReviewAt(r.reviews),
    },
    type,
    neighbours,
    new Map(top.map((n, i) => [n.placeId, topTimes[i] ?? null])),
    Date.now(),
  );
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // Public endpoint spending a paid Google Places key (up to 5 calls per check).
    const rateLimited = await applyRateLimit(getClientIp(request), "strict");
    if (rateLimited) return rateLimited;

    const placeId = request.nextUrl.searchParams.get("placeId") ?? "";
    if (placeId === "" || placeId.length > 300) {
      return NextResponse.json({ error: "placeId is required" }, { status: 400 });
    }

    const cached = cache.get(placeId);
    if (cached !== undefined && cached.expiresAt > Date.now()) {
      return NextResponse.json(cached.body);
    }

    const key = process.env.GOOGLE_PLACES_API_KEY ?? process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
    if (key.trim() === "") {
      return NextResponse.json({ error: "Google Places API key not configured" }, { status: 500 });
    }

    const details = await places<{ status?: string; result?: PlacesResult }>(
      "details",
      {
        place_id: placeId,
        fields: [
          "name",
          "formatted_address",
          "formatted_phone_number",
          "rating",
          "user_ratings_total",
          "photos",
          "opening_hours",
          "website",
          "types",
          "business_status",
          "geometry",
          "reviews",
        ].join(","),
        reviews_sort: "newest",
        reviews_no_translations: "true",
      },
      key,
    );
    const r = details.result;
    if (details.status !== "OK" || r === undefined) {
      return NextResponse.json({ error: "Place not found" }, { status: 404 });
    }

    let comparison: Comparison | null = null;
    try {
      comparison = await compareWithNeighbours(r, placeId, key);
    } catch (error) {
      // The basics are still worth showing without the neighbours.
      logError("Venue check comparison failed:", error);
    }

    const body: VenueCheckResponse = {
      placeId,
      name: r.name ?? "",
      address: r.formatted_address ?? "",
      rating: r.rating ?? null,
      reviewCount: r.user_ratings_total ?? 0,
      hasPhone: Boolean(r.formatted_phone_number),
      hasWebsite: Boolean(r.website),
      hasHours: Boolean(r.opening_hours?.periods),
      photoCount: r.photos?.length ?? 0,
      businessStatus: r.business_status ?? "OPERATIONAL",
      comparison,
    };

    cache.delete(placeId);
    if (cache.size >= CACHE_MAX_ENTRIES) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
    cache.set(placeId, { expiresAt: Date.now() + CACHE_TTL_MS, body });

    return NextResponse.json(body);
  } catch (error) {
    logError("Venue check error:", error);
    return NextResponse.json({ error: "Failed to check venue" }, { status: 500 });
  }
}
