// app/data/insights.ts
// Data Access Layer for Location Insights
// Provides optimized, cached data access with proper authentication and type safety

import { db } from "@/lib/db";
import {
  keywords,
  rankHistory,
  locations,
  googleAccounts,
} from "@/lib/db/schema";
import { eq, and, desc, gte, inArray } from "drizzle-orm";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// ============================================================================
// Types
// ============================================================================

/**
 * Keyword data with history
 */
export type KeywordData = {
  id: string;
  term: string;
  currentRank: number | null;
  previousRank: number | null;
  lastCheck: Date | null;
  history: {
    rank: number;
    date: Date;
  }[];
};

/**
 * Insights statistics
 */
export type InsightsStats = {
  avgPosition: number;
  top3Count: number;
  profileViews: number;
  profileViewsChange: number;
  totalActions: number;
  totalActionsChange: number;
  improved: number;
  declined: number;
};

/**
 * Analytics data (time series)
 */
export type AnalyticsData = {
  views: { date: string; value: number }[];
  searches: { date: string; value: number }[];
  actions: {
    directions: number;
    calls: number;
    website: number;
    bookings: number;
  };
};

/**
 * Alert data
 */
export type InsightsAlert = {
  type: "warning" | "success" | "info";
  title: string;
  description: string;
};

/**
 * Complete location insights result
 */
export type LocationInsightsResult = {
  stats: InsightsStats;
  keywords: KeywordData[];
  analytics: AnalyticsData;
  alerts: InsightsAlert[];
};

/**
 * Options for getting location insights
 */
export type LocationInsightsOptions = {
  locationId: string;
  days?: number;
};

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Generate mock timeseries data (for analytics)
 * TODO: Replace with real Google Business Profile API data when available
 */
function generateMockTimeseriesData(
  days: number,
  min: number,
  max: number,
): { date: string; value: number }[] {
  const data: { date: string; value: number }[] = [];
  const now = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const value = Math.floor(Math.random() * (max - min + 1)) + min;
    data.push({
      date: date.toISOString().split("T")[0],
      value,
    });
  }

  return data;
}

// ============================================================================
// Data Access Layer Functions
// ============================================================================

/**
 * Get comprehensive insights for a location with keywords, rankings, and analytics
 *
 * Uses React cache to prevent duplicate queries within the same request.
 * Verifies ownership through the locations → google_accounts relationship.
 *
 * @param options - Query options (locationId, days)
 * @returns {Promise<LocationInsightsResult | null>} Location insights data, or null if not found/unauthorized
 *
 * @example
 * ```tsx
 * // In a Server Component
 * const insights = await getLocationInsights({
 *   locationId: "123",
 *   days: 30
 * });
 * if (!insights) {
 *   notFound(); // Handle 404
 * }
 * ```
 */
