// app/actions/review-templates.ts
"use server";

import { eq, and, or, gte, lte, desc, sql, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { reviewTemplates, type ReviewTemplate } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import {
  createReviewTemplateSchema,
  updateReviewTemplateSchema,
  deleteReviewTemplateSchema,
  getReviewTemplatesSchema,
  useReviewTemplateSchema,
  getSmartTemplateSchema,
  getSentimentFromRating,
  type TemplateContent,
  type TargetSentiment,
} from "@/lib/validations/review-templates";
import {
  getConflictingTemplateSentiments,
  sortTemplatesForReview,
} from "@/lib/reviews/template-selection";
import { resolveTemplate } from "@/lib/utils/template-resolver";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET TEMPLATES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Get Review Templates
 *
 * Returns templates for the current user, optionally filtered by:
 * - locationId: templates specific to a location (or global)
 * - rating: templates matching a specific rating range
 * - sentiment: templates matching a specific sentiment
 * - activeOnly: only active templates (default: true)
 */
export const getReviewTemplatesAction = createSafeAction(
  getReviewTemplatesSchema,
  async (input, ctx) => {
    const { db, user } = ctx;

    // Build where conditions
    const conditions = [eq(reviewTemplates.profileId, user.id)];

    // Filter by location (include global + location-specific)
    if (input.locationId !== undefined && input.locationId.length > 0) {
      conditions.push(
        or(
          eq(reviewTemplates.locationId, input.locationId),
          sql`${reviewTemplates.locationId} IS NULL`,
        )!,
      );
    }

    // Filter by rating range
    if (input.rating !== undefined) {
      conditions.push(
        and(
          lte(reviewTemplates.minRating, input.rating),
          gte(reviewTemplates.maxRating, input.rating),
        )!,
      );
    }

    // Filter by sentiment
    if (input.sentiment !== undefined) {
      conditions.push(
        or(
          eq(reviewTemplates.targetSentiment, input.sentiment),
          eq(reviewTemplates.targetSentiment, "all"),
        )!,
      );
    }

    // Filter active only
    if (input.activeOnly === true) {
      conditions.push(eq(reviewTemplates.isActive, true));
    }

    const templates = await db
      .select()
      .from(reviewTemplates)
      .where(and(...conditions))
      .orderBy(
        desc(reviewTemplates.usageCount),
        desc(reviewTemplates.createdAt),
      );

    return { templates };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET SINGLE TEMPLATE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

import { z } from "zod";

const getTemplateSchema = z.object({
  templateId: z.string().uuid("Invalid template ID"),
});

export const getReviewTemplateAction = createSafeAction(
  getTemplateSchema,
  async (input, ctx) => {
    const { db, user } = ctx;

    const [template] = await db
      .select()
      .from(reviewTemplates)
      .where(
        and(
          eq(reviewTemplates.id, input.templateId),
          eq(reviewTemplates.profileId, user.id),
        ),
      )
      .limit(1);

    if (template === undefined) {
      throw new Error("Template not found");
    }

    return { template };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// CREATE TEMPLATE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Create Review Template
 */
export const createReviewTemplateAction = createSafeAction(
  createReviewTemplateSchema,
  async (input, ctx) => {
    const { db, user, helpers } = ctx;

    // Verify location ownership if locationId provided
    if (input.locationId !== undefined && input.locationId.length > 0) {
      if ((await helpers.verifyLocationOwnership(input.locationId)) !== true) {
        throw new Error(
          "Location not found or you don't have permission to access it.",
        );
      }
    }

    // If setting as default, unset other defaults for same rating range & sentiment
    if (input.isDefault === true) {
      const conflictingSentiments = getConflictingTemplateSentiments(
        input.targetSentiment,
      );
      const locationCondition =
        input.locationId !== undefined && input.locationId.length > 0
          ? eq(reviewTemplates.locationId, input.locationId)
          : sql`${reviewTemplates.locationId} IS NULL`;

      await db
        .update(reviewTemplates)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(
          and(
            eq(reviewTemplates.profileId, user.id),
            eq(reviewTemplates.isDefault, true),
            locationCondition,
            inArray(reviewTemplates.targetSentiment, conflictingSentiments),
            // Overlapping rating range
            lte(reviewTemplates.minRating, input.maxRating),
            gte(reviewTemplates.maxRating, input.minRating),
          ),
        );
    }

    const [template] = await db
      .insert(reviewTemplates)
      .values({
        profileId: user.id,
        locationId: input.locationId ?? null,
        name: input.name,
        description: input.description ?? null,
        minRating: input.minRating,
        maxRating: input.maxRating,
        targetSentiment: input.targetSentiment,
        content: input.content,
        isDefault: input.isDefault,
        isActive: true,
        usageCount: 0,
      })
      .returning();

    if (input.locationId !== undefined && input.locationId.length > 0) {
      revalidatePath(`/dashboard/locations/${input.locationId}/reviews`);
    }

    return { template };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// UPDATE TEMPLATE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Update Review Template
 */
export const updateReviewTemplateAction = createSafeAction(
  updateReviewTemplateSchema,
  async (input, ctx) => {
    const { db, user, helpers } = ctx;

    // Get existing template
    const [existing] = await db
      .select()
      .from(reviewTemplates)
      .where(
        and(
          eq(reviewTemplates.id, input.templateId),
          eq(reviewTemplates.profileId, user.id),
        ),
      )
      .limit(1);

    if (existing === undefined) {
      throw new Error("Template not found or you don't have permission");
    }

    // Verify location ownership if template has locationId
    if (existing.locationId !== null) {
      if (
        (await helpers.verifyLocationOwnership(existing.locationId)) !== true
      ) {
        throw new Error("You don't have permission to modify this template");
      }
    }

    // Validate rating range
    const newMin = input.minRating ?? existing.minRating;
    const newMax = input.maxRating ?? existing.maxRating;
    if (newMin > newMax) {
      throw new Error("Minimum rating cannot be greater than maximum rating");
    }

    const newSentiment = input.targetSentiment ?? existing.targetSentiment;

    // If setting as default, unset other defaults
    if (input.isDefault === true) {
      const conflictingSentiments =
        getConflictingTemplateSentiments(newSentiment);
      const locationCondition =
        existing.locationId !== null
          ? eq(reviewTemplates.locationId, existing.locationId)
          : sql`${reviewTemplates.locationId} IS NULL`;

      await db
        .update(reviewTemplates)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(
          and(
            eq(reviewTemplates.profileId, user.id),
            eq(reviewTemplates.isDefault, true),
            sql`${reviewTemplates.id} != ${input.templateId}`,
            locationCondition,
            inArray(reviewTemplates.targetSentiment, conflictingSentiments),
            // Overlapping rating range
            lte(reviewTemplates.minRating, newMax),
            gte(reviewTemplates.maxRating, newMin),
          ),
        );
    }

    // Build update object
    const updateData: Partial<ReviewTemplate> = {
      updatedAt: new Date(),
    };

    if (input.name !== undefined) updateData.name = input.name;
    if (input.description !== undefined)
      updateData.description = input.description;
    if (input.minRating !== undefined) updateData.minRating = input.minRating;
    if (input.maxRating !== undefined) updateData.maxRating = input.maxRating;
    if (input.targetSentiment !== undefined)
      updateData.targetSentiment = input.targetSentiment;
    if (input.content !== undefined) updateData.content = input.content;
    if (input.isDefault !== undefined) updateData.isDefault = input.isDefault;
    if (input.isActive !== undefined) updateData.isActive = input.isActive;

    const [template] = await db
      .update(reviewTemplates)
      .set(updateData)
      .where(eq(reviewTemplates.id, input.templateId))
      .returning();

    if (existing.locationId !== null) {
      revalidatePath(`/dashboard/locations/${existing.locationId}/reviews`);
    }

    return { template };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DELETE TEMPLATE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Delete Review Template
 */
export const deleteReviewTemplateAction = createSafeAction(
  deleteReviewTemplateSchema,
  async (input, ctx) => {
    const { db, user } = ctx;

    const [deleted] = await db
      .delete(reviewTemplates)
      .where(
        and(
          eq(reviewTemplates.id, input.templateId),
          eq(reviewTemplates.profileId, user.id),
        ),
      )
      .returning();

    if (deleted === undefined) {
      throw new Error("Template not found or you don't have permission");
    }

    if (deleted.locationId !== null) {
      revalidatePath(`/dashboard/locations/${deleted.locationId}/reviews`);
    }

    return { success: true };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// USE TEMPLATE (Apply Spintax & Track Usage)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Use Template
 *
 * Full resolution pipeline:
 * 1. Selects random variant from language array
 * 2. Resolves Spintax {opt1|opt2} patterns
 * 3. Replaces {{variable}} placeholders
 *
 * Returns the final reply text ready to be used.
 */
export const useReviewTemplateAction = createSafeAction(
  useReviewTemplateSchema,
  async (input, ctx) => {
    const { db, user } = ctx;

    // Get template
    const [template] = await db
      .select()
      .from(reviewTemplates)
      .where(
        and(
          eq(reviewTemplates.id, input.templateId),
          eq(reviewTemplates.profileId, user.id),
        ),
      )
      .limit(1);

    if (template === undefined) {
      throw new Error("Template not found");
    }

    if (template.isActive !== true) {
      throw new Error("Template is inactive");
    }

    // Full template resolution with Spintax + Variables
    const content = template.content as TemplateContent;
    const resolved = resolveTemplate(content, {
      language: input.language,
      variables: {
        reviewerName: input.reviewerName,
        businessName: input.businessName,
        rating: input.rating,
        reviewSnippet: input.reviewSnippet,
      },
      fallbackLanguage: "en",
    });

    if (!resolved.success) {
      throw new Error("Failed to resolve template content");
    }

    // Increment usage count
    await db
      .update(reviewTemplates)
      .set({
        usageCount: sql`${reviewTemplates.usageCount} + 1`,
        lastUsedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(reviewTemplates.id, input.templateId));

    return {
      content: resolved.content,
      templateName: template.name,
      language: resolved.languageUsed,
      spintaxResolved: resolved.spintaxResolved,
      variablesReplaced: resolved.variablesReplaced,
    };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET SMART TEMPLATE (Auto-select based on review context)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Get Smart Template
 *
 * Automatically selects the best template based on:
 * - Rating (matches minRating/maxRating)
 * - Sentiment (auto-detected from rating if not provided)
 * - Language preference
 *
 * Full resolution: Spintax + Variables
 */
export const getSmartTemplateAction = createSafeAction(
  getSmartTemplateSchema,
  async (input, ctx) => {
    const { db, user } = ctx;

    // Determine sentiment from rating if not provided
    const sentiment: TargetSentiment =
      input.sentiment ?? getSentimentFromRating(input.rating);

    // Build conditions
    const conditions = [
      eq(reviewTemplates.profileId, user.id),
      eq(reviewTemplates.isActive, true),
      // Rating must be within range
      lte(reviewTemplates.minRating, input.rating),
      gte(reviewTemplates.maxRating, input.rating),
      // Sentiment match (exact or "all")
      or(
        eq(reviewTemplates.targetSentiment, sentiment),
        eq(reviewTemplates.targetSentiment, "all"),
      ),
    ];

    // Location filter (location-specific or global)
    if (input.locationId !== undefined && input.locationId.length > 0) {
      conditions.push(
        or(
          eq(reviewTemplates.locationId, input.locationId),
          sql`${reviewTemplates.locationId} IS NULL`,
        )!,
      );
    } else {
      conditions.push(sql`${reviewTemplates.locationId} IS NULL`);
    }

    // Get templates ordered by: default first, then most used
    const templates = await db
      .select()
      .from(reviewTemplates)
      .where(and(...conditions))
      .orderBy(desc(reviewTemplates.createdAt))
      .limit(25);

    const rankedTemplates = sortTemplatesForReview(templates, {
      locationId: input.locationId,
      rating: input.rating,
      sentiment,
    });

    if (rankedTemplates.length === 0) {
      return {
        template: null,
        content: null,
        message: "No matching template found",
      };
    }

    // Select the first template (default or most used)
    const selectedTemplate = rankedTemplates[0];
    const content = selectedTemplate.content as TemplateContent;

    // Extract review snippet
    let reviewSnippet: string | undefined;
    if (input.reviewText !== undefined && input.reviewText.length > 0) {
      reviewSnippet =
        input.reviewText.length > 100
          ? `${input.reviewText.substring(0, 100)}...`
          : input.reviewText;
    }

    // Full template resolution with Spintax + Variables
    const resolved = resolveTemplate(content, {
      language: input.language,
      variables: {
        reviewerName: input.reviewerName,
        businessName: input.businessName,
        rating: input.rating,
        reviewSnippet,
      },
      fallbackLanguage: "en",
    });

    if (!resolved.success) {
      return {
        template: selectedTemplate,
        content: null,
        message: "Failed to resolve template content",
      };
    }

    // Increment usage count
    await db
      .update(reviewTemplates)
      .set({
        usageCount: sql`${reviewTemplates.usageCount} + 1`,
        lastUsedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(reviewTemplates.id, selectedTemplate.id));

    return {
      template: selectedTemplate,
      content: resolved.content,
      sentiment,
      language: resolved.languageUsed,
      spintaxResolved: resolved.spintaxResolved,
      variablesReplaced: resolved.variablesReplaced,
      alternativeCount: rankedTemplates.length - 1,
    };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET DEFAULT TEMPLATE FOR RATING
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const getDefaultTemplateSchema = z.object({
  locationId: z.string().uuid("Invalid location ID").optional(),
  rating: z.number().min(1).max(5),
  sentiment: z.enum(["positive", "negative", "neutral", "all"]).optional(),
});

/**
 * Get Default Template for Rating
 *
 * Returns the default template for a specific rating and sentiment.
 * Checks location-specific first, then global.
 */
export const getDefaultTemplateAction = createSafeAction(
  getDefaultTemplateSchema,
  async (input, ctx) => {
    const { db, user } = ctx;

    const sentiment = input.sentiment ?? getSentimentFromRating(input.rating);

    // Try location-specific default first
    if (input.locationId !== undefined && input.locationId.length > 0) {
      const locationTemplates = await db
        .select()
        .from(reviewTemplates)
        .where(
          and(
            eq(reviewTemplates.profileId, user.id),
            eq(reviewTemplates.locationId, input.locationId),
            eq(reviewTemplates.isDefault, true),
            eq(reviewTemplates.isActive, true),
            lte(reviewTemplates.minRating, input.rating),
            gte(reviewTemplates.maxRating, input.rating),
            or(
              eq(reviewTemplates.targetSentiment, sentiment),
              eq(reviewTemplates.targetSentiment, "all"),
            ),
          ),
        );

      if (locationTemplates.length > 0) {
        const [bestLocationTemplate] = sortTemplatesForReview(
          locationTemplates,
          {
            locationId: input.locationId,
            rating: input.rating,
            sentiment,
          },
        );
        return { template: bestLocationTemplate ?? null };
      }
    }

    // Fall back to global default
    const globalTemplates = await db
      .select()
      .from(reviewTemplates)
      .where(
        and(
          eq(reviewTemplates.profileId, user.id),
          sql`${reviewTemplates.locationId} IS NULL`,
          eq(reviewTemplates.isDefault, true),
          eq(reviewTemplates.isActive, true),
          lte(reviewTemplates.minRating, input.rating),
          gte(reviewTemplates.maxRating, input.rating),
          or(
            eq(reviewTemplates.targetSentiment, sentiment),
            eq(reviewTemplates.targetSentiment, "all"),
          ),
        ),
      );

    if (globalTemplates.length === 0) {
      return { template: null };
    }

    const [bestGlobalTemplate] = sortTemplatesForReview(globalTemplates, {
      locationId: null,
      rating: input.rating,
      sentiment,
    });

    return { template: bestGlobalTemplate ?? null };
  },
);
