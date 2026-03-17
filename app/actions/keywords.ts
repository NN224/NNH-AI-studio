"use server";

import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { createSafeAction } from "@/lib/safe-action";
import { keywords } from "@/lib/db/schema";
import { revalidatePath } from "next/cache";

const addKeywordSchema = z.object({
  locationId: z.string().uuid(),
  keyword: z.string().min(2).max(100),
});

const deleteKeywordSchema = z.object({
  keywordId: z.string().uuid(),
  locationId: z.string().uuid(),
});

export const addKeyword = createSafeAction(
  addKeywordSchema,
  async (input, ctx) => {
    const { locationId, keyword } = input;

    const ownsLocation = await ctx.helpers.verifyLocationOwnership(locationId);
    if (!ownsLocation) {
      throw new Error("Access denied");
    }

    const normalized = keyword.toLowerCase().trim();

    const existing = await ctx.db
      .select({ id: keywords.id })
      .from(keywords)
      .where(
        and(eq(keywords.locationId, locationId), eq(keywords.term, normalized)),
      )
      .limit(1);

    if (existing.length > 0) {
      throw new Error("This keyword is already being tracked");
    }

    const [{ count }] = await ctx.db
      .select({ count: ctx.db.$count(keywords) })
      .from(keywords)
      .where(eq(keywords.locationId, locationId));

    if (Number(count) >= 20) {
      throw new Error("Maximum 20 keywords per location.");
    }

    const [newKeyword] = await ctx.db
      .insert(keywords)
      .values({
        locationId,
        term: normalized,
      })
      .returning();

    revalidatePath(`/dashboard/locations/${locationId}/insights`);

    return { success: true, keyword: newKeyword };
  },
);

export const deleteKeyword = createSafeAction(
  deleteKeywordSchema,
  async (input, ctx) => {
    const { keywordId, locationId } = input;

    const ownsLocation = await ctx.helpers.verifyLocationOwnership(locationId);
    if (!ownsLocation) {
      throw new Error("Access denied");
    }

    const existingKeyword = await ctx.db
      .select({ id: keywords.id })
      .from(keywords)
      .where(
        and(eq(keywords.id, keywordId), eq(keywords.locationId, locationId)),
      )
      .limit(1);

    if (existingKeyword.length === 0) {
      throw new Error("Keyword not found for this location");
    }

    await ctx.db
      .delete(keywords)
      .where(
        and(eq(keywords.id, keywordId), eq(keywords.locationId, locationId)),
      );

    revalidatePath(`/dashboard/locations/${locationId}/insights`);

    return { success: true };
  },
);
