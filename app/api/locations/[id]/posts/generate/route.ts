// app/api/locations/[id]/posts/generate/route.ts

import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { googleAccounts, locations, businessDna, knowledgeBase } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { generateAIResponse } from "@/lib/ai/adapter";
import {
  buildPostGeneratorSystemPrompt,
  buildPostGeneratorUserPrompt,
  buildImproveContentPrompt,
  type PostGenerationContext,
} from "@/lib/ai/prompts/post-generator";
import type { EnhancedBusinessDNA } from "@/lib/ai/prompts/context-builder";
import { aiTones, postTopicTypes } from "@/lib/validations/post";

// ============================================================================
// Validation Schemas
// ============================================================================

const generateSchema = z.object({
  mode: z.enum(["generate", "improve"]),
  topicType: z.enum(postTopicTypes),
  tone: z.enum(aiTones),
  existingContent: z.string().optional(),
  eventTitle: z.string().optional(),
  offerDetails: z.string().optional(),
});

// ============================================================================
// POST - Generate Post Content
// ============================================================================

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: locationId } = await params;

    // 1. Validate request body
    const body = await request.json();
    const validationResult = generateSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Invalid request", details: validationResult.error.flatten() },
        { status: 400 }
      );
    }

    const { mode, topicType, tone, existingContent, eventTitle, offerDetails } =
      validationResult.data;

    // 2. Verify authentication
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // 3. Get user's Google account
    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return NextResponse.json(
        { error: "No Google account connected" },
        { status: 403 }
      );
    }

    // 4. Get location with ownership verification
    const locationData = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
        primaryCategory: locations.primaryCategory,
        description: locations.description,
      })
      .from(locations)
      .where(
        and(
          eq(locations.id, locationId),
          eq(locations.accountId, googleAccount[0].id)
        )
      )
      .limit(1);

    if (locationData.length === 0) {
      return NextResponse.json({ error: "Location not found" }, { status: 404 });
    }

    const location = locationData[0];

    // 5. Get Business DNA (optional but recommended)
    const dnaData = await db
      .select()
      .from(businessDna)
      .where(eq(businessDna.locationId, locationId))
      .limit(1);

    let enhancedDna: EnhancedBusinessDNA | null = null;

    if (dnaData.length > 0) {
      const dna = dnaData[0];

      // Get FAQ entries from knowledge base
      const faqEntries = await db
        .select({
          question: knowledgeBase.question,
          answer: knowledgeBase.answer,
          category: knowledgeBase.category,
        })
        .from(knowledgeBase)
        .where(eq(knowledgeBase.dnaId, dna.id))
        .limit(10);

      enhancedDna = {
        voiceTone: dna.voiceTone || "professional",
        languageStyle: dna.languageStyle || "clear and concise",
        useEmojis: dna.useEmojis ?? false,
        signature: dna.signature,
        businessType: dna.businessType || "business",
        keyServices: (dna.keyServices as string[]) || [],
        keywords: [], // Not in schema yet - can be added later
        contactPhone: dna.contactPhone,
        contactEmail: dna.contactEmail,
        refundPolicy: dna.refundPolicy,
        bookingPolicy: dna.bookingPolicy,
        neverMention: (dna.neverMention as string[]) || [],
        allowDiscountOffers: dna.allowDiscountOffers ?? true,
        knowledgeBase: dna.knowledgeBase,
        faq: faqEntries,
      };
    }

    // 6. Build context and generate content
    let generatedContent: string;

    if (mode === "improve" && existingContent) {
      // Improve existing content
      const { system, user: userPrompt } = buildImproveContentPrompt(
        existingContent,
        tone,
        enhancedDna
      );

      generatedContent = await generateAIResponse(system, userPrompt, "smart");
    } else {
      // Generate new content
      const context: PostGenerationContext = {
        businessName: location.locationName,
        category: location.primaryCategory,
        description: location.description,
        dna: enhancedDna,
        topicType,
        tone,
        eventTitle,
        offerDetails,
      };

      const systemPrompt = buildPostGeneratorSystemPrompt(context);
      const userPrompt = buildPostGeneratorUserPrompt(context);

      generatedContent = await generateAIResponse(systemPrompt, userPrompt, "smart");
    }

    // 7. Clean up the response
    const cleanedContent = generatedContent
      .trim()
      .replace(/^["']|["']$/g, "") // Remove surrounding quotes
      .replace(/^Post:\s*/i, "") // Remove "Post:" prefix if any
      .trim();

    return NextResponse.json({
      content: cleanedContent,
      metadata: {
        mode,
        topicType,
        tone,
        hasDna: !!enhancedDna,
        model: "gemini-2.0-flash",
      },
    });
  } catch (error) {
    console.error("Error generating post content:", error);

    // Return graceful fallback
    return NextResponse.json(
      {
        error: "Failed to generate content",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
