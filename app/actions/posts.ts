"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import {
  posts,
  locations,
  googleAccounts,
  businessDna,
  knowledgeBase,
  keywords,
} from "@/lib/db/schema";
import { eq, desc, count, and, type SQL } from "drizzle-orm";
import { inngest } from "@/lib/inngest/client";
import { generateAIResponse } from "@/lib/ai/adapter";
import {
  buildPostGeneratorSystemPrompt,
  buildPostGeneratorUserPrompt,
  buildImproveContentPrompt,
  cleanGeneratedPostContent,
  isGeneratedPostTooThin,
  type PostGenerationContext,
} from "@/lib/ai/prompts/post-generator";
import type { EnhancedBusinessDNA } from "@/lib/ai/prompts/context-builder";
import { checkAIAccess } from "@/lib/billing-gate";
import { postTopicTypes, aiTones } from "@/lib/validations/post";
import { extractKeywords } from "@/lib/business-dna/extractors";

// ============================================================================
// Shared Types
// ============================================================================

const postStates = [
  "LIVE",
  "SCHEDULED",
  "EXPIRED",
  "REJECTED",
  "PROCESSING",
] as const;
const topicTypes = ["STANDARD", "EVENT", "OFFER", "ALERT"] as const;
// Match Google Business Profile CTA types + form validation types
const ctaActionTypes = [
  "NONE",
  "BOOK",
  "ORDER",
  "BUY",
  "LEARN_MORE",
  "SIGN_UP",
  "CALL",
  "GET_OFFER",
  "SHOP",
] as const;

interface LocationAddress {
  locality?: string | null;
  city?: string | null;
  administrativeArea?: string | null;
}

const hasValue = (value: string | null | undefined): value is string =>
  typeof value === "string" && value.trim().length > 0;

function getLocationCity(address: LocationAddress | null): string | null {
  if (address === null) {
    return null;
  }

  if (hasValue(address.locality)) {
    return address.locality.trim();
  }

  if (hasValue(address.city)) {
    return address.city.trim();
  }

  if (hasValue(address.administrativeArea)) {
    return address.administrativeArea.trim();
  }

  return null;
}

function mergeSeoKeywords(
  trackedKeywords: string[],
  derivedKeywords: string[],
): string[] {
  return [...new Set([...trackedKeywords, ...derivedKeywords])]
    .map((keyword) => keyword.trim())
    .filter((keyword) => keyword !== "")
    .slice(0, 8);
}

// ============================================================================
// GET POSTS (List with pagination and filters)
// ============================================================================
// NOTE: This action is kept for client-side pagination/loading more in PostsClient.
// TODO: Consider migrating to searchParams in URL for better SEO and server-side rendering.
// The initial data is now fetched via DAL (app/data/posts.ts) in the Server Component.
// ============================================================================

const getPostsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20),
  type: z.enum(topicTypes).optional(),
  state: z.enum(postStates).optional(),
});

/**
 * Get posts with pagination and filtering (for client-side pagination/loading more)
 *
 * NOTE: Initial page load should use DAL (app/data/posts.ts) in Server Component.
 * This action is kept for "Load More" button and client-side filtering.
 *
 * TODO: Consider migrating to searchParams in URL for better SEO:
 * - Use router.push() with searchParams for filters
 * - Server Component will read searchParams and fetch via DAL
 * - Remove this action once migration is complete
 */
