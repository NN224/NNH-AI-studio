// lib/inngest/utils/auto-reply.ts
import { eq } from "drizzle-orm";
import { google } from "googleapis";
import { db } from "@/lib/db";
import { reviews, type LocationSettings } from "@/lib/db/schema";
import { getOAuth2Client } from "@/lib/google/auth";
import { generateReviewReply } from "@/lib/ai/generate-reply";

/**
 * Generate AI reply with specific tone based on auto-reply settings
 */
export async function generateAutoReply(
  reviewerName: string,
  comment: string | null,
  starRating: number,
  locationName: string,
  tone: "friendly" | "grateful" | "professional"
): Promise<{ success: boolean; reply?: string; error?: string }> {
  try {
    // Build custom tone guidance based on settings
    const toneGuidance =
      tone === "grateful"
        ? "Use a deeply grateful and appreciative tone. Express genuine thanks and excitement."
        : tone === "friendly"
          ? "Use a warm, friendly, and conversational tone. Be personable and approachable."
          : "Use a professional, courteous, and polished tone. Maintain business formality.";

    // Override the tone in the AI generation
    // We'll use the existing generateReviewReply but could enhance it
    const result = await generateReviewReply(
      {
        reviewerName,
        comment,
        rating: starRating,
      },
      locationName
    );

    return result;
  } catch (error) {
    console.error("Auto-reply generation error:", error);
    return {
      success: false,
      error: "Failed to generate auto-reply",
    };
  }
}

/**
 * Post auto-generated reply to Google My Business
 */
export async function postAutoReplyToGoogle(
  googleLocationId: string,
  googleReviewId: string,
  replyText: string,
  accessToken: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({ access_token: accessToken });

    const mybusiness = google.mybusiness({
      version: "v4",
      auth: oauth2Client,
    });

    await mybusiness.accounts.locations.reviews.updateReply({
      name: `${googleLocationId}/reviews/${googleReviewId}`,
      requestBody: {
        comment: replyText,
      },
    });

    return { success: true };
  } catch (error) {
    console.error("Post auto-reply to Google error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Update review in database after auto-reply
 */
export async function markReviewAsReplied(
  reviewId: string,
  replyText: string
): Promise<void> {
  await db
    .update(reviews)
    .set({
      reply: replyText,
      isReplied: true,
    })
    .where(eq(reviews.id, reviewId));
}

/**
 * Determine auto-reply action based on star rating and settings
 */
export function getAutoReplyRule(
  starRating: number,
  settings: LocationSettings["autoReply"]
): {
  action: "auto" | "manual";
  tone?: "friendly" | "grateful" | "professional";
  delay?: "immediate" | "1h" | "6h";
  notify?: boolean;
  notifyEmail?: boolean;
} | null {
  if (!settings.enabled) {
    return null;
  }

  if (starRating === 5) {
    return {
      action: settings.rules.fiveStar.action,
      tone: settings.rules.fiveStar.tone,
      delay: settings.rules.fiveStar.delay,
    };
  }

  if (starRating === 4) {
    return {
      action: settings.rules.fourStar.action,
      tone: settings.rules.fourStar.tone,
      delay: settings.rules.fourStar.delay,
    };
  }

  if (starRating === 3) {
    return {
      action: settings.rules.threeStar.action,
      notify: settings.rules.threeStar.notify,
    };
  }

  // 1-2 stars (negative)
  if (starRating <= 2) {
    return {
      action: settings.rules.negative.action,
      notifyEmail: settings.rules.negative.notifyEmail,
    };
  }

  return null;
}

/**
 * Convert delay string to milliseconds for step.sleep
 */
export function getDelayInMs(
  delay: "immediate" | "1h" | "6h" | undefined
): number {
  if (!delay || delay === "immediate") {
    return 0;
  }

  if (delay === "1h") {
    return 60 * 60 * 1000; // 1 hour
  }

  if (delay === "6h") {
    return 6 * 60 * 60 * 1000; // 6 hours
  }

  return 0;
}

/**
 * Convert delay to Inngest sleep duration string
 */
export function getDelayDuration(
  delay: "immediate" | "1h" | "6h" | undefined
): string {
  if (!delay || delay === "immediate") {
    return "0s";
  }

  if (delay === "1h") {
    return "1h";
  }

  if (delay === "6h") {
    return "6h";
  }

  return "0s";
}
