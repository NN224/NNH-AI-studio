"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { createSafeAction } from "@/lib/safe-action";
import { keywordPreferences } from "@/lib/db/schema";

const relevanceTag = z.enum([
  "relevant",
  "location",
  "irrelevant",
  "competitor",
  "brand",
]);

export type StoredKeywordPreferences = {
  hiddenKeywords: string[];
  tagOverrides: Record<string, z.infer<typeof relevanceTag>>;
};

export const getKeywordPreferencesAction = createSafeAction(
  z.object({ locationId: z.string().uuid() }),
  async (input, ctx): Promise<StoredKeywordPreferences | null> => {
    if (
      (await ctx.helpers.verifyLocationOwnership(input.locationId)) !== true
    ) {
      throw new Error("Location not found or unauthorized");
    }
    const [row] = await ctx.db
      .select({
        hiddenKeywords: keywordPreferences.hiddenKeywords,
        tagOverrides: keywordPreferences.tagOverrides,
      })
      .from(keywordPreferences)
      .where(eq(keywordPreferences.locationId, input.locationId))
      .limit(1);
    return row ?? null;
  },
);

export const saveKeywordPreferencesAction = createSafeAction(
  z.object({
    locationId: z.string().uuid(),
    hiddenKeywords: z.array(z.string().max(200)).max(2000),
    tagOverrides: z.record(z.string().max(200), relevanceTag),
  }),
  async (input, ctx): Promise<{ saved: true }> => {
    if (
      (await ctx.helpers.verifyLocationOwnership(input.locationId)) !== true
    ) {
      throw new Error("Location not found or unauthorized");
    }
    const values = {
      hiddenKeywords: input.hiddenKeywords,
      tagOverrides: input.tagOverrides,
      updatedAt: new Date(),
    };
    await ctx.db
      .insert(keywordPreferences)
      .values({ locationId: input.locationId, ...values })
      .onConflictDoUpdate({
        target: keywordPreferences.locationId,
        set: values,
      });
    return { saved: true };
  },
);
