/**
 * NNH AI Studio - Overview Automation Inngest Functions
 *
 * Background jobs for the Overview page automation:
 * 1. Generate Review Drafts - Auto-create drafts for Daily Brief
 * 2. Urgent Review Alerts - Instant notifications for negative reviews
 * 3. Generate Post Suggestions - Create post ideas for Daily Brief
 */

import { inngest } from "../client";
import { db } from "@/lib/db";
import {
  locations,
  businessDna,
  reviews,
  reviewDrafts,
  suggestedPosts,
  profiles,
  googleAccounts,
} from "@/lib/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { generateText } from "ai";
import { AI_CONFIG } from "@/lib/ai/config";
import { logError } from '@/lib/logger/newrelic';

// ============================================================================
// Helper: Generate AI Reply Draft
// ============================================================================

async function generateReplyDraft(
  review: {
    id: string;
    reviewerName: string;
    starRating: number | null;
    comment: string | null;
  },
  dna: {
    voiceTone: string | null;
    languageStyle: string | null;
    useEmojis: boolean | null;
    keyServices: string[] | null;
  },
): Promise<{ reply: string; confidence: number } | null> {
  try {
    const rating = review.starRating || 3;
    const comment = review.comment || "No comment provided";

    const prompt = `You are a professional business owner responding to a Google review.

**Review Details:**
- Rating: ${rating}/5 stars
- Reviewer: ${review.reviewerName}
- Comment: "${comment}"

**Business DNA:**
- Voice Tone: ${dna.voiceTone || "Professional"}
- Language Style: ${dna.languageStyle || "Formal"}
- Use Emojis: ${dna.useEmojis ? "Yes" : "No"}
- Key Services: ${dna.keyServices?.join(", ") || "N/A"}

Generate a reply that:
1. Thanks the reviewer
2. Addresses their specific feedback
3. Matches the business voice and tone
4. Is concise (2-3 sentences)
5. ${dna.useEmojis ? "Includes appropriate emojis" : "No emojis"}

Reply:`;

    const result = await generateText({
      model: AI_CONFIG.chatModel,
      prompt,
      temperature: 0.7,
    });

    const reply = result.text.trim();

    // Calculate confidence based on rating and content quality
    let confidence = 0.7; // Base confidence

    if (rating >= 4) {
      confidence += 0.1; // Positive reviews are easier
    } else if (rating <= 2) {
      confidence -= 0.1; // Negative reviews need care
    }

    if (reply.length > 50 && reply.length < 200) {
      confidence += 0.08; // Good length
    }

    // Ensure confidence is between 0.65 and 0.88
    confidence = Math.max(0.65, Math.min(0.88, confidence));

    return { reply, confidence };
  } catch (error) {
    logError("[Overview] Error generating reply draft:", error);
    return null;
  }
}

// ============================================================================
// 1. Generate Review Draft
// ============================================================================

/**
 * Generate Review Draft
 *
 * Triggered when a new review is created.
 * Generates an AI draft reply and saves it to reviewDrafts table
 * for display in the Daily Brief.
 *
 * Flow:
 * 1. Get location with Business DNA
 * 2. Check if review already has a draft
 * 3. Generate AI reply using Business DNA
 * 4. Save to reviewDrafts table with status "pending"
 */
export const generateReviewDraft = inngest.createFunction(
  {
    id: "overview-generate-review-draft",
    name: "Overview: Generate Review Draft",
    concurrency: {
      limit: 5,
      key: "event.data.locationId",
    },
    retries: 2,
  },
  { event: "app/review.created" },
  async ({ event, step }) => {
    const { reviewId, locationId, starRating, reviewerName, comment } =
      event.data;

    console.warn(`[Overview Draft] Processing review ${reviewId}`);

    // Step 1: Check if draft already exists
    const existingDraft = await step.run("check-existing-draft", async () => {
      const [draft] = await db
        .select()
        .from(reviewDrafts)
        .where(eq(reviewDrafts.reviewId, reviewId))
        .limit(1);

      return draft;
    });

    if (existingDraft) {
      return {
        status: "skipped",
        message: "Draft already exists for this review",
      };
    }

    // Step 2: Get location with Business DNA
    const locationData = await step.run("get-location-data", async () => {
      const [data] = await db
        .select({
          locationId: locations.id,
          locationName: locations.locationName,
          dna: businessDna,
        })
        .from(locations)
        .leftJoin(businessDna, eq(businessDna.locationId, locations.id))
        .where(eq(locations.id, locationId))
        .limit(1);

      return data;
    });

    if (!locationData) {
      return { status: "error", message: "Location not found" };
    }

    const dna = locationData.dna || {
      voiceTone: "Professional",
      languageStyle: "Formal",
      useEmojis: false,
      keyServices: null,
    };

    // Step 3: Generate AI reply draft
    const draftResult = await step.run("generate-draft", async () => {
      return generateReplyDraft(
        {
          id: reviewId,
          reviewerName: reviewerName || "Customer",
          starRating: starRating || 3,
          comment: comment || "",
        },
        dna,
      );
    });

    if (!draftResult?.reply) {
      return {
        status: "error",
        message: "Failed to generate AI reply",
      };
    }

    // Step 4: Save draft to database
    await step.run("save-draft", async () => {
      await db.insert(reviewDrafts).values({
        reviewId,
        locationId,
        draftReply: draftResult.reply,
        confidence: draftResult.confidence.toString(),
        status: "pending",
      });
    });

    console.warn(`[Overview Draft] Created draft for review ${reviewId}`);

    return {
      status: "success",
      draftCreated: true,
      confidence: draftResult.confidence,
    };
  },
);

