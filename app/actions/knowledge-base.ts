// app/actions/knowledge-base.ts
"use server";

import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { createSafeAction } from "@/lib/safe-action";
import { knowledgeBase, businessDna, locations, googleAccounts } from "@/lib/db/schema";

// ==================== SCHEMAS ====================

const getKnowledgeBaseSchema = z.object({
  dnaId: z.string().uuid("Invalid DNA ID"),
});

const addKnowledgeEntrySchema = z.object({
  dnaId: z.string().uuid("Invalid DNA ID"),
  question: z.string().min(1, "Question is required").max(500, "Question too long"),
  answer: z.string().min(1, "Answer is required").max(2000, "Answer too long"),
  category: z.string().optional(),
});

const updateKnowledgeEntrySchema = z.object({
  entryId: z.string().uuid("Invalid entry ID"),
  question: z.string().min(1, "Question is required").max(500, "Question too long"),
  answer: z.string().min(1, "Answer is required").max(2000, "Answer too long"),
  category: z.string().optional(),
});

const deleteKnowledgeEntrySchema = z.object({
  entryId: z.string().uuid("Invalid entry ID"),
});

// ==================== HELPER FUNCTIONS ====================


// ==================== ACTIONS ====================

/**
 * Get all knowledge base entries for a DNA
 */
export const getKnowledgeBase = createSafeAction(
  getKnowledgeBaseSchema,
  async (input, ctx) => {
    const { dnaId } = input;
    const { user, db } = ctx;

    // Verify ownership through chain: user → googleAccounts → locations → businessDna
    const ownership = await db
      .select({ id: businessDna.id })
      .from(businessDna)
      .innerJoin(locations, eq(businessDna.locationId, locations.id))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(businessDna.id, dnaId),
          eq(googleAccounts.profileId, user.id)
        )
      )
      .limit(1);

    if (ownership.length === 0) {
      throw new Error("Unauthorized: You don't have access to this DNA");
    }

    // Fetch all entries
    const entries = await db
      .select({
        id: knowledgeBase.id,
        question: knowledgeBase.question,
        answer: knowledgeBase.answer,
        category: knowledgeBase.category,
        usageCount: knowledgeBase.usageCount,
        confidenceScore: knowledgeBase.confidenceScore,
        createdAt: knowledgeBase.createdAt,
        updatedAt: knowledgeBase.updatedAt,
      })
      .from(knowledgeBase)
      .where(eq(knowledgeBase.dnaId, dnaId))
      .orderBy(knowledgeBase.createdAt);

    return {
      entries,
      total: entries.length,
    };
  }
);

/**
 * Add a new knowledge base entry
 */
export const addKnowledgeEntry = createSafeAction(
  addKnowledgeEntrySchema,
  async (input, ctx) => {
    const { dnaId, question, answer, category } = input;
    const { user, db } = ctx;

    // Verify ownership
    const ownership = await db
      .select({ id: businessDna.id })
      .from(businessDna)
      .innerJoin(locations, eq(businessDna.locationId, locations.id))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(businessDna.id, dnaId),
          eq(googleAccounts.profileId, user.id)
        )
      )
      .limit(1);

    if (ownership.length === 0) {
      throw new Error("Unauthorized: You don't have access to this DNA");
    }

    // Insert new entry
    const [newEntry] = await db
      .insert(knowledgeBase)
      .values({
        dnaId,
        question,
        answer,
        category: category || null,
        usageCount: 0,
        confidenceScore: 1.0,
      })
      .returning({
        id: knowledgeBase.id,
        question: knowledgeBase.question,
        answer: knowledgeBase.answer,
        category: knowledgeBase.category,
      });

    // Get location ID for revalidation
    const dnaData = await db
      .select({ locationId: businessDna.locationId })
      .from(businessDna)
      .where(eq(businessDna.id, dnaId))
      .limit(1);

    if (dnaData.length > 0) {
      revalidatePath(`/dashboard/locations/${dnaData[0].locationId}`);
      revalidatePath("/dashboard/brand-dna");
    }

    return {
      entry: newEntry,
      message: "Knowledge entry added successfully",
    };
  }
);

/**
 * Update an existing knowledge base entry
 */
export const updateKnowledgeEntry = createSafeAction(
  updateKnowledgeEntrySchema,
  async (input, ctx) => {
    const { entryId, question, answer, category } = input;
    const { user, db } = ctx;

    // Verify ownership
    const ownership = await db
      .select({ id: knowledgeBase.id })
      .from(knowledgeBase)
      .innerJoin(businessDna, eq(knowledgeBase.dnaId, businessDna.id))
      .innerJoin(locations, eq(businessDna.locationId, locations.id))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(knowledgeBase.id, entryId),
          eq(googleAccounts.profileId, user.id)
        )
      )
      .limit(1);

    if (ownership.length === 0) {
      throw new Error("Unauthorized: You don't have access to this entry");
    }

    // Update entry
    const [updatedEntry] = await db
      .update(knowledgeBase)
      .set({
        question,
        answer,
        category: category || null,
        updatedAt: new Date(),
      })
      .where(eq(knowledgeBase.id, entryId))
      .returning({
        id: knowledgeBase.id,
        question: knowledgeBase.question,
        answer: knowledgeBase.answer,
        category: knowledgeBase.category,
      });

    // Get location ID for revalidation
    const entryData = await db
      .select({ locationId: businessDna.locationId })
      .from(knowledgeBase)
      .innerJoin(businessDna, eq(knowledgeBase.dnaId, businessDna.id))
      .where(eq(knowledgeBase.id, entryId))
      .limit(1);

    if (entryData.length > 0) {
      revalidatePath(`/dashboard/locations/${entryData[0].locationId}`);
      revalidatePath("/dashboard/brand-dna");
    }

    return {
      entry: updatedEntry,
      message: "Knowledge entry updated successfully",
    };
  }
);

/**
 * Delete a knowledge base entry
 */
export const deleteKnowledgeEntry = createSafeAction(
  deleteKnowledgeEntrySchema,
  async (input, ctx) => {
    const { entryId } = input;
    const { user, db } = ctx;

    // Verify ownership
    const ownership = await db
      .select({ id: knowledgeBase.id })
      .from(knowledgeBase)
      .innerJoin(businessDna, eq(knowledgeBase.dnaId, businessDna.id))
      .innerJoin(locations, eq(businessDna.locationId, locations.id))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(knowledgeBase.id, entryId),
          eq(googleAccounts.profileId, user.id)
        )
      )
      .limit(1);

    if (ownership.length === 0) {
      throw new Error("Unauthorized: You don't have access to this entry");
    }

    // Get location ID before deletion for revalidation
    const entryData = await db
      .select({ locationId: businessDna.locationId })
      .from(knowledgeBase)
      .innerJoin(businessDna, eq(knowledgeBase.dnaId, businessDna.id))
      .where(eq(knowledgeBase.id, entryId))
      .limit(1);

    // Delete entry
    await db
      .delete(knowledgeBase)
      .where(eq(knowledgeBase.id, entryId));

    if (entryData.length > 0) {
      revalidatePath(`/dashboard/locations/${entryData[0].locationId}`);
      revalidatePath("/dashboard/brand-dna");
    }

    return {
      message: "Knowledge entry deleted successfully",
    };
  }
);
