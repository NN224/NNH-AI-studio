import { db } from "@/lib/db";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { and, asc, count, desc, eq, ilike, lte, or, sql } from "drizzle-orm";
import { getCachedAuth } from "@/lib/auth";
import { isValidUUID } from "@/lib/utils/validation";
import { starOnlyUnreplied } from "@/lib/reviews/star-only-sql";

export type ReviewsFilter =
  | "all"
  | "pending"
  | "replied"
  | "negative"
  | "negative_pending";
export type ReviewsSortBy =
  | "date_desc"
  | "date_asc"
  | "rating_desc"
  | "rating_asc"
  | "pending_first"
  | "priority";

interface ReviewListItem {
  id: string;
  reviewerName: string;
  reviewerPhotoUrl: string | null;
  starRating: number;
  comment: string | null;
  createTime: string;
  updateTime: string;
  reply: string | null;
  isReplied: boolean;
}

export interface LocationReviewsResult {
  reviews: ReviewListItem[];
  totalCount: number;
  filteredCount: number;
  averageRating: number;
  pendingCount: number;
  repliedCount: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

interface GetLocationReviewsParams {
  locationId: string;
  page?: number;
  pageSize?: number;
  filter?: ReviewsFilter;
  search?: string;
  sortBy?: ReviewsSortBy;
}

function getReviewSortOrder(sortBy: ReviewsSortBy): ReturnType<typeof desc>[] {
  switch (sortBy) {
    case "priority":
      // Unreplied first, then low-star, then written reviews, then newest.
      return [
        asc(sql`coalesce(${reviews.isReplied}, false)`),
        desc(sql`(${reviews.starRating} <= 3)`),
        desc(sql`(coalesce(btrim(${reviews.comment}), '') <> '')`),
        desc(reviews.reviewDate),
      ];
    case "date_asc":
      return [asc(reviews.reviewDate)];
    case "rating_desc":
      return [desc(reviews.starRating), desc(reviews.reviewDate)];
    case "rating_asc":
      return [asc(reviews.starRating), desc(reviews.reviewDate)];
    case "pending_first":
      return [asc(reviews.isReplied), desc(reviews.reviewDate)];
    case "date_desc":
    default:
      return [desc(reviews.reviewDate)];
  }
}

/**
 * Initial reviews page data for the server-rendered Reviews tab.
 * Keeps the first page server-first so the client does not wait for a round-trip
 * before rendering the actual reviews list.
 */
export async function getLocationReviews({
  locationId,
  page = 1,
  pageSize = 20,
  filter = "all",
  search,
  sortBy = "date_desc",
}: GetLocationReviewsParams): Promise<LocationReviewsResult | null> {
  if (!isValidUUID(locationId)) {
    return null;
  }

  const { userId, isAuthenticated } = await getCachedAuth();
  if (isAuthenticated !== true || (userId ?? "").trim() === "") {
    return null;
  }
  const uid = userId as string;

  const locationRows = await db
    .select({
      id: locations.id,
      averageRating: locations.averageRating,
    })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(and(eq(locations.id, locationId), eq(googleAccounts.profileId, uid)))
    .limit(1);

  if (locationRows.length === 0) {
    return null;
  }

  const conditions = [eq(reviews.locationId, locationId)];

  if (filter === "pending") {
    conditions.push(eq(reviews.isReplied, false));
  } else if (filter === "replied") {
    conditions.push(eq(reviews.isReplied, true));
  } else if (filter === "negative") {
    conditions.push(lte(reviews.starRating, 3));
  } else if (filter === "negative_pending") {
    conditions.push(eq(reviews.isReplied, false), lte(reviews.starRating, 3));
  }

  const searchTrimmed = (search ?? "").trim();
  // Star-only reviews waiting for a reply live in the group block, not in the list.
  if ((filter === "all" || filter === "pending") && searchTrimmed === "") {
    conditions.push(sql`not ${starOnlyUnreplied}`);
  }

  if (searchTrimmed !== "") {
    const searchPattern = `%${searchTrimmed}%`;
    conditions.push(
      or(
        ilike(reviews.reviewerName, searchPattern),
        ilike(reviews.comment, searchPattern),
      )!,
    );
  }

  const whereClause =
    conditions.length === 1 ? conditions[0] : and(...conditions);
  const offset = (page - 1) * pageSize;

  const [countsResult, { filteredCount }, reviewsRows] = await Promise.all([
    db
      .select({
        totalCount: count(),
        repliedCount: sql<number>`count(*) filter (where is_replied)`,
      })
      .from(reviews)
      .where(eq(reviews.locationId, locationId))
      .then((rows) => rows[0] ?? { totalCount: 0, repliedCount: 0 }),
    db
      .select({ filteredCount: count() })
      .from(reviews)
      .where(whereClause)
      .then((rows) => rows[0] ?? { filteredCount: 0 }),
    db
      .select({
        id: reviews.id,
        reviewerName: reviews.reviewerName,
        reviewerPhotoUrl: reviews.reviewerPhotoUrl,
        starRating: reviews.starRating,
        comment: reviews.comment,
        reviewDate: reviews.reviewDate,
        createdAt: reviews.createdAt,
        reply: reviews.reply,
        isReplied: reviews.isReplied,
        // Drafts written by the weekly/daily brief show as the pending reply.
        briefDraft: sql<string | null>`(
            select d.draft_reply from review_drafts d
            where d.review_id = ${reviews.id} and d.status = 'pending'
            order by d.created_at desc limit 1
          )`,
      })
      .from(reviews)
      .where(whereClause)
      .orderBy(...getReviewSortOrder(sortBy))
      .limit(pageSize)
      .offset(offset),
  ]);

  const totalCount = Number(countsResult.totalCount);
  const repliedCount = Number(countsResult.repliedCount);

  const averageRating =
    (locationRows[0]?.averageRating ?? "").trim() !== ""
      ? parseFloat(locationRows[0].averageRating as string)
      : 0;

  const transformedReviews: ReviewListItem[] = reviewsRows.map((review) => ({
    id: review.id,
    reviewerName: review.reviewerName ?? "Anonymous",
    reviewerPhotoUrl: review.reviewerPhotoUrl ?? null,
    starRating: review.starRating ?? 5,
    comment: review.comment ?? null,
    createTime: review.reviewDate?.toISOString() ?? "",
    updateTime: review.createdAt?.toISOString() ?? "",
    reply:
      (review.reply ?? "").trim() !== ""
        ? review.reply
        : review.isReplied !== true && (review.briefDraft ?? "").trim() !== ""
          ? review.briefDraft
          : null,
    isReplied: review.isReplied === true,
  }));

  return {
    reviews: transformedReviews,
    totalCount,
    filteredCount: Number(filteredCount),
    averageRating,
    pendingCount: totalCount - repliedCount,
    repliedCount,
    page,
    pageSize,
    hasMore: offset + transformedReviews.length < Number(filteredCount),
  };
}
