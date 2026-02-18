import { NextRequest, NextResponse } from "next/server";
import { eq, and, desc, count, inArray, lte, or, ilike } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);

    // Pagination params
    const page = parseInt(searchParams.get("page") ?? "1", 10);
    const pageSize = parseInt(searchParams.get("pageSize") ?? "20", 10);
    const offset = (page - 1) * pageSize;

    // Filter params
    const locationId = searchParams.get("locationId"); // specific location or null for all
    const status = searchParams.get("status"); // "all" | "pending" | "replied" | "negative"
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

    // Get user's locations
    const userLocations = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
        averageRating: locations.averageRating,
        totalReviewCount: locations.totalReviewCount,
      })
      .from(locations)
      .where(eq(locations.accountId, googleAccount[0].id));

    if (userLocations.length === 0) {
      return NextResponse.json({
        reviews: [],
        totalCount: 0,
        filteredCount: 0,
        averageRating: 0,
        pendingCount: 0,
        repliedCount: 0,
        negativeCount: 0,
        locations: [],
        page,
        pageSize,
        hasMore: false,
      });
    }

    const locationIds = userLocations.map((loc) => loc.id);

    // Build base query conditions
    const conditions = [];

    // Filter by specific location or all user's locations
    if ((locationId ?? "").trim() !== "" && locationId !== "all") {
      // Verify user owns this location
      if (!locationIds.includes(locationId as string)) {
        return NextResponse.json(
          { error: "Location not found" },
          { status: 404 },
        );
      }
      conditions.push(eq(reviews.locationId, locationId as string));
    } else {
      conditions.push(inArray(reviews.locationId, locationIds));
    }

    // Add status filter conditions
    if (status === "pending") {
      conditions.push(eq(reviews.isReplied, false));
    } else if (status === "replied") {
      conditions.push(eq(reviews.isReplied, true));
    } else if (status === "negative") {
      conditions.push(lte(reviews.starRating, 2));
    }

    // Add search condition
    if ((search ?? "").trim() !== "") {
      const searchPattern = `%${search}%`;
      conditions.push(
        or(
          ilike(reviews.reviewerName, searchPattern),
          ilike(reviews.comment, searchPattern),
        )!,
      );
    }

    // Get total counts for stats (across all user's locations)
    const baseLocationCondition =
      (locationId ?? "").trim() !== "" && locationId !== "all"
        ? eq(reviews.locationId, locationId as string)
        : inArray(reviews.locationId, locationIds);

    const [{ totalCount }] = await db
      .select({ totalCount: count() })
      .from(reviews)
      .where(baseLocationCondition);

    const [{ repliedCount }] = await db
      .select({ repliedCount: count() })
      .from(reviews)
      .where(and(baseLocationCondition, eq(reviews.isReplied, true)));

    const [{ negativeCount }] = await db
      .select({ negativeCount: count() })
      .from(reviews)
      .where(and(baseLocationCondition, lte(reviews.starRating, 2)));

    // Get filtered count
    const [{ filteredCount }] = await db
      .select({ filteredCount: count() })
      .from(reviews)
      .where(and(...conditions));

    // Fetch paginated reviews with location names
    const reviewsWithLocation = await db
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
        locationId: reviews.locationId,
        locationName: locations.locationName,
      })
      .from(reviews)
      .innerJoin(locations, eq(reviews.locationId, locations.id))
      .where(and(...conditions))
      .orderBy(desc(reviews.reviewDate))
      .limit(pageSize)
      .offset(offset);

    // Calculate stats
    const pendingCount = Number(totalCount) - Number(repliedCount);

    // Calculate average rating
    let averageRating = 0;
    if ((locationId ?? "").trim() !== "" && locationId !== "all") {
      const loc = userLocations.find((l) => l.id === locationId);
      averageRating =
        loc !== undefined && (loc.averageRating ?? "").trim() !== ""
          ? parseFloat(loc.averageRating as string)
          : 0;
    } else {
      // Average across all locations
      const totalRating = userLocations.reduce((sum, loc) => {
        return (
          sum +
          ((loc.averageRating ?? "").trim() !== ""
            ? parseFloat(loc.averageRating as string)
            : 0)
        );
      }, 0);
      averageRating =
        userLocations.length > 0 ? totalRating / userLocations.length : 0;
    }

    // Transform reviews to match frontend interface
    const transformedReviews = reviewsWithLocation.map((review) => ({
      id: review.id,
      googleReviewId: review.googleReviewId,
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
      isReplied: review.isReplied ?? false,
      locationId: review.locationId,
      locationName: review.locationName,
    }));

    return NextResponse.json({
      reviews: transformedReviews,
      totalCount: Number(totalCount),
      filteredCount: Number(filteredCount),
      averageRating,
      pendingCount,
      repliedCount: Number(repliedCount),
      negativeCount: Number(negativeCount),
      locations: userLocations.map((loc) => ({
        id: loc.id,
        name: loc.locationName,
      })),
      // Pagination info
      page,
      pageSize,
      hasMore: offset + reviewsWithLocation.length < Number(filteredCount),
    });
  } catch (error) {
    logError("Error fetching reviews:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
