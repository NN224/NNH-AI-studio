import { NextRequest, NextResponse } from "next/server";
import { eq, and, desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: locationId } = await params;

    // Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Get user's Google account
    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return NextResponse.json({ error: "No Google account connected" }, { status: 403 });
    }

    // Verify location ownership
    const location = await db
      .select({
        id: locations.id,
        averageRating: locations.averageRating,
        totalReviewCount: locations.totalReviewCount,
      })
      .from(locations)
      .where(
        and(
          eq(locations.id, locationId),
          eq(locations.accountId, googleAccount[0].id)
        )
      )
      .limit(1);

    if (location.length === 0) {
      return NextResponse.json({ error: "Location not found" }, { status: 404 });
    }

    // Fetch reviews for this location
    const locationReviews = await db
      .select({
        id: reviews.id,
        googleReviewId: reviews.googleReviewId,
        reviewerName: reviews.reviewerName,
        reviewerPhotoUrl: reviews.reviewerPhotoUrl,
        starRating: reviews.starRating,
        comment: reviews.comment,
        reviewDate: reviews.reviewDate,
        createdAt: reviews.createdAt,
        reply: reviews.reply,
        isReplied: reviews.isReplied,
      })
      .from(reviews)
      .where(eq(reviews.locationId, locationId))
      .orderBy(desc(reviews.reviewDate));

    // Calculate stats
    const totalCount = locationReviews.length;
    const repliedCount = locationReviews.filter((r) => r.isReplied).length;
    const pendingCount = totalCount - repliedCount;
    const averageRating = location[0].averageRating
      ? parseFloat(location[0].averageRating)
      : 0;

    // Transform reviews to match frontend interface
    const transformedReviews = locationReviews.map((review) => ({
      id: review.id,
      reviewerName: review.reviewerName || "Anonymous",
      reviewerPhotoUrl: review.reviewerPhotoUrl,
      starRating: review.starRating || 5,
      comment: review.comment,
      createTime: review.reviewDate?.toISOString() || new Date().toISOString(),
      updateTime: review.createdAt?.toISOString() || new Date().toISOString(),
      reply: review.reply
        ? {
            comment: review.reply,
            updateTime: review.createdAt?.toISOString() || new Date().toISOString(),
          }
        : null,
    }));

    return NextResponse.json({
      reviews: transformedReviews,
      totalCount,
      averageRating,
      pendingCount,
      repliedCount,
    });
  } catch (error) {
    console.error("Error fetching reviews:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
