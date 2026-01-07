// app/actions/seo-rankings.ts
"use server";

import { z } from "zod";
import { eq, desc, and, gte, inArray } from "drizzle-orm";
import {
  keywords,
  locations,
  rankHistory,
  googleAccounts,
} from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { revalidatePath } from "next/cache";

// ============================================
// TYPES
// ============================================

export interface KeywordWithLocation {
  id: string;
  term: string;
  currentRank: number | null;
  previousRank: number | null;
  lastCheck: Date | null;
  isActive: boolean;
  createdAt: Date | null;
  location: {
    id: string;
    name: string;
    websiteUrl: string | null;
  };
  history: {
    rank: number;
    date: Date;
  }[];
}

export interface SEORankingsStats {
  totalKeywords: number;
  inTop3: number;
  inTop10: number;
  inTop20: number;
  notRanking: number;
  improved: number;
  declined: number;
  unchanged: number;
}

// ============================================
// SCHEMAS
// ============================================

const getAllKeywordsSchema = z.object({
  locationId: z.string().uuid().optional(),
});

const bulkRefreshSchema = z.object({
  keywordIds: z.array(z.string().uuid()).min(1).max(50),
});

// ============================================
// SERVER ACTIONS
// ============================================

/**
 * Get all keywords with their locations for the current user
 */
export const getAllKeywordsAction = createSafeAction(
  getAllKeywordsSchema,
  async (input, ctx) => {
    const { user, db } = ctx;

    // Get user's google account IDs for ownership check
    const userAccounts = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id));

    const accountIds = userAccounts.map((a) => a.id);

    // Build conditions for keyword query
    const conditions =
      accountIds.length > 0
        ? [inArray(locations.accountId, accountIds)]
        : [eq(locations.id, "")]; // Empty result if no accounts

    if (input.locationId) {
      conditions.push(eq(keywords.locationId, input.locationId));
    }

    // Get all keywords for user's locations with location info and recent history
    const keywordsWithLocations = await db
      .select({
        id: keywords.id,
        term: keywords.term,
        currentRank: keywords.currentRank,
        previousRank: keywords.previousRank,
        lastCheck: keywords.lastCheck,
        isActive: keywords.isActive,
        createdAt: keywords.createdAt,
        locationId: keywords.locationId,
        locationName: locations.locationName,
        websiteUrl: locations.websiteUrl,
      })
      .from(keywords)
      .innerJoin(locations, eq(keywords.locationId, locations.id))
      .where(and(...conditions)!)
      .orderBy(desc(keywords.updatedAt));

    // Get rank history for all keywords (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const keywordIds = keywordsWithLocations.map((k) => k.id);

    let historyData: { keywordId: string; rank: number; date: Date }[] = [];
    if (keywordIds.length > 0) {
      historyData = await db
        .select({
          keywordId: rankHistory.keywordId,
          rank: rankHistory.rank,
          date: rankHistory.date,
        })
        .from(rankHistory)
        .where(
          and(
            inArray(rankHistory.keywordId, keywordIds),
            gte(rankHistory.date, sevenDaysAgo),
          ),
        )
        .orderBy(desc(rankHistory.date));
    }

    // Group history by keyword
    const historyByKeyword = historyData.reduce(
      (acc, h) => {
        if (!acc[h.keywordId]) acc[h.keywordId] = [];
        acc[h.keywordId].push({ rank: h.rank, date: h.date });
        return acc;
      },
      {} as Record<string, { rank: number; date: Date }[]>,
    );

    // Build final data structure
    const keywordsData: KeywordWithLocation[] = keywordsWithLocations.map(
      (k) => ({
        id: k.id,
        term: k.term,
        currentRank: k.currentRank,
        previousRank: k.previousRank,
        lastCheck: k.lastCheck,
        isActive: k.isActive ?? true,
        createdAt: k.createdAt,
        location: {
          id: k.locationId,
          name: k.locationName,
          websiteUrl: k.websiteUrl,
        },
        history: historyByKeyword[k.id] || [],
      }),
    );

    // Calculate stats
    const stats: SEORankingsStats = {
      totalKeywords: keywordsData.length,
      inTop3: keywordsData.filter(
        (k) => k.currentRank !== null && k.currentRank <= 3,
      ).length,
      inTop10: keywordsData.filter(
        (k) => k.currentRank !== null && k.currentRank <= 10,
      ).length,
      inTop20: keywordsData.filter(
        (k) => k.currentRank !== null && k.currentRank <= 20,
      ).length,
      notRanking: keywordsData.filter((k) => k.currentRank === null).length,
      improved: keywordsData.filter((k) => {
        if (!k.currentRank || !k.previousRank) return false;
        return k.previousRank > k.currentRank; // Lower rank = better
      }).length,
      declined: keywordsData.filter((k) => {
        if (!k.currentRank || !k.previousRank) return false;
        return k.previousRank < k.currentRank; // Higher rank = worse
      }).length,
      unchanged: keywordsData.filter((k) => {
        if (!k.currentRank || !k.previousRank) return false;
        return k.previousRank === k.currentRank;
      }).length,
    };

    // Get user's locations for filter dropdown
    const userLocations = await db
      .select({
        id: locations.id,
        name: locations.locationName,
      })
      .from(locations)
      .where(
        accountIds.length > 0
          ? inArray(locations.accountId, accountIds)
          : eq(locations.id, ""),
      )
      .orderBy(locations.locationName);

    return {
      keywords: keywordsData,
      stats,
      locations: userLocations,
    };
  },
);

/**
 * Bulk refresh keyword ranks
 */
export const bulkRefreshKeywordsAction = createSafeAction(
  bulkRefreshSchema,
  async (input, ctx) => {
    const { user, db } = ctx;

    // Get user's google account IDs for ownership check
    const userAccounts = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id));

    const accountIds = userAccounts.map((a) => a.id);

    // Verify all keywords belong to user
    const userKeywords = await db
      .select({ id: keywords.id, locationId: keywords.locationId })
      .from(keywords)
      .innerJoin(locations, eq(keywords.locationId, locations.id))
      .where(
        and(
          inArray(keywords.id, input.keywordIds),
          accountIds.length > 0
            ? inArray(locations.accountId, accountIds)
            : eq(locations.id, ""),
        )!,
      );

    if (userKeywords.length !== input.keywordIds.length) {
      throw new Error("Some keywords not found or unauthorized");
    }

    // Import and call the refresh function for each keyword
    const { refreshKeywordRank } = await import("./rank-tracker");

    const results = await Promise.allSettled(
      userKeywords.map((kw) =>
        refreshKeywordRank({ keywordId: kw.id, locationId: kw.locationId }),
      ),
    );

    const succeeded = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.filter((r) => r.status === "rejected").length;

    revalidatePath("/dashboard/rank-tracker");

    return {
      succeeded,
      failed,
      total: input.keywordIds.length,
    };
  },
);
