// app/actions/ai-description.ts
"use server";

import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import {
  generateTextWithFallback,
  GRACEFUL_FALLBACK_RESPONSES,
  type AIMessage,
} from "@/lib/ai/adapter";

interface GenerateDescriptionResult {
  success: boolean;
  description?: string;
  error?: string;
}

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
 * Extract top keywords from reviews for better description generation
 */
async function getReviewKeywords(db: any, locationId: string): Promise<string[]> {
  try {
    // Get recent positive reviews (4-5 stars)
    const recentReviews = await db
      .select({ comment: reviews.comment })
      .from(reviews)
      .where(eq(reviews.locationId, locationId))
      .limit(20);

    if (recentReviews.length === 0) return [];

    // Simple keyword extraction - get frequently mentioned words
    const allText = recentReviews
      .map((r: { comment: string | null }) => r.comment || "")
      .join(" ")
      .toLowerCase();

    // Common positive keywords to look for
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
 * Now supports OpenAI, Google Gemini, and Anthropic Claude
 */
export const generateDescription = createSafeAction(
  generateDescriptionSchema,
  async (input, ctx) => {
    const { user, db } = ctx;
    const startTime = Date.now();

    try {
      // Step 1: Get user's Google account
      const googleAccount = await db
        .select({
          id: googleAccounts.id,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id))
        .limit(1);

      if (googleAccount.length === 0) {
        console.error("❌ [AI Description] No Google account found", {
          userId: user.id,
        });
        throw new Error("No Google account connected");
      }

      // Step 2: Verify ownership and get location data in single query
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
        .where(
          and(
            eq(locations.id, input.locationId),
            eq(locations.accountId, googleAccount[0].id) // ✅ Ownership verification
          )
        )
        .limit(1);

      if (locationData.length === 0) {
        console.error("❌ [AI Description] Location not found or unauthorized", {
          userId: user.id,
          locationId: input.locationId,
        });
        throw new Error("Location not found or you don't have permission to access it");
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

      // Step 5: Generate description with unified AI adapter
      const toneInstructions = {
        professional:
          "Write in a professional, informative tone that builds trust and credibility.",
        friendly:
          "Write in a warm, welcoming, and conversational tone that feels approachable.",
        luxury:
          "Write in an elegant, sophisticated tone that conveys premium quality and exclusivity.",
      };

      const locationCity =
        context.address?.locality || context.address?.administrativeArea || "";
      const keywordsText =
        topReviewKeywords.length > 0
          ? `Customers often mention: ${topReviewKeywords.join(", ")}.`
          : "";

      const systemPrompt = `You are an expert at writing Google Business Profile descriptions that rank well in local search. You write concise, engaging descriptions that convert viewers into customers.`;

      const userPrompt = `Generate an SEO-optimized Google Business Profile description for:

Business Name: ${context.locationName}
Category: ${context.primaryCategory || "Business"}
Location: ${locationCity}
${keywordsText}
${context.existingDescription ? `Current Description: ${context.existingDescription}` : ""}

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

      const messages: AIMessage[] = [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ];

      // Use fallback-enabled AI adapter
      const result = await generateTextWithFallback(messages, {
        maxTokens: 300,
        temperature: 0.7,
        enableFallback: true, // Try all providers if one fails
      });

      let finalDescription: string;

      if (result.success && result.text) {
        // AI generated successfully
        finalDescription = result.text.slice(0, 750);

        if (result.failedProviders && result.failedProviders.length > 0) {
          console.warn("⚠️ [AI Description] Some providers failed, but succeeded with:", {
            usedProvider: result.usedProvider,
            failedProviders: result.failedProviders,
          });
        }
      } else {
        // All providers failed - use graceful fallback template
        console.warn("⚠️ [AI Description] All AI providers failed, using template fallback", {
          failedProviders: result.failedProviders,
        });

        finalDescription = GRACEFUL_FALLBACK_RESPONSES.description(
          context.locationName,
          context.primaryCategory || "business"
        );
      }

      const duration = Date.now() - startTime;

      return { description: finalDescription };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error("❌ [AI Description] Generation failed", {
        timestamp: new Date().toISOString(),
        userId: user.id,
        locationId: input.locationId,
        tone: input.tone,
        duration: `${duration}ms`,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });

      // Even on unexpected errors, return a template so user isn't blocked
      // We re-throw only for authorization errors
      if (
        error instanceof Error &&
        (error.message.includes("No Google account") ||
          error.message.includes("don't have permission"))
      ) {
        throw error;
      }

      // For other errors, return a graceful fallback
      return {
        description: GRACEFUL_FALLBACK_RESPONSES.description(
          "Your Business",
          "business"
        ),
      };
    }
  }
);

// ============================================================================
// Legacy Wrappers (for backward compatibility)
// ============================================================================

/**
 * Get multiple description variations for user to choose (Safe Action)
 */
const generateDescriptionVariationsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
});

export const generateDescriptionVariationsAction = createSafeAction(
  generateDescriptionVariationsSchema,
  async (input, ctx) => {
    const startTime = Date.now();

    try {
      const results = await Promise.all([
        generateDescription({ locationId: input.locationId, tone: "professional" }),
        generateDescription({ locationId: input.locationId, tone: "friendly" }),
        generateDescription({ locationId: input.locationId, tone: "luxury" }),
      ]);

      const variations = results
        .filter((r) => r.success && r.data?.description)
        .map((r) => r.data!.description);

      if (variations.length === 0) {
        throw new Error("Failed to generate descriptions");
      }

      const duration = Date.now() - startTime;

      return { variations };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error("❌ [Generate Description Variations] Failed", {
        userId: ctx.user.id,
        locationId: input.locationId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${duration}ms`,
        requestId: ctx.requestId,
      });
      throw error;
    }
  }
);
