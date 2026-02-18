import { NextRequest, NextResponse } from "next/server";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";

// Google Places API for autocomplete
export async function GET(
  request: NextRequest,
): Promise<NextResponse<Record<string, unknown>>> {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get("query");
    const region = searchParams.get("region") ?? "AE";

    if ((query ?? "").trim() === "") {
      return NextResponse.json({ predictions: [] });
    }

    const apiKey =
      process.env.GOOGLE_PLACES_API_KEY ??
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    if ((apiKey ?? "").trim() === "") {
      // Return fallback suggestions if no API key
      return NextResponse.json({
        predictions: getFallbackSuggestions(query ?? "", region),
      });
    }

    // Call Google Places Autocomplete API
    const url = new URL(
      "https://maps.googleapis.com/maps/api/place/autocomplete/json",
    );
    url.searchParams.set("input", query ?? "");
    url.searchParams.set("key", apiKey ?? "");
    url.searchParams.set("types", "(regions)"); // Cities, regions, etc.
    url.searchParams.set("components", `country:${region.toLowerCase()}`);

    const response = await fetch(url.toString());
    const data = await response.json();

    if (data.status === "OK" || data.status === "ZERO_RESULTS") {
      const predictions = (data.predictions ?? []).map(
        (p: {
          place_id: string;
          structured_formatting?: {
            main_text?: string;
          };
          description?: string;
        }) => ({
          placeId: p.place_id,
          placeName: p.structured_formatting?.main_text ?? p.description ?? "",
          description: p.description,
        }),
      );

      return NextResponse.json({ predictions });
    }

    // Fallback on error
    return NextResponse.json({
      predictions: getFallbackSuggestions(query ?? "", region),
    });
  } catch (error) {
    logError("Places autocomplete error:", error);
    return NextResponse.json({
      predictions: [],
      error: "Failed to fetch places",
    });
  }
}

// Fallback suggestions when API is not available
function getFallbackSuggestions(
  query: string,
  region: string,
): Array<{ placeId: string; placeName: string; description: string }> {
  const uaeAreas = [
    { placeId: "uae-dubai", placeName: "Dubai", description: "Dubai, UAE" },
    {
      placeId: "uae-abudhabi",
      placeName: "Abu Dhabi",
      description: "Abu Dhabi, UAE",
    },
    {
      placeId: "uae-sharjah",
      placeName: "Sharjah",
      description: "Sharjah, UAE",
    },
    { placeId: "uae-ajman", placeName: "Ajman", description: "Ajman, UAE" },
    {
      placeId: "uae-rak",
      placeName: "Ras Al Khaimah",
      description: "Ras Al Khaimah, UAE",
    },
    {
      placeId: "uae-fujairah",
      placeName: "Fujairah",
      description: "Fujairah, UAE",
    },
    {
      placeId: "uae-uaq",
      placeName: "Umm Al Quwain",
      description: "Umm Al Quwain, UAE",
    },
    { placeId: "uae-alain", placeName: "Al Ain", description: "Al Ain, UAE" },
    // Dubai areas
    {
      placeId: "dubai-downtown",
      placeName: "Downtown Dubai",
      description: "Downtown Dubai, Dubai",
    },
    {
      placeId: "dubai-marina",
      placeName: "Dubai Marina",
      description: "Dubai Marina, Dubai",
    },
    {
      placeId: "dubai-jbr",
      placeName: "JBR",
      description: "Jumeirah Beach Residence, Dubai",
    },
    {
      placeId: "dubai-businessbay",
      placeName: "Business Bay",
      description: "Business Bay, Dubai",
    },
    { placeId: "dubai-deira", placeName: "Deira", description: "Deira, Dubai" },
    {
      placeId: "dubai-burjuman",
      placeName: "Bur Dubai",
      description: "Bur Dubai, Dubai",
    },
    {
      placeId: "dubai-jumeirah",
      placeName: "Jumeirah",
      description: "Jumeirah, Dubai",
    },
    {
      placeId: "dubai-alquoz",
      placeName: "Al Quoz",
      description: "Al Quoz, Dubai",
    },
    {
      placeId: "dubai-albarsha",
      placeName: "Al Barsha",
      description: "Al Barsha, Dubai",
    },
    {
      placeId: "dubai-silicon",
      placeName: "Dubai Silicon Oasis",
      description: "Silicon Oasis, Dubai",
    },
    {
      placeId: "dubai-sports",
      placeName: "Dubai Sports City",
      description: "Sports City, Dubai",
    },
    {
      placeId: "dubai-alaweer",
      placeName: "Al Aweer",
      description: "Al Aweer, Dubai",
    },
  ];

  const saAreas = [
    {
      placeId: "sa-riyadh",
      placeName: "Riyadh",
      description: "Riyadh, Saudi Arabia",
    },
    {
      placeId: "sa-jeddah",
      placeName: "Jeddah",
      description: "Jeddah, Saudi Arabia",
    },
    {
      placeId: "sa-makkah",
      placeName: "Makkah",
      description: "Makkah, Saudi Arabia",
    },
    {
      placeId: "sa-madinah",
      placeName: "Madinah",
      description: "Madinah, Saudi Arabia",
    },
    {
      placeId: "sa-dammam",
      placeName: "Dammam",
      description: "Dammam, Saudi Arabia",
    },
    {
      placeId: "sa-khobar",
      placeName: "Al Khobar",
      description: "Al Khobar, Saudi Arabia",
    },
  ];

  const areas = region === "SA" ? saAreas : uaeAreas;
  const lowerQuery = query.toLowerCase();

  return areas.filter(
    (area) =>
      area.placeName.toLowerCase().includes(lowerQuery) ||
      area.description.toLowerCase().includes(lowerQuery),
  );
}
