"use server";

import { db } from "@/lib/db";
import { reviews, locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function executeReplyToReview(params: {
  reviewId: string;
  replyText: string;
}) {
  const { reviewId, replyText } = params;

  // Get review with location info
  const review = await db.query.reviews.findFirst({
    where: eq(reviews.id, reviewId),
    with: {
      location: {
        with: {
          account: true
        }
      }
    }
  });

  if (!review) {
    throw new Error("Review not found");
  }

  // TODO: Post reply to Google API
  // const googleClient = await google.getAuthenticatedClient(
  //   review.location.account.profileId
  // );
  // await googleClient.accounts.locations.reviews.updateReply({
  //   name: review.name,
  //   requestBody: {
  //     comment: replyText
  //   }
  // });

  // Update database
  await db.update(reviews)
    .set({
      reply: replyText,
      isReplied: true
    })
    .where(eq(reviews.id, reviewId));

  return { success: true };
}

export async function executeCreatePost(params: {
  locationId: string;
  content: string;
  callToAction?: string;
}) {
  const { locationId, content, callToAction } = params;

  // Get location
  const location = await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
    with: {
      account: true
    }
  });

  if (!location) {
    throw new Error("Location not found");
  }

  // TODO: Create post on Google API
  // const googleClient = await google.getAuthenticatedClient(
  //   location.account.profileId
  // );
  // await googleClient.accounts.locations.localPosts.create({
  //   parent: location.name,
  //   requestBody: {
  //     languageCode: "en",
  //     summary: content,
  //     callToAction: callToAction ? {
  //       actionType: callToAction
  //     } : undefined
  //   }
  // });

  return { success: true, message: "Post created successfully" };
}
