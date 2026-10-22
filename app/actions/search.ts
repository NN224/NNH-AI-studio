// app/actions/search.ts
"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { googleCategories } from "@/lib/db/schema";
import { ilike, and, eq, or, sql } from "drizzle-orm";
import { createPublicAction, createSafeAction } from "@/lib/safe-action";
import { checkRateLimitOrThrow } from "@/lib/rate-limit";

// =============================================================================
// CATEGORY SEARCH (Public - no auth required)
// =============================================================================

const searchCategoriesSchema = z.object({
  search: z.string().min(1, "Search query is required"),
  regionCode: z.string().default("AE"),
  languageCode: z.string().default("en"),
});

/**
 * Search Google Business categories
 * Public action - no authentication required
 */
export const searchCategoriesAction = createPublicAction(
  searchCategoriesSchema,
  async (input) => {
    const { search, regionCode, languageCode } = input;

    if (search.length < 1) {
      return { categories: [] };
    }

    const results = await db
      .select({
        name: googleCategories.name,
        displayName: googleCategories.displayName,
      })
      .from(googleCategories)
      .where(
        and(
          ilike(googleCategories.displayName, `%${search}%`),
          eq(googleCategories.regionCode, regionCode),
          eq(googleCategories.languageCode, languageCode),
        ),
      )
      .limit(20);

    return { categories: results };
  },
);
// =============================================================================
// SUGGEST RELATED CATEGORIES (Public - no auth required)
// =============================================================================

// Semantic mappings: primary category keyword → related search terms
const CATEGORY_FAMILY_MAP: Record<string, string[]> = {
  restaurant: [
    "cafe",
    "bar",
    "catering",
    "food",
    "dining",
    "bakery",
    "pizza",
    "grill",
  ],
  hotel: [
    "resort",
    "motel",
    "lodge",
    "inn",
    "hostel",
    "accommodation",
    "guest house",
  ],
  clinic: [
    "doctor",
    "medical",
    "health",
    "dentist",
    "hospital",
    "therapy",
    "wellness",
  ],
  salon: ["beauty", "spa", "hair", "nail", "barber", "cosmetic", "makeup"],
  gym: [
    "fitness",
    "yoga",
    "sport",
    "training",
    "pilates",
    "martial arts",
    "crossfit",
  ],
  club: [
    "bar",
    "lounge",
    "nightlife",
    "event",
    "live music",
    "entertainment",
    "disco",
  ],
  night: [
    "bar",
    "lounge",
    "nightlife",
    "event",
    "live music",
    "entertainment",
    "disco",
  ],
  shop: ["store", "retail", "boutique", "market", "mall"],
  store: ["shop", "retail", "boutique", "market", "outlet"],
  school: ["education", "academy", "training", "learning", "tutor", "college"],
  car: ["auto", "vehicle", "motor", "garage", "tire", "repair"],
  auto: ["car", "vehicle", "motor", "garage", "tire", "repair"],
  real: ["property", "estate", "housing", "apartment", "rental"],
  property: ["real estate", "housing", "apartment", "rental"],
  lawyer: ["legal", "attorney", "law", "notary", "consulting"],
  travel: ["tour", "tourism", "agency", "flight", "booking", "vacation"],
  pet: ["veterinary", "animal", "grooming", "dog", "cat"],
  photo: ["photography", "video", "studio", "camera", "film"],
};

const suggestRelatedCategoriesSchema = z.object({
  primaryCategoryId: z.string().min(1, "Primary category ID is required"),
  primaryCategoryDisplayName: z
    .string()
    .min(1, "Primary category name is required"),
  regionCode: z.string().default("AE"),
  languageCode: z.string().default("en"),
  excludeCategoryIds: z.array(z.string()).default([]),
});

/**
 * Suggest related categories based on the primary category
 * Uses keyword extraction + semantic family mappings
 */
