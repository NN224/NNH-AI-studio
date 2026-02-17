// app/actions/ai-description.ts
"use server";

import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import {
  generateAIResponse,
  GRACEFUL_FALLBACK_RESPONSES,
} from "@/lib/ai/adapter";
import { checkAIAccess } from "@/lib/billing-gate";
import { logError, logWarn } from "@/lib/logger";

interface LocationContext {
  locationName: string;
  primaryCategory: string | null;
  address: {
    locality?: string | null;
    administrativeArea?: string | null;
    regionCode?: string | null;
  } | null;
  existingDescription: string | null;
  topReviewKeywords: string[];
}

// ============================================================================
// Zod Schemas
// ============================================================================

const generateDescriptionSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  tone: z.enum(["professional", "friendly", "luxury"], {
    message: "Tone must be 'professional', 'friendly', or 'luxury'",
  }),
});

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Verify user owns a location through ownership chain:
 * user → googleAccounts → locations
 */
async function verifyLocationOwnership(
  db: typeof import("@/lib/db").db,
  userId: string,
  locationId: string,
): Promise<{ isOwner: boolean; locationId?: string }> {
  const result = await db
    .select({ locationId: locations.id })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(eq(locations.id, locationId), eq(googleAccounts.profileId, userId)),
    )
    .limit(1);

  return result.length === 0
    ? { isOwner: false }
    : { isOwner: true, locationId: result[0].locationId };
}

/**
 * Extract top keywords from reviews for better description generation
 */
async function getReviewKeywords(
  db: typeof import("@/lib/db").db,
  locationId: string,
): Promise<string[]> {
  try {
    const recentReviews = await db
      .select({ comment: reviews.comment })
      .from(reviews)
      .where(eq(reviews.locationId, locationId))
      .limit(20);

    if (recentReviews.length === 0) return [];

    const allText = recentReviews
      .map((r: { comment: string | null }) => r.comment ?? "")
      .join(" ")
      .toLowerCase();

    const positiveKeywords = [
      "friendly",
      "professional",
      "quality",
      "excellent",
      "amazing",
      "helpful",
      "clean",
      "fast",
      "delicious",
      "fresh",
      "cozy",
      "atmosphere",
      "service",
      "staff",
      "food",
      "experience",
      "recommend",
      "best",
      "great",
      "fantastic",
      "wonderful",
    ];

    const foundKeywords = positiveKeywords.filter((kw) => allText.includes(kw));
    return foundKeywords.slice(0, 5);
  } catch {
    return [];
  }
}

// ============================================================================
// Safe Actions
// ============================================================================

/**
 * Generate an optimized business description using AI
 * Uses Gemini 2.0 Flash with graceful fallback
 */
