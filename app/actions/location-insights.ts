// app/actions/location-insights.ts
"use server";

import { z } from "zod";
import { eq, desc, and, gte, sql } from "drizzle-orm";
import {
  keywords,
  rankHistory,
  historicalMetrics,
  locations,
  reviews,
} from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";

// ============================================
// TYPES
// ============================================

export interface KeywordData {
  id: string;
  term: string;
  currentRank: number | null;
  previousRank: number | null;
  lastCheck: Date | null;
  history: {
    rank: number;
    date: Date;
  }[];
}

export interface InsightsStats {
  avgPosition: number;
  top3Count: number;
  profileViews: number;
  profileViewsChange: number;
  totalActions: number;
  totalActionsChange: number;
  improved: number;
  declined: number;
}

export interface AnalyticsData {
  views: { date: string; value: number }[];
  searches: { date: string; value: number }[];
  actions: {
    directions: number;
    calls: number;
    website: number;
    bookings: number;
  };
}

export interface LocationInsightsData {
  stats: InsightsStats;
  keywords: KeywordData[];
  analytics: AnalyticsData;
  alerts: {
    type: "warning" | "success" | "info";
    title: string;
    description: string;
  }[];
}

// ============================================
// SCHEMAS
// ============================================

const getLocationInsightsSchema = z.object({
  locationId: z.string().uuid(),
  days: z.number().default(30),
});

// ============================================
// SERVER ACTIONS
// ============================================

/**
 * Get comprehensive insights for a location
 */
export const getLocationInsightsAction = createSafeAction(
  getLocationInsightsSchema,
  async (input, ctx) => {
    const { locationId, days } = input;
    const { db, helpers } = ctx;

    // Verify ownership
    const isOwner = await helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Unauthorized");
    }

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    // Get keywords with history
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

    // Get rank history for each keyword (last 30 days)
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
                sql`${rankHistory.keywordId} IN (${sql.join(
                  keywordIds.map((id) => sql`${id}`),
                  sql`, `,
                )})`,
                gte(rankHistory.date, cutoffDate),
              ),
            )
            .orderBy(desc(rankHistory.date))
        : [];

    // Group history by keyword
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

    const keywordsWithHistory: KeywordData[] = keywordsData.map((k) => ({
      ...k,
      history: historyByKeyword.get(k.id) || [],
    }));

    // Calculate stats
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

    // Get historical metrics (views, actions) - MOCK DATA for now
    // TODO: Real implementation when Google Business API provides this data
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

    // Get recent review stats for context
    const recentReviews = await db
      .select({ starRating: reviews.starRating })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, locationId),
          gte(reviews.reviewDate, cutoffDate),
        ),
      );

    const avgRating =
      recentReviews.length > 0
        ? recentReviews.reduce((sum, r) => sum + (r.starRating || 0), 0) /
          recentReviews.length
        : 0;

    // Generate alerts
    const alerts: LocationInsightsData["alerts"] = [];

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

    return {
      stats,
      keywords: keywordsWithHistory,
      analytics,
      alerts,
    };
  },
);

// Helper function to generate mock timeseries data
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
