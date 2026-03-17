// app/actions/post-templates.ts
"use server";

import { z } from "zod";
import { eq, and, or, isNull, desc, sql } from "drizzle-orm";
import { postTemplates } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";

// ============================================================================
// Zod Schemas
// ============================================================================

const getTemplatesSchema = z.object({
  locationId: z.string().uuid().optional(),
});

const createTemplateSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  icon: z.string().default("📝"),
  locationId: z.string().uuid().optional(),
  topicType: z.enum(["STANDARD", "EVENT", "OFFER", "ALERT"]),
  summary: z.string().optional(),
  ctaType: z.string().optional(),
  ctaUrl: z.string().url().optional().or(z.literal("")),
  eventTitle: z.string().optional(),
  eventDuration: z.number().int().positive().optional(),
  offerCouponCode: z.string().optional(),
  offerTerms: z.string().optional(),
  offerRedeemUrl: z.string().url().optional().or(z.literal("")),
  aiTone: z.string().optional(),
});

const deleteTemplateSchema = z.object({
  id: z.string().uuid(),
});

const incrementUsageSchema = z.object({
  id: z.string().uuid(),
});

// ============================================================================
// Ownership Verification
// ============================================================================

/**
 * Verify user ownership (user-scoped resource)
 * Post templates are user-scoped, so ownership is verified by profileId
 */
function verifyOwnership(userId: string): boolean {
  return Boolean(userId); // Auth is handled by createSafeAction
}

// ============================================================================
// Safe Actions
// ============================================================================

/**
 * Get all templates for the current user
 * Optionally filter by location
 */
export const getTemplatesAction = createSafeAction(
  getTemplatesSchema,
  async (input, ctx) => {
    const { db, user, helpers } = ctx;

    // Verify ownership (user-scoped resource)
    if (!verifyOwnership(user.id)) {
      throw new Error("Unauthorized");
    }

    if (
      (input.locationId ?? "").trim() !== "" &&
      !(await helpers.verifyLocationOwnership(input.locationId as string))
    ) {
      throw new Error("Location not found or unauthorized");
    }

    // Fetch templates belonging to user (global or location-specific)
    const whereConditions =
      (input.locationId ?? "").trim() !== ""
        ? and(
            eq(postTemplates.profileId, user.id),
            or(
              eq(postTemplates.locationId, input.locationId as string),
              isNull(postTemplates.locationId),
            ),
          )
        : eq(postTemplates.profileId, user.id);

    const templates = await db
      .select()
      .from(postTemplates)
      .where(whereConditions)
      .orderBy(desc(postTemplates.usageCount), desc(postTemplates.createdAt));

    return { templates };
  },
);

/**
 * Create a new template
 */
export const createTemplateAction = createSafeAction(
  createTemplateSchema,
  async (input, ctx) => {
    const { db, user, helpers } = ctx;

    // Verify ownership (user-scoped resource)
    if (!verifyOwnership(user.id)) {
      throw new Error("Unauthorized");
    }

    if (
      (input.locationId ?? "").trim() !== "" &&
      !(await helpers.verifyLocationOwnership(input.locationId as string))
    ) {
      throw new Error("Location not found or unauthorized");
    }

    const [template] = await db
      .insert(postTemplates)
      .values({
        profileId: user.id,
        locationId: input.locationId ?? null,
        name: input.name,
        description: input.description,
        icon: input.icon,
        topicType: input.topicType,
        summary: input.summary,
        ctaType: input.ctaType,
        ctaUrl: input.ctaUrl ?? null,
        eventTitle: input.eventTitle,
        eventDuration: input.eventDuration,
        offerCouponCode: input.offerCouponCode,
        offerTerms: input.offerTerms,
        offerRedeemUrl: input.offerRedeemUrl ?? null,
        aiTone: input.aiTone,
      })
      .returning();

    return { template };
  },
);

/**
 * Delete a template
 */
export const deleteTemplateAction = createSafeAction(
  deleteTemplateSchema,
  async (input, ctx) => {
    const { db, user } = ctx;

    // Verify ownership (user-scoped resource)
    if (!verifyOwnership(user.id)) {
      throw new Error("Unauthorized");
    }

    const result = await db
      .delete(postTemplates)
      .where(
        and(
          eq(postTemplates.id, input.id),
          eq(postTemplates.profileId, user.id),
        ),
      )
      .returning();

    if (result.length === 0) {
      throw new Error(
        "Template not found or you don't have permission to delete it",
      );
    }

    return { success: true };
  },
);

/**
 * Increment template usage count
 */
export const incrementTemplateUsageAction = createSafeAction(
  incrementUsageSchema,
  async (input, ctx) => {
    const { db, user } = ctx;

    // Verify ownership (user-scoped resource)
    if (!verifyOwnership(user.id)) {
      throw new Error("Unauthorized");
    }

    const [template] = await db
      .update(postTemplates)
      .set({
        usageCount: sql`coalesce(${postTemplates.usageCount}, 0) + 1`,
        lastUsedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(postTemplates.id, input.id),
          eq(postTemplates.profileId, user.id),
        ),
      )
      .returning();

    if (template === undefined || template === null) {
      throw new Error(
        "Template not found or you don't have permission to update it",
      );
    }

    return { usageCount: template.usageCount };
  },
);
