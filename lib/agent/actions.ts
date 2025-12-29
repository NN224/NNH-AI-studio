"use server";

import { db } from "@/lib/db";
import { reviews, locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import {
  createMyBusinessClient,
  getValidAccessToken,
  type LocalPostRequestBody,
} from "@/lib/google/api-client";

// --- Helper to ensure resource name format ---
type LocationForResource = {
  googleLocationId: string | null;
  account: {
    googleAccountId: string | null;
  };
};

function ensureLocationResource(location: LocationForResource): string {
  let resource = location.googleLocationId;
  if (!resource) throw new Error("Location missing Google resource ID");

  if (!resource.startsWith("accounts/")) {
    const accountId = location.account.googleAccountId;
    if (!accountId) throw new Error("Linked Google Account ID missing");
    // Ensure account ID format
    const accResource = accountId.startsWith("accounts/") ? accountId : `accounts/${accountId}`;
    // Strip "locations/" prefix if present to avoid duplication, then append
    const locId = resource.replace(/^locations\//, "");
    resource = `${accResource}/locations/${locId}`;
  }
  return resource;
}

export async function executeReplyToReview(params: {
  reviewId: string;
  replyText: string;
}) {
  const { reviewId, replyText } = params;

  const review = await db.query.reviews.findFirst({
    where: eq(reviews.id, reviewId),
    with: { location: { with: { account: true } } }
  });

  if (!review) throw new Error("Review not found");

  const accessToken = await getValidAccessToken(review.location.account);
  if (!accessToken) throw new Error("Failed to refresh Google access token");

  const locationResource = ensureLocationResource(review.location);
  if (!review.googleReviewId) throw new Error("Review missing Google ID");

  const mybusiness = createMyBusinessClient(accessToken);

  await mybusiness.accounts.locations.reviews.updateReply({
    name: `${locationResource}/reviews/${review.googleReviewId}`,
    requestBody: { comment: replyText },
  });

  await db.update(reviews)
    .set({ reply: replyText, isReplied: true })
    .where(eq(reviews.id, reviewId));

  return { success: true };
}

export async function executeCreatePost(params: {
  locationId: string;
  content: string;
  callToAction?: string;
  url?: string; // Optional URL for CTA
}) {
  const { locationId, content, callToAction, url } = params;

  const location = await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
    with: { account: true }
  });

  if (!location) throw new Error("Location not found");

  const accessToken = await getValidAccessToken(location.account);
  if (!accessToken) throw new Error("Failed to refresh Google access token");

  const locationResource = ensureLocationResource(location);
  const mybusiness = createMyBusinessClient(accessToken);

  // Build the post body
  const requestBody: LocalPostRequestBody = {
    languageCode: "en",
    summary: content,
    topicType: "STANDARD", // Standard update
  };

  // Add Call To Action if provided
  if (callToAction && callToAction !== "CALL") {
    // For actions like BOOK, ORDER, LEARN_MORE, a URL is required
    const targetUrl = url || location.websiteUrl;
    if (targetUrl) {
      requestBody.callToAction = {
        actionType: callToAction,
        url: targetUrl
      };
    }
  } else if (callToAction === "CALL") {
    requestBody.callToAction = { actionType: "CALL" };
  }

  await mybusiness.accounts.locations.localPosts.create({
    parent: locationResource,
    requestBody,
  });

  return { success: true, message: "Post created successfully on Google" };
}
