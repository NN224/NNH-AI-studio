import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { agentActions, reviews } from "@/lib/db/schema";

interface SaveReviewReplyDraftForApprovalInput {
  database: typeof db;
  locationId: string;
  reviewId: string;
  reviewerName: string | null | undefined;
  starRating: number;
  comment: string | null;
  draftReply: string;
  reasoning: string;
  confidenceScore: number;
  priority: "high" | "medium" | "low";
  metadata?: Record<string, unknown>;
  expiresAt?: Date;
}

export async function saveReviewReplyDraftForApproval({
  database,
  locationId,
  reviewId,
  reviewerName,
  starRating,
  comment,
  draftReply,
  reasoning,
  confidenceScore,
  priority,
  metadata,
  expiresAt,
}: SaveReviewReplyDraftForApprovalInput): Promise<void> {
  await database
    .update(reviews)
    .set({ reply: draftReply })
    .where(eq(reviews.id, reviewId));

  await database.insert(agentActions).values({
    locationId,
    actionType: "reply_to_review",
    actionData: {
      reviewId,
      reviewerName,
      starRating,
      comment,
      draftReply,
      ...(metadata ?? {}),
    },
    reasoning,
    confidenceScore,
    priority,
    status: "pending_approval",
    requiresApproval: true,
    expiresAt: expiresAt ?? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });
}
