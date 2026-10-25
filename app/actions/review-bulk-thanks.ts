// app/actions/review-bulk-thanks.ts
"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { reviews } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { isRateLimitError } from "@/lib/google/api-client";
import { ERROR_CODES } from "@/lib/errors";
import { logInfo } from "@/lib/logger";
import {
  executePostReply,
  isAuthFailure,
  resolveReplyAccess,
} from "@/lib/reviews/execute-post-reply";
import { BULK_THANKS_MAX, isBulkThanksEligible } from "@/lib/reviews/star-only";
import { starOnlyUnreplied } from "@/lib/reviews/star-only-sql";

const bulkThanksSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  reviewIds: z
    .array(z.string().uuid("Invalid review ID"))
    .min(1, "At least one review ID is required")
    .max(BULK_THANKS_MAX, `Maximum ${BULK_THANKS_MAX} review IDs allowed`),
  text: z
    .string()
    .trim()
    .min(1, "Reply cannot be empty")
    .max(4096, "Reply is too long (max 4096 characters)"),
});

interface BulkThanksResult {
  sent: number;
  failed: number;
  skipped: number;
  reconnect: boolean;
}

/**
 * Posts one thank-you text to star-only reviews (no comment, 3+ stars, still unreplied).
 * The client list is never trusted: only rows that match in the database are posted,
 * one at a time, stopping on an auth or rate-limit error. Template text is not an AI
 * reply, so no AI quota is used.
 */
export const postBulkThanksAction = createSafeAction(
  bulkThanksSchema,
  async (input, ctx): Promise<BulkThanksResult> => {
    const { user, db } = ctx;

    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if ((isOwner ?? false) !== true) {
      throw new Error(ERROR_CODES.PERMISSION_DENIED);
    }

    const uniqueIds = Array.from(new Set(input.reviewIds));
    const rows = await db
      .select({
        id: reviews.id,
        googleReviewId: reviews.googleReviewId,
        googleReviewName: reviews.googleReviewName,
        locationId: reviews.locationId,
        isReplied: reviews.isReplied,
        comment: reviews.comment,
        starRating: reviews.starRating,
      })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, input.locationId),
          inArray(reviews.id, uniqueIds),
          starOnlyUnreplied,
        ),
      );
    const eligible = rows.filter(isBulkThanksEligible);
    let skipped = uniqueIds.length - eligible.length;
    if (eligible.length === 0) {
      return { sent: 0, failed: 0, skipped, reconnect: false };
    }

    const access = await resolveReplyAccess(db, input.locationId);
    if (access === null) {
      return { sent: 0, failed: 0, skipped: uniqueIds.length, reconnect: true };
    }

    let sent = 0;
    let failed = 0;
    let reconnect = false;
    for (const [index, review] of eligible.entries()) {
      try {
        await executePostReply({
          db,
          review,
          replyText: input.text,
          ...access,
          userId: user.id,
        });
        sent++;
      } catch (err) {
        failed++;
        reconnect = isAuthFailure(err);
        if (reconnect || isRateLimitError(err)) {
          skipped += eligible.length - index - 1;
          break;
        }
      }
    }

    revalidatePath(`/dashboard/locations/${input.locationId}/reviews`);
    logInfo("Bulk thanks posted", {
      userId: user.id,
      locationId: input.locationId,
      sent,
      failed,
      skipped,
    });
    return { sent, failed, skipped, reconnect };
  },
);