export const getPostsAction = createSafeAction(
  getPostsSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;
    const { locationId, page, limit, type, state } = input;

    // Verify ownership
    if (!(await helpers.verifyLocationOwnership(locationId))) {
      throw new Error("Location not found or unauthorized");
    }

    const offset = (page - 1) * limit;

    // Build filter conditions
    const conditions: SQL[] = [eq(posts.locationId, locationId)];

    if (type) {
      conditions.push(eq(posts.topicType, type));
    }

    if (state) {
      conditions.push(eq(posts.state, state));
    }

    const whereClause =
      conditions.length === 1 ? conditions[0] : and(...conditions);

    // Get total count (all posts for this location - for stats)
    const [{ allPostsCount }] = await db
      .select({ allPostsCount: count() })
      .from(posts)
      .where(eq(posts.locationId, locationId));

    // Get filtered count (for pagination)
    const [{ filteredCount }] = await db
      .select({ filteredCount: count() })
      .from(posts)
      .where(whereClause);

    // Fetch posts with pagination and filters
    const locationPosts = await db.query.posts.findMany({
      where: whereClause,
      orderBy: [desc(posts.createdAt)],
      limit: limit,
      offset: offset,
    });

    // Map to UI format
    const mappedPosts = locationPosts.map((post) => ({
      id: post.id,
      googlePostId: post.googlePostId,
      topicType: post.topicType,
      summary: post.summary,
      callToAction: post.callToAction,
      event: post.event,
      offer: post.offer,
      mediaItems: post.mediaItems,
      state: post.state,
      searchUrl: post.searchUrl,
      createTime: post.createdAt?.toISOString() ?? new Date().toISOString(),
      updateTime: post.updatedAt?.toISOString() ?? new Date().toISOString(),
      scheduledAt: post.scheduledAt?.toISOString() ?? null,
      viewCount: post.viewCount ?? 0,
      clickCount: post.clickCount ?? 0,
    }));

    // Get stats (from ALL posts, not filtered)
    const allPosts = await db.query.posts.findMany({
      where: eq(posts.locationId, locationId),
      columns: {
        state: true,
        viewCount: true,
      },
    });

    const liveCount = allPosts.filter((p) => p.state === "LIVE").length;
    const scheduledCount = allPosts.filter(
      (p) => p.state === "SCHEDULED",
    ).length;
    const totalViews = allPosts.reduce((acc, p) => acc + (p.viewCount ?? 0), 0);

    // Determine if there are more pages
    const hasMore = offset + locationPosts.length < filteredCount;
    const totalPages = Math.ceil(filteredCount / limit);

    return {
      posts: mappedPosts,
      totalCount: allPostsCount,
      filteredCount,
      page,
      pageSize: limit,
      totalPages,
      hasMore,
      stats: {
        live: liveCount,
        scheduled: scheduledCount,
        totalViews,
      },
    };
  },
);

// ============================================================================
// READ OPERATIONS MOVED TO DAL
// ============================================================================
// All read operations (getPostAction) have been moved to DAL (app/data/posts.ts)
// Use getLocationPosts() from DAL in Server Components instead
// ============================================================================

// ============================================================================
// CREATE POST
// ============================================================================

const createPostSchema = z
  .object({
    locationId: z.string().uuid("Invalid location ID"),
    summary: z
      .string()
      .min(1, "Post content is required")
      .max(1500, "Post content too long"),
    topicType: z.enum(topicTypes),
    callToAction: z
      .object({
        actionType: z.enum(ctaActionTypes),
        url: z.string().url().optional(),
      })
      .optional(),
    event: z
      .object({
        title: z.string(),
        schedule: z.object({
          startDate: z.string(),
          startTime: z.string().optional(),
          endDate: z.string().optional(),
          endTime: z.string().optional(),
        }),
      })
      .optional(),
    offer: z
      .object({
        couponCode: z.string().optional(),
        redeemOnlineUrl: z.string().url().optional(),
        termsConditions: z.string().optional(),
      })
      .optional(),
    mediaUrls: z.array(z.string().url()).optional(),
    scheduledAt: z.string().datetime().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.topicType === "EVENT") {
      if (data.summary.length > 750) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Event content too long",
          path: ["summary"],
        });
      }

      if ((data.event?.title ?? "").trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Event title is required",
          path: ["event", "title"],
        });
      }

      if ((data.event?.schedule.startDate ?? "").trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Event start date is required",
          path: ["event", "schedule", "startDate"],
        });
      }
    }

    const ctaType = data.callToAction?.actionType ?? "NONE";
    const ctaUrl = data.callToAction?.url?.trim() ?? "";
    if (ctaType !== "NONE" && ctaType !== "CALL" && ctaUrl === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "URL is required for this action",
        path: ["callToAction", "url"],
      });
    }

    if ((data.scheduledAt ?? "").trim() !== "") {
      const scheduledDate = new Date(data.scheduledAt ?? "");
      if (
        Number.isNaN(scheduledDate.getTime()) ||
        scheduledDate.getTime() <= Date.now()
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Scheduled time must be in the future",
          path: ["scheduledAt"],
        });
      }
    }
  });

