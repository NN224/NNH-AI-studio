// app/actions/ai-description.ts
"use server";

import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations, reviews } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { generateText, type AIMessage } from "@/lib/ai/adapter";
import { ACTIVE_PROVIDER } from "@/lib/ai/config";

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

/**
 * Extract top keywords from reviews for better description generation
 */
async function getReviewKeywords(locationId: string): Promise<string[]> {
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
      .map((r) => r.comment || "")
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

/**
 * Generate an optimized business description using AI
 * Now supports OpenAI, Google Gemini, and Anthropic Claude
 */
export async function generateDescriptionAction(
  locationId: string,
  tone: "professional" | "friendly" | "luxury" = "professional"
): Promise<GenerateDescriptionResult> {
  try {
    // 1. Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Not authenticated" };
    }

    // 2. Get user's Google account
    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return { success: false, error: "No Google account connected" };
    }

    // 3. Verify user owns this location and get location data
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
      .where(eq(locations.id, locationId))
      .limit(1);

    if (locationData.length === 0) {
      return { success: false, error: "Location not found" };
    }

    const loc = locationData[0];

    if (loc.accountId !== googleAccount[0].id) {
      return {
        success: false,
        error: "You don't have permission to access this location",
      };
    }

    // 4. Get review keywords
    const topReviewKeywords = await getReviewKeywords(locationId);

    // 5. Build context for AI
    const context: LocationContext = {
      locationName: loc.locationName,
      primaryCategory: loc.primaryCategory,
      address: loc.address as LocationContext["address"],
      existingDescription: loc.description,
      topReviewKeywords,
    };

    // 6. Generate description with unified AI adapter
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
1. ${toneInstructions[tone]}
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

    // Use unified AI adapter
    const result = await generateText(messages, {
      maxTokens: 300,
      temperature: 0.7,
    });

    if (!result.success || !result.text) {
      return {
        success: false,
        error: result.error || "Failed to generate description",
      };
    }

    // Ensure it's within 750 characters
    const finalDescription = result.text.slice(0, 750);

    return {
      success: true,
      description: finalDescription,
    };
  } catch (error) {
    console.error(`[${ACTIVE_PROVIDER}] Generate description error:`, error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to generate description",
    };
  }
}

/**
 * Get multiple description variations for user to choose
 */
export async function generateDescriptionVariationsAction(
  locationId: string
): Promise<{ success: boolean; variations?: string[]; error?: string }> {
  try {
    const results = await Promise.all([
      generateDescriptionAction(locationId, "professional"),
      generateDescriptionAction(locationId, "friendly"),
      generateDescriptionAction(locationId, "luxury"),
    ]);

    const variations = results
      .filter((r) => r.success && r.description)
      .map((r) => r.description!);

    if (variations.length === 0) {
      return { success: false, error: "Failed to generate descriptions" };
    }

    return { success: true, variations };
  } catch (error) {
    console.error("Generate variations error:", error);
    return { success: false, error: "Failed to generate variations" };
  }
}
