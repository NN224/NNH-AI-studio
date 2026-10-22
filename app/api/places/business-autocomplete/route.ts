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
    const query = searchParams.get("query");
    const location = searchParams.get("location");

    if ((query ?? "").trim() === "" || (query ?? "").length > 200) {
      return NextResponse.json({ predictions: [] });
    }

    const apiKey =
      process.env.GOOGLE_PLACES_API_KEY ??
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    if ((apiKey ?? "").trim() === "") {
      return NextResponse.json({ predictions: [] });
    }

    const url = new URL(
      "https://maps.googleapis.com/maps/api/place/autocomplete/json",
    );
    url.searchParams.set("input", query ?? "");
    url.searchParams.set("key", apiKey ?? "");
    url.searchParams.set("types", "establishment");

    if (location !== null && location !== "") {
      const [lat, lng] = location.split(",");
      if (lat !== undefined && lat !== "" && lng !== undefined && lng !== "") {
        url.searchParams.set("location", `${lat},${lng}`);
        url.searchParams.set("radius", "50000");
      }
    }

    const response = await fetch(url.toString());
    const data = await response.json();

    if (data.status === "OK" || data.status === "ZERO_RESULTS") {
      const predictions = (data.predictions ?? []).map(
        (p: {
          place_id: string;
          structured_formatting?: { main_text?: string };
          description?: string;
        }) => ({
          placeId: p.place_id,
          name: p.structured_formatting?.main_text ?? p.description ?? "",
          address: p.description ?? "",
        }),
      );

      return NextResponse.json({ predictions });
    }

    return NextResponse.json({ predictions: [] });
  } catch (error) {
    logError("Business autocomplete error:", error);
    return NextResponse.json({
      predictions: [],
      error: "Failed to fetch business suggestions",
    });
  }
}