export const getLocationInsights = cache(
  async (
    options: LocationInsightsOptions,
  ): Promise<LocationInsightsResult | null> => {
    const { locationId, days = 30 } = options;

    // 1. Verify authentication
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return null;
    }

    const userId = user.id;

    // 2. Verify ownership via JOIN (Security: Only fetch if location belongs to user's Google account)
    const ownershipCheck = await db
      .select({
        id: locations.id,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(eq(locations.id, locationId), eq(googleAccounts.profileId, userId)),
      )
      .limit(1);

    if (ownershipCheck.length === 0) {
      return null; // Not found or unauthorized
    }

    // 3. Calculate cutoff date
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    // 4. Get keywords for this location
    const keywordsData = await db
      .select({
        id: keywords.id,
        term: keywords.term,
        currentRank: keywords.currentRank,
        previousRank: keywords.previousRank,
        lastCheck: keywords.lastCheck,
      })
      .from(keywords)
      .where(
        and(eq(keywords.locationId, locationId), eq(keywords.isActive, true)),
      );

    // 5. Get rank history for each keyword (within the specified days)
    const keywordIds = keywordsData.map((k) => k.id);
    const historyData =
      keywordIds.length > 0
        ? await db
            .select({
              keywordId: rankHistory.keywordId,
              rank: rankHistory.rank,
              date: rankHistory.date,
            })
            .from(rankHistory)
            .where(
              and(
                inArray(rankHistory.keywordId, keywordIds),
                gte(rankHistory.date, cutoffDate),
              ),
            )
            .orderBy(desc(rankHistory.date))
        : [];

    // 6. Group history by keyword
    const historyByKeyword = new Map<string, { rank: number; date: Date }[]>();
    historyData.forEach((h) => {
      if (!historyByKeyword.has(h.keywordId)) {
        historyByKeyword.set(h.keywordId, []);
      }
      historyByKeyword.get(h.keywordId)!.push({
        rank: h.rank,
        date: h.date,
      });
    });

    // 7. Combine keywords with their history
    const keywordsWithHistory: KeywordData[] = keywordsData.map((k) => ({
      ...k,
      history: historyByKeyword.get(k.id) || [],
    }));

    // 8. Calculate stats
    const validRanks = keywordsData
      .map((k) => k.currentRank)
      .filter((r): r is number => r !== null && r <= 100);

    const avgPosition =
      validRanks.length > 0
        ? validRanks.reduce((sum, r) => sum + r, 0) / validRanks.length
        : 0;

    const top3Count = validRanks.filter((r) => r <= 3).length;

    const improved = keywordsData.filter(
      (k) =>
        k.currentRank &&
        k.previousRank &&
        k.currentRank < k.previousRank &&
        k.currentRank <= 100,
    ).length;

    const declined = keywordsData.filter(
      (k) =>
        k.currentRank &&
        k.previousRank &&
        k.currentRank > k.previousRank &&
        k.currentRank <= 100,
    ).length;

    // 9. Get historical metrics (views, actions) - MOCK DATA for now
    // TODO: Real implementation when Google Business Profile Performance API provides this data
    const analytics: AnalyticsData = {
      views: generateMockTimeseriesData(days, 50, 200),
      searches: generateMockTimeseriesData(days, 20, 80),
      actions: {
        directions: 24,
        calls: 18,
        website: 5,
        bookings: 0,
      },
    };

    // 10. Generate alerts based on insights
    const alerts: InsightsAlert[] = [];

    // Alert for declined rankings
    if (declined > 0) {
      const declinedKeywords = keywordsData
        .filter(
          (k) =>
            k.currentRank &&
            k.previousRank &&
            k.currentRank > k.previousRank &&
            k.currentRank <= 100,
        )
        .slice(0, 1)[0];

      if (declinedKeywords) {
        const drop =
          (declinedKeywords.currentRank ?? 0) -
          (declinedKeywords.previousRank ?? 0);
        alerts.push({
          type: "warning",
          title: `Ranking dropped for "${declinedKeywords.term}"`,
          description: `Position changed from #${declinedKeywords.previousRank} to #${declinedKeywords.currentRank} (${drop} positions). Consider updating your business description.`,
        });
      }
    }

    // Success alert for top rankings
    if (top3Count > 0) {
      const topKeyword = keywordsData.find((k) => k.currentRank === 1);
      if (
        topKeyword &&
        topKeyword.previousRank &&
        topKeyword.previousRank > 1
      ) {
        alerts.push({
          type: "success",
          title: `You're now #1 for "${topKeyword.term}"!`,
          description: `Great job! You moved up from position #${topKeyword.previousRank} to #1.`,
        });
      }
    }

    // Suggestion for low engagement
    if (analytics.actions.directions + analytics.actions.calls < 50) {
      alerts.push({
        type: "info",
        title: "Boost your visibility",
        description:
          "Customer actions are lower than average. Consider adding fresh photos and creating engaging posts to attract more customers.",
      });
    }

    // 12. Build stats object
    const stats: InsightsStats = {
      avgPosition: Number(avgPosition.toFixed(1)),
      top3Count,
      profileViews: 1300, // MOCK - waiting for real API
      profileViewsChange: -47, // MOCK
      totalActions:
        analytics.actions.directions +
        analytics.actions.calls +
        analytics.actions.website +
        analytics.actions.bookings,
      totalActionsChange: -32, // MOCK
      improved,
      declined,
    };

    // 13. Return complete insights data
    return {
      stats,
      keywords: keywordsWithHistory,
      analytics,
      alerts,
    };
  },
);
