// app/api/agent/stats/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { reviews, locations } from "@/lib/db/schema";
import { eq, and, sql, gte, lt, count, avg } from "drizzle-orm";
import { logError } from '@/lib/logger/newrelic';

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const locationId = searchParams.get("locationId");

    if (!locationId) {
      return NextResponse.json(
        { error: "Location ID required" },
        { status: 400 },
      );
    }

    // Verify ownership and get location data
    const location = await db.query.locations.findFirst({
      where: eq(locations.id, locationId),
      with: {
        account: { columns: { profileId: true } },
      },
    });

    if (!location || location.account?.profileId !== user.id) {
      return NextResponse.json(
        { error: "Location not found" },
        { status: 404 },
      );
    }

    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    // Get total reviews count
    const totalReviewsResult = await db
      .select({ count: count() })
      .from(reviews)
      .where(eq(reviews.locationId, locationId));

    // Get pending replies breakdown
    const pendingStats = await db
      .select({
        total: count(),
        positive: sql<number>`count(*) filter (where ${reviews.starRating} >= 4)`,
        negative: sql<number>`count(*) filter (where ${reviews.starRating} <= 2)`,
        neutral: sql<number>`count(*) filter (where ${reviews.starRating} = 3)`,
      })
      .from(reviews)
      .where(
        and(eq(reviews.locationId, locationId), eq(reviews.isReplied, false)),
      );

    // Get new reviews this week
    const newThisWeek = await db
      .select({ count: count() })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, locationId),
          gte(reviews.reviewDate, weekAgo),
        ),
      );

    // Calculate rating change (this week vs last week)
    const thisWeekRating = await db
      .select({
        avgRating: avg(reviews.starRating),
      })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, locationId),
          gte(reviews.reviewDate, weekAgo),
        ),
      );

    const lastWeekRating = await db
      .select({
        avgRating: avg(reviews.starRating),
      })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, locationId),
          gte(reviews.reviewDate, twoWeeksAgo),
          lt(reviews.reviewDate, weekAgo),
        ),
      );

    const currentAvg = Number(thisWeekRating[0]?.avgRating) || 0;
    const previousAvg = Number(lastWeekRating[0]?.avgRating) || 0;
    const ratingChange = previousAvg > 0 ? currentAvg - previousAvg : 0;

    // Build stats response
    const stats = {
      // Location info
      rating: location.averageRating || 0,
      totalReviews:
        Number(totalReviewsResult[0]?.count) || location.totalReviewCount || 0,

      // Pending replies
      pendingReplies: Number(pendingStats[0]?.total) || 0,
      positiveUnreplied: Number(pendingStats[0]?.positive) || 0,
      negativeUnreplied: Number(pendingStats[0]?.negative) || 0,
      neutralUnreplied: Number(pendingStats[0]?.neutral) || 0,

      // Trends
      ratingChange: Math.round(ratingChange * 10) / 10,
      newReviewsThisWeek: Number(newThisWeek[0]?.count) || 0,
    };

    return NextResponse.json({
      stats,
      location: {
        id: location.id,
        name: location.locationName,
      },
    });
  } catch (error) {
    logError("[Agent Stats API] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 },
    );
  }
}
