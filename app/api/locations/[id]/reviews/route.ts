import { NextRequest, NextResponse } from "next/server";
import { eq, and, desc, count, or, ilike } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { logError } from "@/lib/logger";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse<Record<string, unknown>>> {
  try {
    const { id: locationId } = await params;
    const { searchParams } = new URL(request.url);

    // Pagination params
    const page = parseInt(searchParams.get("page") ?? "1", 10);
    const pageSize = parseInt(searchParams.get("pageSize") ?? "20", 10);
    const offset = (page - 1) * pageSize;

    // Filter params
    const filter = searchParams.get("filter"); // "all" | "pending" | "replied"
    const search = searchParams.get("search");

    // Verify user is authenticated
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError !== null || user === null || user === undefined) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Get user's Google account
    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return NextResponse.json(
        { error: "No Google account connected" },
        { status: 403 },
      );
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
          eq(locations.accountId, googleAccount[0].id),
        ),
      )
      .limit(1);

    if (location.length === 0) {
      return NextResponse.json(
        { error: "Location not found" },
        { status: 404 },
      );
    }

    // Build base query conditions
    const conditions = [eq(reviews.locationId, locationId)];

    // Add filter conditions
    if (filter === "pending") {
      conditions.push(eq(reviews.isReplied, false));
    } else if (filter === "replied") {
      conditions.push(eq(reviews.isReplied, true));
    }

    // Add search condition
    if ((search ?? "").trim() !== "") {
      const searchPattern = `%${(search ?? "").trim()}%`;
      conditions.push(
        or(
          ilike(reviews.reviewerName, searchPattern),
          ilike(reviews.comment, searchPattern),
        )!,
      );
    }

    // Get total count for stats (without pagination)
    const [{ totalCount }] = await db
      .select({ totalCount: count() })
      .from(reviews)
      .where(eq(reviews.locationId, locationId));

    const [{ repliedCount }] = await db
      .select({ repliedCount: count() })
      .from(reviews)
      .where(
        and(eq(reviews.locationId, locationId), eq(reviews.isReplied, true)),
      );

    // Get filtered count
    const [{ filteredCount }] = await db
      .select({ filteredCount: count() })
      .from(reviews)
      .where(and(...conditions));

    // Fetch paginated reviews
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
      .where(and(...conditions))
      .orderBy(desc(reviews.reviewDate))
      .limit(pageSize)
      .offset(offset);

    // Calculate stats
    const pendingCount = Number(totalCount) - Number(repliedCount);
    const averageRating =
      (location[0]?.averageRating ?? "").trim() !== ""
        ? parseFloat(location[0].averageRating as string)
        : 0;

    // Transform reviews to match frontend interface
    const transformedReviews = locationReviews.map((review) => ({
      id: review.id,
      reviewerName: review.reviewerName ?? "Anonymous",
      reviewerPhotoUrl: review.reviewerPhotoUrl,
      starRating: review.starRating ?? 5,
      comment: review.comment,
      createTime: review.reviewDate?.toISOString() ?? new Date().toISOString(),
      updateTime: review.createdAt?.toISOString() ?? new Date().toISOString(),
      reply:
        (review.reply ?? "").trim() !== ""
          ? {
              comment: review.reply,
              updateTime:
                review.createdAt?.toISOString() ?? new Date().toISOString(),
            }
          : null,
    }));

    return NextResponse.json({
      reviews: transformedReviews,
      totalCount: Number(totalCount),
      filteredCount: Number(filteredCount),
      averageRating,
      pendingCount,
      repliedCount: Number(repliedCount),
      // Pagination info
      page,
      pageSize,
      hasMore: offset + locationReviews.length < Number(filteredCount),
    });
  } catch (error) {
    logError("Error fetching reviews:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