export const generateDescription = createSafeAction(
  generateDescriptionSchema,
  async (input, ctx) => {
    const { user, db } = ctx;

    // Check AI access based on subscription plan
    await checkAIAccess(user.id);

    try {
      // Step 1: Verify ownership
      const { isOwner } = await verifyLocationOwnership(
        db,
        user.id,
        input.locationId,
      );

      if ((isOwner ?? false) !== true) {
        throw new Error(
          "Location not found or you don't have permission to access it",
        );
      }

      // Step 2: Get location data
      const locationData = await db
        .select({
          id: locations.id,
          accountId: locations.accountId,
          locationName: locations.locationName,
          primaryCategory: locations.primaryCategory,
          address: locations.address,
          description: locations.description,
        })
        .from(locations)
        .where(eq(locations.id, input.locationId))
        .limit(1);

      if (locationData.length === 0) {
        throw new Error("Location not found");
      }

      const loc = locationData[0];

      // Step 3: Get review keywords for context
      const topReviewKeywords = await getReviewKeywords(db, input.locationId);

      // Step 4: Build context for AI
      const context: LocationContext = {
        locationName: loc.locationName,
        primaryCategory: loc.primaryCategory,
        address: loc.address as LocationContext["address"],
        existingDescription: loc.description,
        topReviewKeywords,
      };

      // Step 5: Generate description
      const toneInstructions = {
        professional:
          "Write in a professional, informative tone that builds trust and credibility.",
        friendly:
          "Write in a warm, welcoming, and conversational tone that feels approachable.",
        luxury:
          "Write in an elegant, sophisticated tone that conveys premium quality and exclusivity.",
      };

      const locationCity =
        (context.address?.locality ?? "").trim() !== ""
          ? (context.address?.locality ?? "")
          : (context.address?.administrativeArea ?? "").trim() !== ""
            ? (context.address?.administrativeArea ?? "")
            : "";
      const keywordsText =
        topReviewKeywords.length > 0
          ? `Customers often mention: ${topReviewKeywords.join(", ")}.`
          : "";

      const systemPrompt = `You are an expert at writing Google Business Profile descriptions that rank well in local search. You write concise, engaging descriptions that convert viewers into customers.`;

      const userPrompt = `Generate an SEO-optimized Google Business Profile description for:

Business Name: ${context.locationName}
Category: ${(context.primaryCategory ?? "").trim() !== "" ? (context.primaryCategory ?? "Business") : "Business"}
Location: ${locationCity}
${keywordsText}
${(context.existingDescription ?? "").trim() !== "" ? `Current Description: ${context.existingDescription}` : ""}

Requirements:
1. ${toneInstructions[input.tone]}
2. Maximum 750 characters (strict limit)
3. Include the business name and location naturally
4. Highlight key services/products based on the category
5. Include a subtle call-to-action
6. Optimize for local SEO (mention city/area if relevant)
7. Do NOT use quotes, hashtags, or emojis
8. Write in first person plural (we, our, us)
9. Make it unique and engaging

Return ONLY the description text, nothing else.`;

      try {
        const text = await generateAIResponse(
          systemPrompt,
          userPrompt,
          "smart",
          {
            userId: user.id,
            locationId: input.locationId,
            actionType: "analyze",
          },
        );
        return { description: text.slice(0, 750) };
      } catch {
        logWarn("[AI Description] AI failed, using fallback template");
        return {
          description: GRACEFUL_FALLBACK_RESPONSES.description(
            context.locationName,
            (context.primaryCategory ?? "").trim() !== ""
              ? (context.primaryCategory ?? "business")
              : "business",
          ),
        };
      }
    } catch (error) {
      logError("[AI Description] Error:", error);

      // Re-throw for authorization errors
      if (
        error instanceof Error &&
        ((error.message ?? "").includes("No Google account") ||
          (error.message ?? "").includes("don't have permission"))
      ) {
        throw error;
      }

      // For other errors, return a graceful fallback
      return {
        description: GRACEFUL_FALLBACK_RESPONSES.description(
          "Your Business",
          "business",
        ),
      };
    }
  },
);

// ============================================================================
// Variations Action
// ============================================================================

const generateDescriptionVariationsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

export const generateDescriptionVariationsAction = createSafeAction(
  generateDescriptionVariationsSchema,
  async (input, ctx) => {
    const { user, db } = ctx;

    try {
      // Verify ownership
      const { isOwner } = await verifyLocationOwnership(
        db,
        user.id,
        input.locationId,
      );

      if ((isOwner ?? false) !== true) {
        throw new Error("Location not found or access denied");
      }

      const results = await Promise.all([
        generateDescription({
          locationId: input.locationId,
          tone: "professional",
        }),
        generateDescription({ locationId: input.locationId, tone: "friendly" }),
        generateDescription({ locationId: input.locationId, tone: "luxury" }),
      ]);

      const variations = results
        .filter(
          (r) =>
            r.success === true &&
            r.data?.description !== undefined &&
            (r.data?.description ?? "").trim() !== "",
        )
        .map((r) => r.data!.description);

      if (variations.length === 0) {
        throw new Error("Failed to generate descriptions");
      }

      return { variations };
    } catch (error) {
      logError("[Generate Description Variations] Failed:", error);
      throw error;
    }
  },
);
