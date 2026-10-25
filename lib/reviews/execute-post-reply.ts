import { and, eq, inArray } from "drizzle-orm";
import {
  agentActions,
  googleAccounts,
  locations,
  reviews,
} from "@/lib/db/schema";
import type { ActionContext } from "@/lib/safe-action";
import {
  createMyBusinessClient,
  isGoogleApiError,
  getValidAccessToken,
  buildResourceName,
} from "@/lib/google/api-client";
import { logError } from "@/lib/logger";
import { getPendingReplyActionIdsForReview } from "@/lib/reviews/review-agent-actions";

interface ExecutePostReplyParams {
  db: ActionContext["db"];
  review: {
    id: string;
    googleReviewId: string | null;
    googleReviewName: string | null;
    locationId: string;
  };
  replyText: string;
  googleAccountId: string | null;
  googleLocationId: string | null;
  accessToken: string;
  userId: string;
}

export function isAuthFailure(error: unknown): boolean {
  if (isGoogleApiError(error)) {
    return (
      error.code === "UNAUTHORIZED" ||
      error.code === "FORBIDDEN" ||
      error.status === 401 ||
      error.status === 403
    );
  }
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes("reconnect") ||
      msg.includes("unauthorized") ||
      msg.includes("permission denied") ||
      msg.includes("token refresh failed") ||
      msg.includes("authorization has expired")
    );
  }
  return false;
}

/**
 * Shared internal helper for posting reply to Google API and updating DB
 */
export async function executePostReply({
  db,
  review,
  replyText,
  googleAccountId,
  googleLocationId,
  accessToken,
  userId,
}: ExecutePostReplyParams): Promise<void> {
  // Use the full review name from Google if available, otherwise build it
  let reviewName: string = review.googleReviewName ?? "";

  if (reviewName.trim() === "") {
    const accountId = (googleAccountId ?? "").trim();
    const locId = (googleLocationId ?? "").trim();
    if (accountId === "" || locId === "") {
      throw new Error("Location has no Google account or location ID");
    }
    const parentName = buildResourceName(accountId, locId);
    reviewName = `${parentName}/reviews/${review.googleReviewId}`;
  }

  const mybusiness = createMyBusinessClient(accessToken);
  await mybusiness.accounts.locations.reviews.updateReply({
    name: reviewName,
    requestBody: {
      comment: replyText,
    },
  });

  // Update database
  await db
    .update(reviews)
    .set({
      reply: replyText,
      isReplied: true,
    })
    .where(eq(reviews.id, review.id));

  // Update any pending agent approval actions
  const pendingReplyActions = await db
    .select({
      id: agentActions.id,
      actionData: agentActions.actionData,
    })
    .from(agentActions)
    .where(
      and(
        eq(agentActions.locationId, review.locationId),
        eq(agentActions.actionType, "reply_to_review"),
        eq(agentActions.status, "pending_approval"),
      ),
    );

  const pendingActionIds = getPendingReplyActionIdsForReview(
    pendingReplyActions,
    review.id,
  );

  if (pendingActionIds.length > 0) {
    await db
      .update(agentActions)
      .set({
        status: "executed",
        userDecision: "approve",
        decidedAt: new Date(),
        decidedBy: userId,
        executedAt: new Date(),
        executionResult: {
          source: "manual_post_reply",
          replyText,
        },
        outcomeSuccess: true,
        updatedAt: new Date(),
      })
      .where(inArray(agentActions.id, pendingActionIds));
  }
}

interface ReplyAccess {
  googleAccountId: string | null;
  googleLocationId: string | null;
  accessToken: string;
}

/** Google credentials for posting replies at one location; null when the connection needs a reconnect. */
export async function resolveReplyAccess(
  db: ActionContext["db"],
  locationId: string,
): Promise<ReplyAccess | null> {
  const [location] = await db
    .select({
      googleLocationId: locations.googleLocationId,
      accountId: locations.accountId,
    })
    .from(locations)
    .where(eq(locations.id, locationId))
    .limit(1);
  if (location === undefined) throw new Error("Location not found");

  const [account] = await db
    .select({
      id: googleAccounts.id,
      googleAccountId: googleAccounts.googleAccountId,
      accessToken: googleAccounts.accessToken,
      refreshToken: googleAccounts.refreshToken,
      tokenExpiresAt: googleAccounts.tokenExpiresAt,
      status: googleAccounts.status,
    })
    .from(googleAccounts)
    .where(eq(googleAccounts.id, location.accountId))
    .limit(1);
  if (account === undefined) throw new Error("Google account not found");

  if (account.status === "disconnected" || account.status === "expired") {
    return null;
  }
  const accessToken = await getValidAccessToken(account);
  if (
    accessToken === null ||
    accessToken === undefined ||
    accessToken.trim() === ""
  ) {
    logError("Reply access: token refresh failed", { accountId: account.id });
    return null;
  }
  return {
    googleAccountId: account.googleAccountId,
    googleLocationId: location.googleLocationId,
    accessToken,
  };
}
