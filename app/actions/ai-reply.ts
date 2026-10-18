"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { generateReviewReply } from "@/lib/ai/generate-reply";
import { locations, businessDna } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { assertQuota } from "@/lib/billing-gate";
import { logError } from "@/lib/logger";

const generateReplySchema = z.object({
  locationId: z.string().uuid("Location ID is required"),
  reviewerName: z.string().min(1, "Reviewer name is required"),
  comment: z.string().nullable(),
  rating: z.number().min(1).max(5),
  businessName: z.string().optional(),
});

export const generateAIResponse = createSafeAction(
  generateReplySchema,
  async (input, ctx) => {
    const { user, db } = ctx;

    // Verify user owns this location
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if ((isOwner ?? false) !== true) {
      throw new Error("Unauthorized: You don't have access to this location");
    }

    // Enforce monthly AI reply quota (free plan)
    await assertQuota(user.id, "aiRepliesPerMonth");

    try {
      // 1. جلب بيانات الموقع
      const locationData = await db
        .select({
          locationName: locations.locationName,
        })
        .from(locations)
        .where(eq(locations.id, input.locationId))
        .limit(1);

      // 2. جلب Brand DNA من الجدول الجديد 🧬
      const dnaData = await db
        .select()
        .from(businessDna)
        .where(eq(businessDna.locationId, input.locationId))
        .limit(1);

      const dna = dnaData[0] ?? null;
      const businessName =
        (locationData[0]?.locationName ?? "").trim() !== ""
          ? (locationData[0]?.locationName ?? "Our Business")
          : (input.businessName ?? "").trim() !== ""
            ? (input.businessName ?? "Our Business")
            : "Our Business";

      // 3. استدعاء الـ AI مع تمرير الـ DNA
      const result = await generateReviewReply(
        {
          reviewerName: input.reviewerName,
          comment: input.comment,
          rating: input.rating,
        },
        businessName,
        dna,
        input.locationId,
        user.id, // Pass userId for tracking
      );

      if (result.success !== true) {
        throw new Error(result.error ?? "Failed to generate AI response");
      }

      return { reply: result.reply };
    } catch (error) {
      logError("❌ [AI Reply] Generation failed", {
        userId: user.id,
        error,
      });
      throw error;
    }
  },
);
