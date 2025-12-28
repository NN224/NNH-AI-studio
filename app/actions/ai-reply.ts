"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { generateReviewReply } from "@/lib/ai/generate-reply";
import { db } from "@/lib/db"; // تأكد من وجود هذا الاستيراد
import { locations } from "@/lib/db/schema"; // تأكد من وجود هذا الاستيراد
import { eq } from "drizzle-orm";

const generateReplySchema = z.object({
  locationId: z.string().uuid("Location ID is required"), // 👈 هذا الحقل الجديد ضروري
  reviewerName: z.string().min(1, "Reviewer name is required"),
  comment: z.string().nullable(),
  rating: z.number().min(1).max(5),
  businessName: z.string().min(1),
});

export const generateAIResponse = createSafeAction(
  generateReplySchema,
  async (input, ctx) => {
    const { user } = ctx;

    try {
      // 1. جلب إعدادات الـ DNA من قاعدة البيانات 🧬
      const locationData = await db
        .select({ settings: locations.settings })
        .from(locations)
        .where(eq(locations.id, input.locationId))
        .limit(1);

      const settings = locationData[0]?.settings || null;

      // 2. استدعاء الـ AI مع تمرير الإعدادات
      const result = await generateReviewReply(
        {
          reviewerName: input.reviewerName,
          comment: input.comment,
          rating: input.rating,
        },
        input.businessName,
        settings // ✅ تمرير الـ DNA هنا
      );

      if (!result.success) {
        throw new Error(result.error ?? "Failed to generate AI response");
      }

      return { reply: result.reply };
    } catch (error) {
      console.error("❌ [AI Reply] Generation failed", { userId: user.id, error });
      throw error;
    }
  }
);
