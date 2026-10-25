"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { eq, and } from "drizzle-orm";
import { createSafeAction } from "@/lib/safe-action";
import { posts, locations, businessDna, keywords } from "@/lib/db/schema";
import { generateText } from "ai";
import { AI_CONFIG, CLAUDE_MODEL_ID } from "@/lib/ai/config";
import { trackAIUsage } from "@/lib/ai/track-usage";
import { assertQuota } from "@/lib/billing-gate";
import { sanitizeRatingClaims } from "@/lib/services/daily-brief-service";
import {
  buildPostGeneratorSystemPrompt,
  buildPostGeneratorUserPrompt,
  buildImproveContentPrompt,
  cleanGeneratedPostContent,
  type PostGenerationContext,
} from "@/lib/ai/prompts/post-generator";
import type { EnhancedBusinessDNA } from "@/lib/ai/prompts/context-builder";
import {
  HARD_RULE,
  mapTopicToContext,
  enforcePostCharLimit,
  calculateRemainingWrites,
  resolveTone,
  getLocationCity,
  type LocationAddress,
  type PostAiTopic,
} from "@/lib/posts/post-ai-helpers";
import {
  getValidAccessToken,
  isGoogleApiError,
  type GoogleApiError,
} from "@/lib/google/api-client";
import { deletePost as deleteGooglePost } from "@/lib/google/posts";
import { publishLocalPost } from "@/lib/posts/publish-post";

// ============================================================================
// PUBLISH POST
// ============================================================================

function revalidatePostPaths(locationId: string): void {
  for (const tab of ["posts", "overview", "profile"]) {
    revalidatePath(`/dashboard/locations/${locationId}/${tab}`);
  }
}

async function getLocationAccessToken(
  db: Parameters<Parameters<typeof createSafeAction>[1]>[1]["db"],
  locationId: string,
): Promise<string> {
  const location = await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
    with: { account: true },
  });
  const account = location?.account;
  const accessToken =
    account?.refreshToken !== undefined && account.refreshToken !== null
      ? await getValidAccessToken({
          id: account.id,
          accessToken: account.accessToken ?? "",
          refreshToken: account.refreshToken,
          tokenExpiresAt: account.tokenExpiresAt,
        })
      : null;
  if (accessToken === null || accessToken === "") {
    throw new Error(
      "Your Google connection expired. Reconnect Google in Settings to delete this post.",
    );
  }
  return accessToken;
}

async function recordPostPublish(
  userId: string,
  locationId: string,
): Promise<void> {
  await trackAIUsage({
    userId,
    locationId,
    actionType: "post_publish",
    modelName: "none",
    tokensInput: 0,
    tokensOutput: 0,
  });
}

const publishPostSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  summary: z
    .string()
    .min(1, "Post summary is required")
    .max(1500, "Summary cannot exceed 1500 characters"),
  callToAction: z
    .object({
      actionType: z.string(),
      url: z.string().optional().nullable(),
    })
    .optional()
    .nullable(),
  imageUrl: z.string().trim().optional().nullable(),
  suggestionId: z.string().uuid("Invalid suggestion ID").optional().nullable(),
  topicType: z.enum(["STANDARD", "EVENT", "OFFER"]).default("STANDARD"),
  event: z
    .object({
      title: z.string().trim().min(1).max(58),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      startTime: z
        .string()
        .regex(/^\d{2}:\d{2}$/)
        .optional(),
      endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      endTime: z
        .string()
        .regex(/^\d{2}:\d{2}$/)
        .optional(),
    })
    .optional()
    .nullable(),
  offer: z
    .object({
      couponCode: z.string().trim().max(58).optional(),
      redeemOnlineUrl: z.string().url().optional(),
      termsConditions: z.string().trim().max(5000).optional(),
    })
    .optional()
    .nullable(),
});

export const publishPost = createSafeAction(
  publishPostSchema,
  async (input, ctx) => {
    const { db, helpers, user } = ctx;
    const {
      locationId,
      summary,
      callToAction,
      imageUrl,
      suggestionId,
      topicType,
      event,
      offer,
    } = input;

    // 1. Verify location ownership
    const isOwner = await helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Location not found or unauthorized");
    }

    await assertQuota(user.id, "postsPerMonth");

    const result = await publishLocalPost({
      db,
      locationId,
      summary,
      callToAction,
      imageUrl,
      suggestionId,
      topicType,
      event,
      offer,
    });
    await recordPostPublish(user.id, locationId);

    revalidatePostPaths(locationId);

    return result;
  },
);

// ============================================================================
// DELETE POST
// ============================================================================

const deletePostSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  postId: z.string().uuid("Invalid post ID"),
});

