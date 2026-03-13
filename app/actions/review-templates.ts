// app/actions/review-templates.ts
"use server";

import { eq, and, or, gte, lte, desc, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { reviewTemplates, type ReviewTemplate } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { applyTemplateVariables } from "@/lib/utils/template-variables";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET TEMPLATES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const getTemplatesSchema = z.object({
  locationId: z.string().uuid("Invalid location ID").optional(),
  rating: z.number().min(1).max(5).optional(),
  activeOnly: z.boolean().optional().default(true),
});

/**
 * Get Review Templates
 *
 * Returns templates for the current user, optionally filtered by:
 * - locationId: templates specific to a location (or global)
 * - rating: templates matching a specific rating range
 * - activeOnly: only active templates (default: true)
 */
export const getReviewTemplatesAction = createSafeAction(
  getTemplatesSchema,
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
          lte(reviewTemplates.ratingMin, input.rating),
          gte(reviewTemplates.ratingMax, input.rating),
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

const createTemplateSchema = z.object({
  locationId: z.string().uuid("Invalid location ID").optional(),
  name: z.string().min(1, "Name is required").max(100, "Name too long"),
  description: z.string().max(500, "Description too long").optional(),
  ratingMin: z.number().min(1).max(5).default(1),
  ratingMax: z.number().min(1).max(5).default(5),
  content: z
    .string()
    .min(10, "Content must be at least 10 characters")
    .max(4096, "Content too long"),
  isDefault: z.boolean().optional().default(false),
});

/**
 * Create Review Template
 */
export const createReviewTemplateAction = createSafeAction(
  createTemplateSchema,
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

    // Validate rating range
    if (input.ratingMin > input.ratingMax) {
      throw new Error("Minimum rating cannot be greater than maximum rating");
    }

    // If setting as default, unset other defaults for same rating range
    if (input.isDefault === true) {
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
            // Overlapping rating range
            lte(reviewTemplates.ratingMin, input.ratingMax),
            gte(reviewTemplates.ratingMax, input.ratingMin),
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
        ratingMin: input.ratingMin,
        ratingMax: input.ratingMax,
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

const updateTemplateSchema = z.object({
  templateId: z.string().uuid("Invalid template ID"),
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  ratingMin: z.number().min(1).max(5).optional(),
  ratingMax: z.number().min(1).max(5).optional(),
  content: z.string().min(10).max(4096).optional(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

/**
 * Update Review Template
 */
export const updateReviewTemplateAction = createSafeAction(
  updateTemplateSchema,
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
    const newMin = input.ratingMin ?? existing.ratingMin;
    const newMax = input.ratingMax ?? existing.ratingMax;
    if (newMin > newMax) {
      throw new Error("Minimum rating cannot be greater than maximum rating");
    }

    // If setting as default, unset other defaults
    if (input.isDefault === true) {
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
            // Overlapping rating range
            lte(reviewTemplates.ratingMin, newMax),
            gte(reviewTemplates.ratingMax, newMin),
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
    if (input.ratingMin !== undefined) updateData.ratingMin = input.ratingMin;
    if (input.ratingMax !== undefined) updateData.ratingMax = input.ratingMax;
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

const deleteTemplateSchema = z.object({
  templateId: z.string().uuid("Invalid template ID"),
});

/**
 * Delete Review Template
 */
export const deleteReviewTemplateAction = createSafeAction(
  deleteTemplateSchema,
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
// USE TEMPLATE (Apply & Track Usage)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const useTemplateSchema = z.object({
  templateId: z.string().uuid("Invalid template ID"),
  reviewerName: z.string().optional(),
  businessName: z.string().optional(),
  rating: z.number().min(1).max(5).optional(),
});

/**
 * Use Template
 *
 * Applies template variables and increments usage counter.
 * Returns the final reply text ready to be used.
 */
export const useReviewTemplateAction = createSafeAction(
  useTemplateSchema,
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

    // Apply variables
    const appliedContent = applyTemplateVariables(template.content, {
      reviewerName: input.reviewerName,
      businessName: input.businessName,
      rating: input.rating,
    });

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
      content: appliedContent,
      templateName: template.name,
    };
  },
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET DEFAULT TEMPLATE FOR RATING
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const getDefaultTemplateSchema = z.object({
  locationId: z.string().uuid("Invalid location ID").optional(),
  rating: z.number().min(1).max(5),
});

/**
 * Get Default Template for Rating
 *
 * Returns the default template for a specific rating.
 * Checks location-specific first, then global.
 */
export const getDefaultTemplateAction = createSafeAction(
  getDefaultTemplateSchema,
  async (input, ctx) => {
    const { db, user } = ctx;

    // Try location-specific default first
    if (input.locationId !== undefined && input.locationId.length > 0) {
      const [locationTemplate] = await db
        .select()
        .from(reviewTemplates)
        .where(
          and(
            eq(reviewTemplates.profileId, user.id),
            eq(reviewTemplates.locationId, input.locationId),
            eq(reviewTemplates.isDefault, true),
            eq(reviewTemplates.isActive, true),
            lte(reviewTemplates.ratingMin, input.rating),
            gte(reviewTemplates.ratingMax, input.rating),
          ),
        )
        .limit(1);

      if (locationTemplate !== undefined) {
        return { template: locationTemplate };
      }
    }

    // Fall back to global default
    const [globalTemplate] = await db
      .select()
      .from(reviewTemplates)
      .where(
        and(
          eq(reviewTemplates.profileId, user.id),
          sql`${reviewTemplates.locationId} IS NULL`,
          eq(reviewTemplates.isDefault, true),
          eq(reviewTemplates.isActive, true),
          lte(reviewTemplates.ratingMin, input.rating),
          gte(reviewTemplates.ratingMax, input.rating),
        ),
      )
      .limit(1);

    return { template: globalTemplate ?? null };
  },
);