export const suggestRelatedCategoriesAction = createPublicAction(
  suggestRelatedCategoriesSchema,
  async (input) => {
    const {
      primaryCategoryId,
      primaryCategoryDisplayName,
      regionCode,
      languageCode,
      excludeCategoryIds,
    } = input;

    // Extract keywords from display name (filter out short words)
    const keywords = primaryCategoryDisplayName
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 3);

    // Find additional keywords from the semantic family map
    const extraKeywords: string[] = [];
    for (const keyword of keywords) {
      for (const [mapKey, relatedTerms] of Object.entries(
        CATEGORY_FAMILY_MAP,
      )) {
        if (keyword.includes(mapKey) || mapKey.includes(keyword)) {
          extraKeywords.push(...relatedTerms);
        }
      }
    }

    // Combine and deduplicate all keywords
    const allKeywords = [...new Set([...keywords, ...extraKeywords])];

    if (allKeywords.length === 0) {
      return { categories: [] };
    }

    // Build ILIKE conditions for each keyword
    const likeConditions = allKeywords.map((kw) =>
      ilike(googleCategories.displayName, `%${kw}%`),
    );

    // Exclude primary category + already selected
    const excludeIds = [primaryCategoryId, ...excludeCategoryIds];

    const results = await db
      .select({
        name: googleCategories.name,
        displayName: googleCategories.displayName,
      })
      .from(googleCategories)
      .where(
        and(
          or(...likeConditions),
          eq(googleCategories.regionCode, regionCode),
          eq(googleCategories.languageCode, languageCode),
          sql`${googleCategories.name} NOT IN (${sql.join(
            excludeIds.map((id) => sql`${id}`),
            sql`, `,
          )})`,
        ),
      )
      .limit(8);

    return { categories: results };
  },
);

// =============================================================================
// PLACES AUTOCOMPLETE (Public - no auth required)
// =============================================================================

const searchPlacesSchema = z.object({
  query: z.string().min(1, "Query is required").max(200),
  region: z.string().default("AE"),
});

// Fallback suggestions when API is not available
function getFallbackSuggestions(
  query: string,
  region: string,
): { placeId: string; placeName: string; description: string }[] {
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

/**
 * Search places using Google Places API with fallback
 * Requires a signed-in user (spends a paid Places key)
 */
export const searchPlacesAction = createSafeAction(
  searchPlacesSchema,
  async (input, ctx) => {
    const { query, region } = input;
    await checkRateLimitOrThrow(ctx.user.id, "search");

    if ((query ?? "").trim() === "") {
      return { predictions: [] };
    }

    const apiKey =
      process.env.GOOGLE_PLACES_API_KEY ??
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    if ((apiKey ?? "").trim() === "") {
      return { predictions: getFallbackSuggestions(query ?? "", region) };
    }

    try {
      const url = new URL(
        "https://maps.googleapis.com/maps/api/place/autocomplete/json",
      );
      url.searchParams.set("input", (query ?? "").trim());
      url.searchParams.set("key", apiKey ?? "");
      url.searchParams.set("types", "(regions)");
      url.searchParams.set("components", `country:${region.toLowerCase()}`);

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
            placeName:
              p.structured_formatting?.main_text ?? p.description ?? "",
            description: p.description,
          }),
        );

        return { predictions };
      }

      return { predictions: getFallbackSuggestions(query ?? "", region) };
    } catch {
      return { predictions: getFallbackSuggestions(query ?? "", region) };
    }
  },
);

// =============================================================================
// HEALTH CHECK (Public - no auth required)
// =============================================================================

const healthCheckSchema = z.object({});

/**
 * Get system health status
 * Public action - no authentication required
 */
export const getHealthStatusAction = createPublicAction(
  healthCheckSchema,
  async () => {
    const services: Record<string, { status: string; latency?: number }> = {};

    // Check database
    const dbStart = Date.now();
    try {
      await db.execute("SELECT 1");
      services.database = {
        status: "operational",
        latency: Date.now() - dbStart,
      };
    } catch {
      services.database = { status: "degraded" };
    }

    // Determine overall status
    const allOperational = Object.values(services).every(
      (s) => s.status === "operational",
    );
    const hasDegraded = Object.values(services).some(
      (s) => s.status === "degraded",
    );

    return {
      status: allOperational
        ? "operational"
        : hasDegraded
          ? "degraded"
          : "outage",
      services,
      timestamp: new Date().toISOString(),
    };
  },
);
