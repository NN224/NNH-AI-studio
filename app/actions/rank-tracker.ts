// app/actions/rank-tracker.ts
"use server";

import { z } from "zod";
import { eq, and, inArray } from "drizzle-orm";
import { keywords, locations, googleAccounts } from "@/lib/db/schema";
import { checkKeywordRank } from "@/lib/seo/rank-service";
import { createSafeAction } from "@/lib/safe-action";
import { revalidatePath } from "next/cache";

// ============================================
// SCHEMAS
// ============================================

const addKeywordSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  term: z
    .string()
    .min(1, "Keyword term is required")
    .max(200, "Keyword term is too long"),
});

const refreshKeywordRankSchema = z.object({
  keywordId: z.string().uuid("Invalid keyword ID"),
  locationId: z.string().uuid("Invalid location ID"),
});

const deleteKeywordSchema = z.object({
  keywordId: z.string().uuid("Invalid keyword ID"),
  locationId: z.string().uuid("Invalid location ID"),
});

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Extract city name from location address or use default
 * Uses regionCode from address if available, otherwise defaults to UAE
 */
function extractLocationName(location: {
  address?:
    | {
        locality?: string | null;
        administrativeArea?: string | null;
        regionCode?: string | null;
      }
    | null
    | unknown;
  locationName?: string | null;
}): string {
  // Type guard for address
  const address = location.address as
    | {
        locality?: string | null;
        administrativeArea?: string | null;
        regionCode?: string | null;
      }
    | null
    | undefined;

  // Try to extract from address with regionCode (country)
  if (address?.locality && address?.administrativeArea) {
    // If we have regionCode, use it as country
    if (address.regionCode) {
      // Map regionCode to country name (common codes)
      const countryMap: Record<string, string> = {
        AE: "United Arab Emirates",
        SA: "Saudi Arabia",
        KW: "Kuwait",
        QA: "Qatar",
        BH: "Bahrain",
        OM: "Oman",
        US: "United States",
        GB: "United Kingdom",
        CA: "Canada",
        AU: "Australia",
      };
      const country =
        countryMap[address.regionCode] || address.administrativeArea;
      return `${address.locality}, ${country}`;
    }
    return `${address.locality}, ${address.administrativeArea}`;
  }

  if (address?.locality) {
    // If we have regionCode, use it
    if (address.regionCode) {
      const countryMap: Record<string, string> = {
        AE: "United Arab Emirates",
        SA: "Saudi Arabia",
        KW: "Kuwait",
        QA: "Qatar",
        BH: "Bahrain",
        OM: "Oman",
        US: "United States",
        GB: "United Kingdom",
        CA: "Canada",
        AU: "Australia",
      };
      const country = countryMap[address.regionCode] || "United Arab Emirates";
      return `${address.locality}, ${country}`;
    }
    return address.locality;
  }

  // Fallback to location name, but clean it first
  if (location.locationName) {
    // Remove Arabic text, special characters, and pipe separators
    // Keep only English letters, numbers, spaces, and common punctuation
    const cleaned = location.locationName
      .split("|")[0] // Take only the part before "|" if it exists
      .trim()
      .replace(/[^\u0020-\u007F]/g, "") // Remove non-ASCII characters (Arabic, etc.) - keep printable ASCII only
      .replace(/[^\w\s,-]/g, "") // Remove special characters except commas, hyphens
      .trim();

    if (cleaned.length > 0) {
      return cleaned;
    }
  }

  // Default fallback to UAE
  return "United Arab Emirates";
}

/**
 * Extract domain from website URL
 */
function extractDomain(websiteUrl: string | null | undefined): string | null {
  if (!websiteUrl) return null;

  try {
    const url = new URL(
      websiteUrl.startsWith("http") ? websiteUrl : `https://${websiteUrl}`,
    );
    return url.hostname;
  } catch {
    // If URL parsing fails, try to clean it manually
    return websiteUrl.replace(/^(https?:\/\/)?(www\.)?/, "").split("/")[0];
  }
}

// ============================================
// SERVER ACTIONS
// ============================================

/**
 * Add a new keyword to track for a location
 */
