import { NextRequest, NextResponse } from "next/server";
import { logError } from "@/lib/logger";
import { applyRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // Public endpoint spending a paid Google Places key — throttle per IP
    const rateLimited = await applyRateLimit(getClientIp(request), "public");
    if (rateLimited) {
      return rateLimited;
    }

    const searchParams = request.nextUrl.searchParams;
    const placeId = searchParams.get("placeId");

    if (placeId === null || placeId === "") {
      return NextResponse.json(
        { error: "placeId is required" },
        { status: 400 },
      );
    }

    const apiKey =
      process.env.GOOGLE_PLACES_API_KEY ??
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    if ((apiKey ?? "").trim() === "") {
      return NextResponse.json(
        { error: "Google Places API key not configured" },
        { status: 500 },
      );
    }

    const fields = [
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
      "url",
    ].join(",");

    const url = new URL(
      "https://maps.googleapis.com/maps/api/place/details/json",
    );
    url.searchParams.set("place_id", placeId);
    url.searchParams.set("key", apiKey ?? "");
    url.searchParams.set("fields", fields);

    const response = await fetch(url.toString());
    const data = await response.json();

    if (
      data.status !== "OK" ||
      data.result === undefined ||
      data.result === null
    ) {
      return NextResponse.json({ error: "Place not found" }, { status: 404 });
    }

    const r = data.result;

    return NextResponse.json({
      placeId,
      name: r.name ?? "",
      address: r.formatted_address ?? "",
      phone: r.formatted_phone_number ?? null,
      rating: r.rating ?? null,
      reviewCount: r.user_ratings_total ?? null,
      photoCount: r.photos?.length ?? 0,
      hasWebsite: Boolean(r.website),
      hasHours: Boolean(r.opening_hours?.periods),
      website: r.website ?? null,
      googleMapsUrl: r.url ?? null,
      types: r.types ?? [],
      isOpen: r.opening_hours?.open_now ?? null,
    });
  } catch (error) {
    logError("Place details error:", error);
    return NextResponse.json(
      { error: "Failed to fetch place details" },
      { status: 500 },
    );
  }
}
