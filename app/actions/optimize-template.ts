// app/actions/optimize-template.ts
"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { generateObject } from "ai";
import { AI_CONFIG, CLAUDE_MODEL_ID } from "@/lib/ai/config";
import { trackAIUsage } from "@/lib/ai/track-usage";
import { assertQuota } from "@/lib/billing-gate";
import { profiles, reviewTemplates } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SCHEMA
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const optimizeTemplateSchema = z.object({
  templateId: z.string().uuid("Invalid template ID").optional(),
  locationId: z.string().uuid("Invalid location ID").optional(),
  content: z
    .string()
    .min(10, "Content must be at least 10 characters")
    .max(4000),
  language: z.enum(["en", "ar", "ru"]).default("en"),
  sentiment: z.enum(["positive", "negative", "neutral", "all"]).default("all"),
});

const optimizedResultSchema = z.object({
  optimizedContent: z.string(),
  spintaxCount: z.number(),
  suggestions: z.array(z.string()),
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ACTION
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Optimize Template with AI
 *
 * Takes template content and enhances it with:
 * - Spintax variations {opt1|opt2|opt3}
 * - Better phrasing
 * - Natural language improvements
 */
export const optimizeTemplateAction = createSafeAction(
  optimizeTemplateSchema,
  async (input, ctx) => {
    const { db, user, helpers } = ctx;

    if (input.templateId !== undefined) {
      const [template] = await db
        .select({
          id: reviewTemplates.id,
          locationId: reviewTemplates.locationId,
        })
        .from(reviewTemplates)
        .where(
          and(
            eq(reviewTemplates.id, input.templateId),
            eq(reviewTemplates.profileId, user.id),
          ),
        )
        .limit(1);

      if (template === undefined) {
        throw new Error(
          "Template not found or you don't have permission to optimize it.",
        );
      }

      if (
        template.locationId !== null &&
        (await helpers.verifyLocationOwnership(template.locationId)) !== true
      ) {
        throw new Error(
          "Location not found or you don't have permission to access it.",
        );
      }
    } else if (input.locationId !== undefined) {
      if ((await helpers.verifyLocationOwnership(input.locationId)) !== true) {
        throw new Error(
          "Location not found or you don't have permission to access it.",
        );
      }
    } else {
      const [profile] = await db
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.id, user.id))
        .limit(1);

      if (profile === undefined) {
        throw new Error(
          "Profile not found or you don't have permission to optimize templates.",
        );
      }
    }

    // Same monthly AI reply quota as reply drafts; tracked as "reply" below so it counts
    await assertQuota(user.id, "aiRepliesPerMonth");

    const languageInstructions = {
      en: "English",
      ar: "Arabic (العربية)",
      ru: "Russian (Русский)",
    };

    const sentimentContext = {
      positive: "thanking customers for positive reviews",
      negative: "addressing concerns from negative reviews professionally",
      neutral: "responding to neutral/mixed reviews",
      all: "general review responses",
    };

    const { object, usage } = await generateObject({
      model: AI_CONFIG.chatModel,
      providerOptions: AI_CONFIG.providerOptions,
      maxOutputTokens: AI_CONFIG.maxOutputTokens.analysis,
      schema: optimizedResultSchema,
      prompt: `You are an expert at writing business review response templates.

TASK: Optimize this template by adding Spintax variations to make responses more natural and varied.

ORIGINAL CONTENT:
"${input.content}"

LANGUAGE: ${languageInstructions[input.language]}
CONTEXT: This template is for ${sentimentContext[input.sentiment]}

SPINTAX FORMAT: Use {option1|option2|option3} format for variations.

RULES:
1. Keep the core message and tone intact
2. Add 3-5 Spintax variations for greetings, thanks phrases, and closing statements
3. Preserve all {{variable}} placeholders exactly as they are
4. Make variations sound natural, not robotic
5. Keep the response professional and friendly
6. Output must be in ${languageInstructions[input.language]}

EXAMPLE TRANSFORMATIONS:
- "Thank you" → "{Thank you|Thanks so much|We really appreciate}"
- "We hope to see you again" → "{We hope to see you again|Looking forward to your next visit|Can't wait to serve you again}"
- For Arabic: "شكراً" → "{شكراً لك|نشكرك جزيل الشكر|نقدر لك}"

OUTPUT FORMAT:
- optimizedContent: The improved template with Spintax
- spintaxCount: Number of Spintax patterns added
- suggestions: 2-3 tips for further improvement`,
    });

    await trackAIUsage({
      userId: user.id,
      locationId: input.locationId,
      actionType: "reply",
      modelName: CLAUDE_MODEL_ID,
      tokensInput: usage.inputTokens ?? 0,
      tokensOutput: usage.outputTokens ?? 0,
      metadata: { source: "optimize_template", templateId: input.templateId },
    });

    return {
      optimizedContent: object.optimizedContent,
      spintaxCount: object.spintaxCount,
      suggestions: object.suggestions,
    };
  },
);