export const addKeyword = createSafeAction(
  addKeywordSchema,
  async (input, ctx) => {
    const { user, db } = ctx;
    const startTime = Date.now();

    console.warn("\n➕ [Add Keyword] Starting", {
      timestamp: new Date().toISOString(),
      userId: user.id,
      locationId: input.locationId,
      term: input.term,
    });

    try {
      // Get user's google account IDs for ownership check
      const userAccounts = await db
        .select({ id: googleAccounts.id })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id));

      const accountIds = userAccounts.map((a) => a.id);

      // Verify location ownership
      const location = await db
        .select({ id: locations.id })
        .from(locations)
        .where(
          and(
            eq(locations.id, input.locationId),
            accountIds.length > 0
              ? inArray(locations.accountId, accountIds)
              : eq(locations.id, ""),
          ),
        )
        .limit(1);

      if (location.length === 0) {
        throw new Error("Location not found or unauthorized");
      }

      // Check if keyword already exists for this location
      const existing = await db.query.keywords.findFirst({
        where: and(
          eq(keywords.locationId, input.locationId),
          eq(keywords.term, input.term),
        ),
      });

      if (existing) {
        throw new Error("Keyword already exists for this location");
      }

      // Insert new keyword
      const [newKeyword] = await db
        .insert(keywords)
        .values({
          locationId: input.locationId,
          term: input.term.trim(),
        })
        .returning();

      revalidatePath(`/dashboard/locations/${input.locationId}/rank-tracker`);

      const duration = Date.now() - startTime;
      console.warn("✅ [Add Keyword] Success", {
        userId: user.id,
        keywordId: newKeyword.id,
        duration: `${duration}ms`,
      });

      // Attempt to fetch rank immediately (optional, to avoid showing zero)
      // We'll do this in the background to not delay the UI
      // For now, we'll wait for it to give the user a sense of power
      try {
        await refreshKeywordRankInternal(
          db,
          newKeyword.id,
          input.locationId,
          user.id,
        );
      } catch (rankError) {
        // Log but don't fail the add operation
        console.warn("⚠️ [Add Keyword] Failed to fetch initial rank", {
          keywordId: newKeyword.id,
          error:
            rankError instanceof Error ? rankError.message : String(rankError),
        });
      }

      return { keywordId: newKeyword.id };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error("❌ [Add Keyword] Failed", {
        userId: user.id,
        duration: `${duration}ms`,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  },
);

/**
 * Internal function to refresh rank (used by both public action and addKeyword)
 */
async function refreshKeywordRankInternal(
  db: typeof import("@/lib/db").db,
  keywordId: string,
  locationId: string,
  userId: string,
): Promise<{ rank: number | null }> {
  // Get user's google account IDs for ownership check
  const userAccounts = await db
    .select({ id: googleAccounts.id })
    .from(googleAccounts)
    .where(eq(googleAccounts.profileId, userId));

  const accountIds = userAccounts.map((a) => a.id);

  // Verify location ownership and get location data
  const location = await db
    .select({
      id: locations.id,
      websiteUrl: locations.websiteUrl,
      address: locations.address,
      locationName: locations.locationName,
    })
    .from(locations)
    .where(
      and(
        eq(locations.id, locationId),
        accountIds.length > 0
          ? inArray(locations.accountId, accountIds)
          : eq(locations.id, ""),
      ),
    )
    .limit(1);

  if (location.length === 0) {
    throw new Error("Location not found or unauthorized");
  }

  const locationData = location[0];

  // Verify keyword ownership
  const keyword = await db.query.keywords.findFirst({
    where: and(eq(keywords.id, keywordId), eq(keywords.locationId, locationId)),
  });

  if (!keyword) {
    throw new Error("Keyword not found or unauthorized");
  }

  // Extract domain from website URL
  const targetDomain = extractDomain(locationData.websiteUrl);
  if (!targetDomain) {
    throw new Error("Location has no website URL linked to track");
  }

  // Extract location name (city, country)
  // Use regionCode from address if available, otherwise default to UAE
  const locationName = extractLocationName(locationData);

  // Call DataForSEO API to check rank
  const result = await checkKeywordRank(keywordId, locationName, targetDomain);

  if (!result.success) {
    throw new Error(result.error || "Failed to check rank");
  }

  return { rank: result.rank !== undefined ? result.rank : null };
}

/**
 * Refresh keyword rank manually (calls DataForSEO API)
 */
export const refreshKeywordRank = createSafeAction(
  refreshKeywordRankSchema,
  async (input, ctx) => {
    const { user, db } = ctx;
    const startTime = Date.now();

    console.warn("\n🔄 [Refresh Rank] Starting", {
      timestamp: new Date().toISOString(),
      userId: user.id,
      keywordId: input.keywordId,
      locationId: input.locationId,
    });

    try {
      const result = await refreshKeywordRankInternal(
        db,
        input.keywordId,
        input.locationId,
        user.id,
      );

      revalidatePath(`/dashboard/locations/${input.locationId}/rank-tracker`);

      const duration = Date.now() - startTime;
      console.warn("✅ [Refresh Rank] Success", {
        userId: user.id,
        keywordId: input.keywordId,
        rank: result.rank,
        duration: `${duration}ms`,
      });

      return { rank: result.rank ?? null };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error("❌ [Refresh Rank] Failed", {
        userId: user.id,
        keywordId: input.keywordId,
        duration: `${duration}ms`,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  },
);

/**
 * Delete a keyword
 */
export const deleteKeyword = createSafeAction(
  deleteKeywordSchema,
  async (input, ctx) => {
    const { user, db } = ctx;
    const startTime = Date.now();

    console.warn("\n🗑️ [Delete Keyword] Starting", {
      timestamp: new Date().toISOString(),
      userId: user.id,
      keywordId: input.keywordId,
      locationId: input.locationId,
    });

    try {
      // Get user's google account IDs for ownership check
      const userAccounts = await db
        .select({ id: googleAccounts.id })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id));

      const accountIds = userAccounts.map((a) => a.id);

      // Verify location ownership
      const location = await db
        .select({ id: locations.id })
        .from(locations)
        .where(
          and(
            eq(locations.id, input.locationId),
            accountIds.length > 0
              ? inArray(locations.accountId, accountIds)
              : eq(locations.id, ""),
          ),
        )
        .limit(1);

      if (location.length === 0) {
        throw new Error("Location not found or unauthorized");
      }

      // Verify keyword ownership
      const keyword = await db.query.keywords.findFirst({
        where: and(
          eq(keywords.id, input.keywordId),
          eq(keywords.locationId, input.locationId),
        ),
      });

      if (!keyword) {
        throw new Error("Keyword not found or unauthorized");
      }

      // Delete keyword (cascade will handle rankHistory)
      await db.delete(keywords).where(eq(keywords.id, input.keywordId));

      revalidatePath(`/dashboard/locations/${input.locationId}/rank-tracker`);

      const duration = Date.now() - startTime;
      console.warn("✅ [Delete Keyword] Success", {
        userId: user.id,
        keywordId: input.keywordId,
        duration: `${duration}ms`,
      });

      return { success: true };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error("❌ [Delete Keyword] Failed", {
        userId: user.id,
        keywordId: input.keywordId,
        duration: `${duration}ms`,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  },
);