export const deletePost = createSafeAction(
  deletePostSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;
    const { locationId, postId } = input;

    // 1. Verify location ownership
    const isOwner = await helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Location not found or unauthorized");
    }

    // 2. Fetch post
    const post = await db.query.posts.findFirst({
      where: and(eq(posts.id, postId), eq(posts.locationId, locationId)),
    });

    if (!post) {
      throw new Error("Post not found");
    }

    // 3. Delete from Google first; never drop a post locally that still
    // exists on Google, or the next sync brings it back.
    if (post.googlePostId) {
      const accessToken = await getLocationAccessToken(db, locationId);
      try {
        await deleteGooglePost(post.googlePostId, accessToken);
      } catch (error) {
        if (!isGoogleApiError(error)) throw error;
        const apiError = error as GoogleApiError;
        if (apiError.code !== "NOT_FOUND") {
          throw new Error(
            `Google API error deleting post: ${apiError.toUserMessage()}`,
            { cause: error },
          );
        }
      }
    }

    // 4. Delete from database
    await db
      .delete(posts)
      .where(and(eq(posts.id, postId), eq(posts.locationId, locationId)));

    revalidatePostPaths(locationId);

    return {
      success: true,
      message: "Post deleted successfully",
    };
  },
);

// ============================================================================
// GENERATE POST DRAFT (AI)
// ============================================================================

const generatePostDraftSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  topic: z.enum(["event", "offer", "menu", "update"] as const),
  note: z.string().max(300, "Note must be 300 characters or less").optional(),
  language: z.enum(["en", "ar"]).default("en"),
});

export const generatePostDraft = createSafeAction(
  generatePostDraftSchema,
  async (input, ctx) => {
    const { db, helpers, user } = ctx;
    const { locationId, topic, note, language } = input;

    // 1. Verify location ownership
    const isOwner = await helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Location not found or unauthorized");
    }

    // 2. Assert quota (free accounts get 5 per month, paid unlimited)
    // Note: aiPosts gates only AI post suggestions (overview); aiPostWritesPerMonth allows Free users 5 post writes/month.
    const entitlements = await assertQuota(user, "aiPostWritesPerMonth");

    // 3. Load location and Business DNA
    const [locationData] = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
        primaryCategory: locations.primaryCategory,
        description: locations.description,
        address: locations.address,
        averageRating: locations.averageRating,
        dna: businessDna,
      })
      .from(locations)
      .leftJoin(businessDna, eq(businessDna.locationId, locations.id))
      .where(eq(locations.id, locationId))
      .limit(1);

    if (!locationData) {
      throw new Error("Location not found");
    }

    const trackedKeywords = await db
      .select({ term: keywords.term })
      .from(keywords)
      .where(
        and(eq(keywords.locationId, locationId), eq(keywords.isActive, true)),
      )
      .limit(8);

    const seoKeywords = trackedKeywords.map((k) => k.term);
    const city = getLocationCity(
      locationData.address as LocationAddress | null,
    );

    let enhancedDna: EnhancedBusinessDNA | null = null;
    if (locationData.dna) {
      const dna = locationData.dna;
      enhancedDna = {
        voiceTone: dna.voiceTone ?? "professional",
        languageStyle: dna.languageStyle ?? "clear and concise",
        useEmojis: dna.useEmojis ?? false,
        signature: dna.signature,
        businessType: dna.businessType ?? "business",
        keyServices: (dna.keyServices as string[]) ?? [],
        keywords: seoKeywords,
        contactPhone: dna.contactPhone,
        contactEmail: dna.contactEmail,
        refundPolicy: dna.refundPolicy,
        bookingPolicy: dna.bookingPolicy,
        neverMention: (dna.neverMention as string[]) ?? [],
        allowDiscountOffers: dna.allowDiscountOffers ?? true,
        knowledgeBase: dna.knowledgeBase,
        faq: [],
      };
    }

    const tone = resolveTone(enhancedDna?.voiceTone);
    const mapped = mapTopicToContext(topic as PostAiTopic, note);

    const postContext: PostGenerationContext = {
      businessName: locationData.locationName,
      category: locationData.primaryCategory,
      city,
      description: locationData.description,
      seoKeywords,
      locale: language,
      dna: enhancedDna,
      topicType: mapped.topicType,
      tone,
      eventTitle: mapped.eventTitle,
      offerDetails: mapped.offerDetails,
    };

    let systemPrompt = buildPostGeneratorSystemPrompt(postContext);
    let userPrompt = buildPostGeneratorUserPrompt(postContext);

    if (mapped.noteInstruction) {
      userPrompt += `\n\n## USER NOTE / ANGLE:\n${mapped.noteInstruction}`;
    }

    systemPrompt += `\n\n- ${HARD_RULE}`;
    userPrompt += `\n\n- ${HARD_RULE}`;

    const result = await generateText({
      model: AI_CONFIG.chatModel,
      providerOptions: AI_CONFIG.providerOptions,
      maxOutputTokens: 600,
      system: systemPrompt,
      prompt: userPrompt,
    });

    const cleaned = cleanGeneratedPostContent(result.text);
    const sanitized = sanitizeRatingClaims(cleaned, locationData.averageRating);
    const finalText = enforcePostCharLimit(sanitized, 1500);

    await trackAIUsage({
      userId: user.id,
      locationId,
      actionType: "post",
      modelName: CLAUDE_MODEL_ID,
      tokensInput: result.usage?.inputTokens ?? 0,
      tokensOutput: result.usage?.outputTokens ?? 0,
    });

    const remaining = calculateRemainingWrites(
      entitlements.remaining.aiPostWritesPerMonth,
    );

    return {
      text: finalText,
      remaining,
    };
  },
);