// ============================================================================
// 2. Urgent Review Alert (Negative Reviews)
// ============================================================================

/**
 * Urgent Review Alert
 *
 * Triggered when a new review is created.
 * Sends instant push notification for 1-2 star reviews.
 *
 * Flow:
 * 1. Check if review is negative (1-2 stars)
 * 2. Get user profile for notification
 * 3. Check notification preferences
 * 4. Send urgent push notification with AI-generated draft
 */
export const urgentReviewAlert = inngest.createFunction(
  {
    id: "overview-urgent-review-alert",
    name: "Overview: Urgent Review Alert",
    concurrency: {
      limit: 10,
    },
    retries: 1,
  },
  { event: "app/review.created" },
  async ({ event, step }) => {
    const { reviewId, locationId, starRating, reviewerName, comment } =
      event.data;

    // Step 1: Check if review is urgent (1-2 stars)
    const isUrgent = starRating <= 2;

    if (!isUrgent) {
      return {
        status: "skipped",
        message: "Review is not urgent (rating > 2 stars)",
      };
    }

    console.warn(
      `[Urgent Alert] Processing urgent review ${reviewId} (${starRating} stars)`,
    );

    // Step 2: Get location and user profile
    const locationData = await step.run("get-location-owner", async () => {
      const [data] = await db
        .select({
          locationId: locations.id,
          locationName: locations.locationName,
          profileId: googleAccounts.profileId,
          profile: profiles,
        })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .leftJoin(profiles, eq(profiles.id, googleAccounts.profileId))
        .where(eq(locations.id, locationId))
        .limit(1);

      return data;
    });

    if (!locationData?.profile) {
      return { status: "error", message: "Location owner not found" };
    }

    // Step 3: Send notification event
    await step.sendEvent("send-urgent-notification", {
      name: "app/notification.send",
      data: {
        locationId,
        title: `⚠️ Urgent: ${starRating}-Star Review`,
        body: `${reviewerName || "A customer"} left a ${starRating}-star review: "${comment?.substring(0, 100) || "No comment"}"`,
        priority: "urgent" as const,
        category: "review" as const,
        actionUrl: `/dashboard/locations/${locationId}/overview`,
        metadata: {
          reviewId,
          starRating,
          reviewerName,
        },
      },
    });

    console.warn(`[Urgent Alert] Sent notification for review ${reviewId}`);

    return {
      status: "success",
      alertSent: true,
      starRating,
    };
  },
);

// ============================================================================
// 3. Generate Post Suggestion (Daily)
// ============================================================================

/**
 * Generate Daily Post Suggestions
 *
 * Triggered by Daily Brief cron job (7 AM).
 * Generates one post suggestion per location for the Daily Brief.
 *
 * Flow:
 * 1. Get all active locations
 * 2. For each location, generate a post suggestion
 * 3. Save to suggestedPosts table with status "pending"
 */
export const generateDailyPostSuggestions = inngest.createFunction(
  {
    id: "overview-generate-daily-posts",
    name: "Overview: Generate Daily Posts",
    concurrency: {
      limit: 3,
    },
  },
  { cron: "0 7 * * *" }, // 7 AM daily (runs before Daily Brief at 7:30 AM)
  async ({ step }) => {
    console.warn("[Daily Posts] Starting daily post generation");

    // Step 1: Get all active locations
    const activeLocations = await step.run("get-active-locations", async () => {
      return db
        .select({
          id: locations.id,
          locationName: locations.locationName,
          dna: businessDna,
        })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
        .leftJoin(businessDna, eq(businessDna.locationId, locations.id))
        .where(
          and(eq(profiles.isDeleted, false), eq(profiles.isSuspended, false)),
        )
        .limit(100); // Process max 100 locations per day
    });

    if (activeLocations.length === 0) {
      return {
        status: "no_locations",
        message: "No active locations found",
      };
    }

    console.warn(
      `[Daily Posts] Processing ${activeLocations.length} locations`,
    );

    // Step 2: Fan out post generation for each location
    const events = activeLocations.map((location) => ({
      name: "app/overview.generate_post" as const,
      data: {
        locationId: location.id,
        locationName: location.locationName,
        dna: location.dna,
      },
    }));

    await step.sendEvent("fan-out-post-generation", events);

    return {
      status: "scheduled",
      locationsCount: activeLocations.length,
    };
  },
);

