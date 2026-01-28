// app/api/agent/pending-actions/route.ts
// Returns pending AI-generated actions awaiting user approval

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import {
  reviewDrafts,
  suggestedPosts,
  locations,
  reviews,
} from "@/lib/db/schema";
import { eq, and, desc, inArray } from "drizzle-orm";
import { getClientIp, rateLimiters } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";
import { z } from "zod";

export const dynamic = "force-dynamic";

const pendingActionsRateLimiter = rateLimiters.strict;
const querySchema = z.object({
  locationId: z.string().uuid(),
  type: z.enum(["reviews", "posts"]).optional(),
});

interface PendingAction {
  id: string;
  type: "review_reply" | "post_creation" | "profile_update";
  title: string;
  description: string;
  createdAt: Date;
  priority: "low" | "medium" | "high";
}

export async function GET(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    if (pendingActionsRateLimiter) {
      const result = await pendingActionsRateLimiter.limit(clientIp);
      if (!result.success) {
        const retryAfter = Math.ceil((result.reset - Date.now()) / 1000);
        return NextResponse.json(
          {
            error: "Too many requests",
            message: "Rate limit exceeded. Please try again later.",
            retryAfter,
          },
          {
            status: 429,
            headers: {
              "X-RateLimit-Limit": result.limit.toString(),
              "X-RateLimit-Remaining": "0",
              "X-RateLimit-Reset": result.reset.toString(),
              "Retry-After": retryAfter.toString(),
            },
          },
        );
      }
    }

    const { searchParams } = new URL(req.url);
    const parsedQuery = querySchema.safeParse({
      locationId: searchParams.get("locationId"),
      type: searchParams.get("type") ?? undefined,
    });

    if (!parsedQuery.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsedQuery.error.flatten() },
        { status: 400 },
      );
    }

    const { locationId, type } = parsedQuery.data;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify ownership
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

    const actions: PendingAction[] = [];

    // Fetch pending review drafts
    if (!type || type === "reviews") {
      const pendingDrafts = await db.query.reviewDrafts.findMany({
        where: and(
          eq(reviewDrafts.locationId, locationId),
          eq(reviewDrafts.status, "pending"),
        ),
        orderBy: [desc(reviewDrafts.createdAt)],
        limit: 10,
      });

      // Batch fetch all reviews to avoid N+1 query
      const reviewIds = pendingDrafts.map((d) => d.reviewId);
      const reviewsList =
        reviewIds.length > 0
          ? await db.query.reviews.findMany({
              where: inArray(reviews.id, reviewIds),
            })
          : [];

      // Build a map for O(1) lookup
      const reviewsMap = new Map(reviewsList.map((r) => [r.id, r]));

      // Process each draft with cached review data
      for (const draft of pendingDrafts) {
        const review = reviewsMap.get(draft.reviewId);

        // Determine priority based on rating
        let priority: "low" | "medium" | "high" = "medium";
        if (review?.starRating && review.starRating <= 2) {
          priority = "high"; // Negative reviews are urgent
        } else if (review?.starRating && review.starRating >= 4) {
          priority = "low"; // Positive reviews can wait
        }

        const draftReplyText = draft.draftReply ?? "";
        actions.push({
          id: draft.id,
          type: "review_reply",
          title: review?.reviewerName || "Anonymous",
          description:
            draftReplyText.substring(0, 100) +
            (draftReplyText.length > 100 ? "..." : ""),
          createdAt: draft.createdAt,
          priority,
        });
      }
    }

    // Fetch pending suggested posts
    if (!type || type === "posts") {
      const pendingPosts = await db.query.suggestedPosts.findMany({
        where: and(
          eq(suggestedPosts.locationId, locationId),
          eq(suggestedPosts.status, "pending"),
        ),
        orderBy: [desc(suggestedPosts.createdAt)],
        limit: 10,
      });

      for (const post of pendingPosts) {
        const postContent = post.content ?? "";
        actions.push({
          id: post.id,
          type: "post_creation",
          title: post.topicType || "AI Post",
          description:
            postContent.substring(0, 100) +
            (postContent.length > 100 ? "..." : ""),
          createdAt: post.createdAt,
          priority: "medium",
        });
      }
    }

    // Sort by priority (high first) then by date
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    actions.sort((a, b) => {
      const priorityDiff =
        priorityOrder[a.priority] - priorityOrder[b.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return NextResponse.json({ actions });
  } catch (error) {
    const errorId = crypto.randomUUID();
    const stack = error instanceof Error ? error.stack : undefined;
    logger.error({
      action: "pendingActions.get",
      errorId,
      error: "Failed to fetch pending actions",
      stack,
    });
    return NextResponse.json(
      { error: "Failed to fetch pending actions", errorId },
      { status: 500 },
    );
  }
}
