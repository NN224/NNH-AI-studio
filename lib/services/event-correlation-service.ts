import { db } from "@/lib/db";
import { insightEvents, posts, reviews } from "@/lib/db/schema";
import { and, desc, eq, gte, lte } from "drizzle-orm";

export type EventType =
  | "new_review"
  | "negative_review"
  | "positive_review"
  | "new_post"
  | "profile_update"
  | "hours_change"
  | "photo_added";

export interface DetectedEvent {
  type: EventType;
  category: "content" | "engagement" | "ranking" | "competitor";
  date: Date;
  title: string;
  description: string;
  impactScore: number; // -100 to 100
  sourceType: "review" | "post" | "profile" | "keyword";
  sourceId: string;
  metadata?: Record<string, unknown>;
}

/**
 * Detect events that occurred in a date range for a location.
 */
export async function detectEvents(
  locationId: string,
  startDate: Date,
  endDate: Date,
): Promise<DetectedEvent[]> {
  const events: DetectedEvent[] = [];

  // 1) New / positive / negative reviews
  const newReviews = await db
    .select()
    .from(reviews)
    .where(
      and(
        eq(reviews.locationId, locationId),
        gte(reviews.createdAt, startDate),
        lte(reviews.createdAt, endDate),
      ),
    )
    .orderBy(desc(reviews.createdAt));

  for (const review of newReviews) {
    const rating = review.starRating ?? 3;
    let type: EventType = "new_review";
    let impactScore = 0;

    if (rating <= 2) {
      type = "negative_review";
      impactScore = -20;
    } else if (rating >= 4) {
      type = "positive_review";
      impactScore = 15;
    }

    events.push({
      type,
      category: "engagement",
      date: review.createdAt,
      title: `${rating}-Star Review Received`,
      description: `Review from ${
        review.reviewerName || "Anonymous"
      }: "${(review.comment || "").slice(0, 50)}${review.comment && review.comment.length > 50 ? "..." : ""}"`,
      impactScore,
      sourceType: "review",
      sourceId: review.id,
      metadata: { rating },
    });
  }

  // 2) New posts
  const newPosts = await db
    .select()
    .from(posts)
    .where(
      and(
        eq(posts.locationId, locationId),
        gte(posts.createdAt, startDate),
        lte(posts.createdAt, endDate),
      ),
    );

  for (const post of newPosts) {
    events.push({
      type: "new_post",
      category: "content",
      date: post.createdAt,
      title: "New Update Published",
      description: `Post content: ${(post.summary || "").slice(0, 60)}${
        post.summary && post.summary.length > 60 ? "..." : ""
      }`,
      impactScore: 10,
      sourceType: "post",
      sourceId: post.id,
      metadata: { topicType: post.topicType },
    });
  }

  // Sort by newest first
  return events.sort((a, b) => b.date.getTime() - a.date.getTime());
}

/**
 * Persist detected events while avoiding duplicates on the same source.
 */
export async function saveDetectedEvents(
  locationId: string,
  events: DetectedEvent[],
): Promise<void> {
  for (const event of events) {
    // Avoid duplicates for the same source
    const existing = await db.query.insightEvents.findFirst({
      where: (table, { eq, and }) =>
        and(
          eq(table.sourceId, event.sourceId),
          eq(table.sourceType, event.sourceType),
        ),
    });

    if (existing) continue;

    await db.insert(insightEvents).values({
      locationId,
      eventType: event.type,
      eventCategory: event.category,
      eventDate: event.date,
      title: event.title,
      description: event.description,
      impactScore: event.impactScore,
      sourceType: event.sourceType,
      sourceId: event.sourceId,
      metadata: event.metadata,
      isSignificant: Math.abs(event.impactScore) >= 15,
    });
  }
}