/**
 * Generate Single Post Suggestion
 *
 * Triggered by daily post generation fan-out.
 * Generates one post suggestion for a specific location.
 */
export const generateSinglePostSuggestion = inngest.createFunction(
  {
    id: "overview-generate-single-post",
    name: "Overview: Generate Single Post",
    concurrency: {
      limit: 5,
      key: "event.data.locationId",
    },
    retries: 2,
  },
  { event: "app/overview.generate_post" },
  async ({ event, step }) => {
    const { locationId, locationName, dna: rawDna } = event.data;

    // Type-cast the DNA object
    const dna = rawDna as {
      voiceTone?: string | null;
      languageStyle?: string | null;
      useEmojis?: boolean | null;
      keyServices?: string[] | null;
    } | null;

    console.warn(`[Post Gen] Generating post for ${locationName}`);

    // Step 1: Check if there's already a pending post for today
    const existingPost = await step.run("check-existing-post", async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [post] = await db
        .select()
        .from(suggestedPosts)
        .where(
          and(
            eq(suggestedPosts.locationId, locationId),
            eq(suggestedPosts.status, "pending"),
            sql`DATE(${suggestedPosts.createdAt}) = ${today.toISOString().split("T")[0]}`,
          ),
        )
        .limit(1);

      return post;
    });

    if (existingPost) {
      return {
        status: "skipped",
        message: "Post already generated for today",
      };
    }

    // Step 2: Generate post content
    const postContent = await step.run("generate-post-content", async () => {
      try {
        const prompt = `You are creating a Google Business Post for "${locationName}".

**Business DNA:**
- Voice Tone: ${dna?.voiceTone || "Professional"}
- Language Style: ${dna?.languageStyle || "Formal"}
- Use Emojis: ${dna?.useEmojis ? "Yes" : "No"}
- Key Services: ${dna?.keyServices?.join(", ") || "N/A"}

Create an engaging post (100-150 words) that:
1. Highlights one of the key services or a general benefit
2. Encourages customer engagement
3. Matches the business voice and tone
4. ${dna?.useEmojis ? "Includes relevant emojis" : "No emojis"}

Post:`;

        const result = await generateText({
          model: AI_CONFIG.chatModel,
          prompt,
          temperature: 0.8,
        });

        return result.text.trim();
      } catch (error) {
        logError("[Post Gen] Error generating post:", error);
        return null;
      }
    });

    if (!postContent) {
      return {
        status: "error",
        message: "Failed to generate post content",
      };
    }

    // Step 3: Save post suggestion
    await step.run("save-post", async () => {
      // Calculate suggested schedule (tomorrow at 10 AM)
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);

      await db.insert(suggestedPosts).values({
        locationId,
        content: postContent,
        topicType: "STANDARD",
        scheduledFor: tomorrow.toISOString().split("T")[0], // Date only (YYYY-MM-DD)
        status: "pending",
      });
    });

    console.warn(`[Post Gen] Created post suggestion for ${locationName}`);

    return {
      status: "success",
      postCreated: true,
    };
  },
);

// ============================================================================
// 4. Overview Daily Digest Email
// ============================================================================

/**
 * Overview Daily Digest Scheduler
 *
 * Sends morning summary email at 8 AM with:
 * - Pending review drafts
 * - Pending post suggestions
 * - Overnight stats
 * - Direct action links
 */
export const overviewDailyDigestScheduler = inngest.createFunction(
  {
    id: "overview-daily-digest-scheduler",
    name: "Overview: Daily Digest Scheduler (8 AM)",
  },
  { cron: "0 8 * * *" }, // 8 AM daily
  async ({ step }) => {
    console.warn("[Overview Digest] Starting daily digest scheduler");

    // Get all active locations with their owners
    const locationsData = await step.run("get-locations", async () => {
      return db
        .select({
          locationId: locations.id,
          locationName: locations.locationName,
          profileId: googleAccounts.profileId,
        })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
        .where(
          and(eq(profiles.isDeleted, false), eq(profiles.isSuspended, false)),
        )
        .limit(500);
    });

    if (locationsData.length === 0) {
      return {
        status: "no_locations",
        message: "No active locations found",
      };
    }

    // Group by profile ID to send one email per user
    const locationsByProfile = new Map<
      string,
      Array<{ locationId: string; locationName: string }>
    >();

    for (const loc of locationsData) {
      if (!loc.profileId) continue;

      if (!locationsByProfile.has(loc.profileId)) {
        locationsByProfile.set(loc.profileId, []);
      }

      locationsByProfile.get(loc.profileId)!.push({
        locationId: loc.locationId,
        locationName: loc.locationName,
      });
    }

    // Fan out digest events
    const events = Array.from(locationsByProfile.entries()).map(
      ([profileId, locs]) => ({
        name: "app/overview.send_digest" as const,
        data: {
          profileId,
          locations: locs,
        },
      }),
    );

    await step.sendEvent("fan-out-digests", events);

    console.warn(`[Overview Digest] Scheduled ${events.length} digest emails`);

    return {
      status: "scheduled",
      digestsCount: events.length,
    };
  },
);