// ============================================================================
// IMPROVE POST DRAFT (AI)
// ============================================================================

const improvePostDraftSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  text: z
    .string()
    .min(1, "Text is required")
    .max(1500, "Text must be 1500 characters or less"),
  language: z.enum(["en", "ar"]).default("en"),
});

export const improvePostDraft = createSafeAction(
  improvePostDraftSchema,
  async (input, ctx) => {
    const { db, helpers, user } = ctx;
    const { locationId, text, language } = input;

    // 1. Verify location ownership
    const isOwner = await helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Location not found or unauthorized");
    }

    // 2. Assert quota (free accounts get 5 per month, paid unlimited)
    // Note: aiPosts gates only AI post suggestions (overview); aiPostWritesPerMonth allows Free users 5 post writes/month.
    const entitlements = await assertQuota(user, "aiPostWritesPerMonth");

    // 3. Load location and Business DNA
    const [locationData] = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
        primaryCategory: locations.primaryCategory,
        description: locations.description,
        address: locations.address,
        averageRating: locations.averageRating,
        dna: businessDna,
      })
      .from(locations)
      .leftJoin(businessDna, eq(businessDna.locationId, locations.id))
      .where(eq(locations.id, locationId))
      .limit(1);

    if (!locationData) {
      throw new Error("Location not found");
    }

    const trackedKeywords = await db
      .select({ term: keywords.term })
      .from(keywords)
      .where(
        and(eq(keywords.locationId, locationId), eq(keywords.isActive, true)),
      )
      .limit(8);

    const seoKeywords = trackedKeywords.map((k) => k.term);
    const city = getLocationCity(
      locationData.address as LocationAddress | null,
    );

    let enhancedDna: EnhancedBusinessDNA | null = null;
    if (locationData.dna) {
      const dna = locationData.dna;
      enhancedDna = {
        voiceTone: dna.voiceTone ?? "professional",
        languageStyle: dna.languageStyle ?? "clear and concise",
        useEmojis: dna.useEmojis ?? false,
        signature: dna.signature,
        businessType: dna.businessType ?? "business",
        keyServices: (dna.keyServices as string[]) ?? [],
        keywords: seoKeywords,
        contactPhone: dna.contactPhone,
        contactEmail: dna.contactEmail,
        refundPolicy: dna.refundPolicy,
        bookingPolicy: dna.bookingPolicy,
        neverMention: (dna.neverMention as string[]) ?? [],
        allowDiscountOffers: dna.allowDiscountOffers ?? true,
        knowledgeBase: dna.knowledgeBase,
        faq: [],
      };
    }

    const tone = resolveTone(enhancedDna?.voiceTone);

    const postContext = {
      businessName: locationData.locationName,
      category: locationData.primaryCategory,
      city,
      description: locationData.description,
      seoKeywords,
      topicType: "STANDARD" as const,
      locale: language,
    };

    const { system: baseSystem, user: baseUser } = buildImproveContentPrompt(
      text,
      tone,
      enhancedDna,
      postContext,
    );

    const systemPrompt = `${baseSystem}\n\n- ${HARD_RULE}`;
    const userPrompt = `${baseUser}\n\n- ${HARD_RULE}`;

    const result = await generateText({
      model: AI_CONFIG.chatModel,
      providerOptions: AI_CONFIG.providerOptions,
      maxOutputTokens: 600,
      system: systemPrompt,
      prompt: userPrompt,
    });

    const cleaned = cleanGeneratedPostContent(result.text);
    const sanitized = sanitizeRatingClaims(cleaned, locationData.averageRating);
    const finalText = enforcePostCharLimit(sanitized, 1500);

    await trackAIUsage({
      userId: user.id,
      locationId,
      actionType: "post",
      modelName: CLAUDE_MODEL_ID,
      tokensInput: result.usage?.inputTokens ?? 0,
      tokensOutput: result.usage?.outputTokens ?? 0,
    });

    const remaining = calculateRemainingWrites(
      entitlements.remaining.aiPostWritesPerMonth,
    );

    return {
      text: finalText,
      remaining,
    };
  },
);