export const createPostAction = createSafeAction(
  createPostSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;
    const {
      locationId,
      summary,
      topicType,
      callToAction,
      event,
      offer,
      mediaUrls,
      scheduledAt,
    } = input;

    // Verify ownership
    if (!(await helpers.verifyLocationOwnership(locationId))) {
      throw new Error("Location not found or unauthorized");
    }

    // Determine initial state
    const initialState =
      (scheduledAt ?? "").trim() !== "" ? "SCHEDULED" : "PROCESSING";

    // Create the post
    const [newPost] = await db
      .insert(posts)
      .values({
        locationId,
        summary,
        topicType,
        callToAction: callToAction ?? null,
        event: event ?? null,
        offer: offer ?? null,
        mediaItems:
          mediaUrls?.map((url) => {
            // Detect video from URL extension
            const isVideo = /\.(mp4|mov|avi|webm)$/i.test(url);
            return {
              googleUrl: url,
              mediaFormat: isVideo ? "VIDEO" : "PHOTO",
            };
          }) ?? [],
        state: initialState,
        scheduledAt:
          (scheduledAt ?? "").trim() !== ""
            ? new Date(scheduledAt as string)
            : null,
      })
      .returning();

    // Trigger Inngest for immediate publishing
    if (initialState === "PROCESSING") {
      await inngest.send({
        name: "resource/post.publish",
        data: {
          postId: newPost.id,
          locationId: locationId,
        },
      });
    }

    // For scheduled posts, trigger a delayed event
    if (initialState === "SCHEDULED" && (scheduledAt ?? "").trim() !== "") {
      await inngest.send({
        name: "resource/post.scheduled",
        data: {
          postId: newPost.id,
          locationId: locationId,
          scheduledAt: scheduledAt as string,
        },
      });
    }

    return {
      post: {
        ...newPost,
        createdAt: newPost.createdAt?.toISOString() ?? null,
        updatedAt: newPost.updatedAt?.toISOString() ?? null,
        scheduledAt: newPost.scheduledAt?.toISOString() ?? null,
      },
    };
  },
);

// ============================================================================
// DELETE POST
// ============================================================================

const deletePostSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  postId: z.string().uuid("Invalid post ID"),
});

export const deletePostAction = createSafeAction(
  deletePostSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;
    const { locationId, postId } = input;

    // Verify ownership
    if (!(await helpers.verifyLocationOwnership(locationId))) {
      throw new Error("Location not found or unauthorized");
    }

    // Find the post first
    const post = await db.query.posts.findFirst({
      where: and(eq(posts.id, postId), eq(posts.locationId, locationId)),
    });

    if (post === undefined || post === null) {
      throw new Error("Post not found");
    }

    // If post is published on Google, trigger deletion there too
    if ((post.googlePostId ?? "").trim() !== "" && post.state === "LIVE") {
      await inngest.send({
        name: "resource/post.delete",
        data: {
          postId: post.id,
          locationId: locationId,
          googlePostId: post.googlePostId ?? "",
        },
      });
    }

    // Delete from our database
    await db.delete(posts).where(eq(posts.id, postId));

    return { success: true, message: "Post deleted" };
  },
);

// ============================================================================
// GENERATE POST CONTENT (AI)
// ============================================================================

const generatePostContentSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  mode: z.enum(["generate", "improve"]),
  topicType: z.enum(postTopicTypes),
  tone: z.enum(aiTones),
  locale: z.enum(["en", "ar"]).optional(),
  existingContent: z.string().optional(),
  eventTitle: z.string().optional(),
  offerDetails: z.string().optional(),
});

export const generatePostContentAction = createSafeAction(
  generatePostContentSchema,
  async (input, ctx) => {
    const { db, user, helpers } = ctx;
    const {
      locationId,
      mode,
      topicType,
      tone,
      locale,
      existingContent,
      eventTitle,
      offerDetails,
    } = input;

    // Check AI access based on subscription plan
    await checkAIAccess(user.id);

    // Verify ownership
    if (!(await helpers.verifyLocationOwnership(locationId))) {
      throw new Error("Location not found or unauthorized");
    }

    // Get user's Google account
    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      throw new Error("No Google account connected");
    }

    // Get location data
    const locationData = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
        address: locations.address,
        primaryCategory: locations.primaryCategory,
        description: locations.description,
      })
      .from(locations)
      .where(
        and(
          eq(locations.id, locationId),
          eq(locations.accountId, googleAccount[0].id),
        ),
      )
      .limit(1);

    if (locationData.length === 0) {
      throw new Error("Location not found");
    }

    const location = locationData[0];
    const address = (location.address ?? null) as LocationAddress | null;
    const city = getLocationCity(address);

    const trackedKeywords = await db
      .select({ term: keywords.term })
      .from(keywords)
      .where(
        and(eq(keywords.locationId, locationId), eq(keywords.isActive, true)),
      )
      .limit(8);

    const seoKeywords = mergeSeoKeywords(
      trackedKeywords.map((row) => row.term),
      extractKeywords(
        location.locationName,
        location.description,
        location.primaryCategory,
        {
          locality: hasValue(address?.locality) ? address.locality : city,
          administrativeArea: hasValue(address?.administrativeArea)
            ? address.administrativeArea
            : null,
        },
      ),
    );

    // Get Business DNA (optional but recommended)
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
        faq: faqEntries,
      };
    }

    const postContext = {
      businessName: location.locationName,
      category: location.primaryCategory,
      city,
      description: location.description,
      seoKeywords,
      topicType,
      locale,
    } as const;

    // Build context and generate content
    let generatedContent: string;

    if (mode === "improve" && (existingContent ?? "").trim() !== "") {
      // Improve existing content
      const { system, user: userPrompt } = buildImproveContentPrompt(
        existingContent ?? "",
        tone,
        enhancedDna,
        postContext,
      );

      generatedContent = await generateAIResponse(system, userPrompt, "smart", {
        userId: user.id,
        locationId,
        actionType: "post",
      });
    } else {
      // Generate new content
      const context: PostGenerationContext = {
        ...postContext,
        dna: enhancedDna,
        tone,
        eventTitle,
        offerDetails,
      };

      const systemPrompt = buildPostGeneratorSystemPrompt(context);
      const userPrompt = buildPostGeneratorUserPrompt(context);

      generatedContent = await generateAIResponse(
        systemPrompt,
        userPrompt,
        "smart",
        {
          userId: user.id,
          locationId,
          actionType: "post",
        },
      );
    }

    // Clean up the response
    let cleanedContent = cleanGeneratedPostContent(generatedContent);

    if (isGeneratedPostTooThin(cleanedContent, topicType)) {
      const { system, user: userPrompt } = buildImproveContentPrompt(
        cleanedContent,
        tone,
        enhancedDna,
        postContext,
      );

      cleanedContent = cleanGeneratedPostContent(
        await generateAIResponse(system, userPrompt, "smart", {
          userId: user.id,
          locationId,
          actionType: "post",
        }),
      );
    }

    return {
      content: cleanedContent,
      metadata: {
        mode,
        topicType,
        tone,
        hasDna: Boolean(enhancedDna),
        model: "gemini-2.0-flash",
      },
    };
  },
);