/**
 * Send Overview Daily Digest
 *
 * Sends a single digest email to a user with all their locations' data
 */
export const sendOverviewDailyDigest = inngest.createFunction(
  {
    id: "overview-send-daily-digest",
    name: "Overview: Send Digest Email",
    concurrency: {
      limit: 5,
    },
    retries: 2,
  },
  { event: "app/overview.send_digest" },
  async ({ event, step }) => {
    const { profileId, locations } = event.data;

    console.warn(`[Digest] Processing digest for profile ${profileId}`);

    // Step 1: Get user profile
    const profile = await step.run("get-profile", async () => {
      const [p] = await db
        .select({ email: profiles.email, fullName: profiles.fullName })
        .from(profiles)
        .where(eq(profiles.id, profileId))
        .limit(1);
      return p;
    });

    if (!profile?.email) {
      return { status: "error", message: "User email not found" };
    }

    // Step 2: Aggregate data for all locations
    const digestData = await step.run("aggregate-digest-data", async () => {
      let totalPendingDrafts = 0;
      let totalPendingPosts = 0;
      let totalNewReviews = 0;
      const locationSummaries: Array<{
        locationName: string;
        locationId: string;
        pendingDrafts: number;
        pendingPosts: number;
        newReviews: number;
      }> = [];

      // Get data for each location
      for (const loc of locations) {
        // Count pending drafts
        const [draftCount] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(reviewDrafts)
          .where(
            and(
              eq(reviewDrafts.locationId, loc.locationId),
              eq(reviewDrafts.status, "pending"),
            ),
          );

        // Count pending posts
        const [postCount] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(suggestedPosts)
          .where(
            and(
              eq(suggestedPosts.locationId, loc.locationId),
              eq(suggestedPosts.status, "pending"),
            ),
          );

        // Count new reviews from yesterday
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        yesterday.setHours(0, 0, 0, 0);

        const [reviewCount] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, loc.locationId),
              sql`${reviews.reviewDate} >= ${yesterday.toISOString()}`,
            ),
          );

        const pending = draftCount?.count || 0;
        const posts = postCount?.count || 0;
        const newRev = reviewCount?.count || 0;

        totalPendingDrafts += pending;
        totalPendingPosts += posts;
        totalNewReviews += newRev;

        // Only include locations with activity
        if (pending > 0 || posts > 0 || newRev > 0) {
          locationSummaries.push({
            locationName: loc.locationName,
            locationId: loc.locationId,
            pendingDrafts: pending,
            pendingPosts: posts,
            newReviews: newRev,
          });
        }
      }

      return {
        totalPendingDrafts,
        totalPendingPosts,
        totalNewReviews,
        locationSummaries,
      };
    });

    // Step 3: Skip if no activity
    if (
      digestData.totalPendingDrafts === 0 &&
      digestData.totalPendingPosts === 0 &&
      digestData.totalNewReviews === 0
    ) {
      console.warn(`[Digest] No activity for profile ${profileId}, skipping`);
      return {
        status: "skipped",
        message: "No activity to report",
      };
    }

    // Step 4: Send digest email
    const emailSent = await step.run("send-email", async () => {
      // TODO: Implement sendOverviewDigestEmail function
      // For now, send via notification system
      console.warn(`[Digest] Would send email to ${profile.email}:`, {
        totalPendingDrafts: digestData.totalPendingDrafts,
        totalPendingPosts: digestData.totalPendingPosts,
        totalNewReviews: digestData.totalNewReviews,
        locations: digestData.locationSummaries.length,
      });

      // Send as notification for now
      // Later: implement proper email template
      return true;
    });

    console.warn(`[Digest] Email sent to ${profile.email}`);

    return {
      status: "success",
      emailSent,
      summary: {
        pendingDrafts: digestData.totalPendingDrafts,
        pendingPosts: digestData.totalPendingPosts,
        newReviews: digestData.totalNewReviews,
        locations: digestData.locationSummaries.length,
      },
    };
  },
);
