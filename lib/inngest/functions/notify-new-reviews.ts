import { eq, and, inArray } from "drizzle-orm";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { googleAccounts, locations, profiles, reviews } from "@/lib/db/schema";
import { getNotificationSettings } from "@/lib/services/notification-service";
import { sendEmail } from "@/lib/email/send-email";
import {
  buildReviewAlertEmail,
  selectReviewsToEmail,
} from "@/lib/notifications/review-alerts";

export const notifyNewReviews = inngest.createFunction(
  {
    id: "notify-new-reviews",
    name: "Notifications: New Review Alerts",
    retries: 2,
  },
  { event: "app/reviews.notify" },
  async ({ event, step, logger }) => {
    const { locationId, reviewIds } = event.data;

    if (!locationId || !Array.isArray(reviewIds) || reviewIds.length === 0) {
      logger.info(
        `[notify-new-reviews] Skipping: invalid payload (locationId: ${locationId}, reviewIds count: ${reviewIds?.length ?? 0})`,
      );
      return { skipped: true, reason: "invalid_payload" };
    }

    // Step 1: Load location name and owner profile info
    const ownerData = await step.run("load-location-owner", async () => {
      const rows = await db
        .select({
          locationName: locations.locationName,
          profileId: profiles.id,
          email: profiles.email,
          fullName: profiles.fullName,
          isDemo: googleAccounts.isDemo,
        })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
        .where(eq(locations.id, locationId))
        .limit(1);

      return rows[0] ?? null;
    });

    // A demo account's mailbox does not exist: never mail it.
    if (ownerData?.isDemo === true) {
      return { skipped: true, reason: "demo_account" };
    }

    // Skip silently when the owner has no email
    if (!ownerData || !ownerData.email || ownerData.email.trim() === "") {
      logger.info(
        `[notify-new-reviews] Skipping review alerts for location ${locationId}: no owner email found`,
      );
      return { skipped: true, reason: "no_owner_email" };
    }

    // Step 2: Load the reviews by reviewIds restricted to that locationId
    // Selecting only id, reviewerName, starRating, comment, reviewDate (no embedding or fts)
    const fetchedReviews = await step.run("load-reviews", async () => {
      return await db
        .select({
          id: reviews.id,
          reviewerName: reviews.reviewerName,
          starRating: reviews.starRating,
          comment: reviews.comment,
          reviewDate: reviews.reviewDate,
        })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, locationId),
            inArray(reviews.id, reviewIds),
          ),
        );
    });

    if (fetchedReviews.length === 0) {
      logger.info(
        `[notify-new-reviews] No matching reviews found for location ${locationId}`,
      );
      return { sent: false, count: 0 };
    }

    // Step 3: Load notification settings
    const settings = await step.run("load-settings", async () => {
      const res = await getNotificationSettings(ownerData.profileId);
      if (res.success && res.data) {
        return {
          urgentReviews: res.data.urgentReviews,
          newReviews: res.data.newReviews,
        };
      }
      return {
        urgentReviews: ["push", "email"],
        newReviews: ["in-app"],
      };
    });

    // Step 4: Filter and sort reviews according to alert criteria
    const now = new Date();
    const normalizedReviews = fetchedReviews.map((r) => ({
      ...r,
      reviewDate: new Date(r.reviewDate),
    }));

    const selection = selectReviewsToEmail(normalizedReviews, settings, now);

    if (selection.reviews.length === 0) {
      logger.info(
        `[notify-new-reviews] No reviews matched alert criteria for location ${locationId} (${fetchedReviews.length} new reviews considered)`,
      );
      return { sent: false, count: 0 };
    }

    // Step 5: Build and send the alert email inside its own step.run to ensure idempotency on retries
    await step.run("send-review-alert-email", async () => {
      const emailContent = buildReviewAlertEmail({
        ownerName: ownerData.fullName,
        locationName: ownerData.locationName,
        reviews: selection.reviews,
        totalCount: selection.totalCount,
        locationId,
      });

      const sendResult = await sendEmail({
        to: ownerData.email,
        subject: emailContent.subject,
        html: emailContent.html,
      });

      if (!sendResult.success) {
        throw new Error(
          `Failed to send review alert email: ${JSON.stringify(sendResult.error ?? "unknown error")}`,
        );
      }

      return { sent: true, emailId: sendResult.id };
    });

    logger.info(
      `[notify-new-reviews] Sent review alert email to ${ownerData.email} for location ${locationId} (${selection.totalCount} reviews)`,
    );

    return { sent: true, count: selection.totalCount };
  },
);
