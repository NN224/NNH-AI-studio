// lib/inngest/functions/memory-processor.ts
/**
 * Memory Processor - Background job for learning from user feedback
 *
 * This function processes user feedback (thumbs up/down) to:
 * 1. Extract successful response patterns
 * 2. Infer user preferences from positive interactions
 * 3. Store memories for future personalization
 */

import { inngest } from "../client";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { locations, googleAccounts } from "@/lib/db/schema";
import { getEntitlementsForProfile } from "@/app/data/subscription";
import {
  learnFromPositiveFeedback,
  recordInsight,
  setPreference,
  PREFERENCE_KEYS,
} from "@/lib/ai/memory";

// Simple response style detection
function detectResponseStyle(text: string): string | null {
  const formalIndicators = [
    "Dear",
    "Sincerely",
    "kindly",
    "regards",
    "furthermore",
  ];
  const casualIndicators = ["Hey", "!", "thanks", "awesome", "great"];
  const friendlyIndicators = [
    "We'd love",
    "feel free",
    "happy to",
    "looking forward",
  ];
  const empatheticIndicators = ["understand", "sorry", "appreciate", "concern"];

  const lowerText = text.toLowerCase();

  const scores = {
    formal: formalIndicators.filter((i) => lowerText.includes(i.toLowerCase()))
      .length,
    casual: casualIndicators.filter((i) => lowerText.includes(i.toLowerCase()))
      .length,
    friendly: friendlyIndicators.filter((i) =>
      lowerText.includes(i.toLowerCase()),
    ).length,
    empathetic: empatheticIndicators.filter((i) =>
      lowerText.includes(i.toLowerCase()),
    ).length,
  };

  const maxScore = Math.max(...Object.values(scores));
  if (maxScore === 0) return null;

  const style = Object.entries(scores).find(
    ([, score]) => score === maxScore,
  )?.[0];
  return style !== undefined && style !== null && style !== "" ? style : null;
}

// Detect language preference
function detectLanguage(text: string): "ar" | "en" | "mixed" {
  const arabicChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
  const englishChars = (text.match(/[a-zA-Z]/g) || []).length;
  const total = arabicChars + englishChars;

  if (total === 0) return "en";

  const arabicRatio = arabicChars / total;
  if (arabicRatio > 0.7) return "ar";
  if (arabicRatio < 0.3) return "en";
  return "mixed";
}

// Detect response length preference
function detectResponseLength(text: string): "short" | "medium" | "detailed" {
  const words = text.split(/\s+/).length;
  if (words < 50) return "short";
  if (words < 150) return "medium";
  return "detailed";
}

// Detect emoji usage
function detectEmojiUsage(text: string): "always" | "sometimes" | "never" {
  const emojiRegex =
    /[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
  const emojis = text.match(emojiRegex) || [];
  const words = text.split(/\s+/).length;

  if (emojis.length === 0) return "never";
  if (emojis.length / words > 0.05) return "always"; // More than 5% of words have emojis
  return "sometimes";
}

/**
 * Process positive feedback - learn from successful interactions
 */
const processPositiveFeedback = inngest.createFunction(
  {
    id: "process-positive-feedback",
    name: "Memory: Learn from Positive Feedback",
    concurrency: {
      limit: 5,
      key: "event.data.locationId",
    },
    retries: 3,
  },
  { event: "app/memory.learn_from_feedback" },
  async ({ event, step }) => {
    const {
      locationId,
      interactionId,
      feedbackType,
      userMessage,
      assistantResponse,
      toolsUsed,
    } = event.data;

    // Only process positive feedback for learning
    if (feedbackType !== "positive") {
      return {
        status: "skipped",
        reason: "Only positive feedback triggers learning",
      };
    }

    const ownerId = await step.run("get-location-owner", async () => {
      const [row] = await db
        .select({ profileId: googleAccounts.profileId })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .where(eq(locations.id, locationId))
        .limit(1);
      return row?.profileId ?? null;
    });

    if (!ownerId) {
      return {
        status: "skipped",
        reason: "Location owner not found",
      };
    }

    const hasAiLearning = await step.run(
      "check-ai-learning-entitlement",
      async () => {
        const entitlements = await getEntitlementsForProfile(ownerId);
        return Boolean(entitlements.features.aiLearning);
      },
    );

    if (!hasAiLearning) {
      return {
        status: "skipped",
        reason: "Owner plan lacks aiLearning feature",
      };
    }

    // Step 1: Record the successful response pattern
    await step.run("record-pattern", async () => {
      await learnFromPositiveFeedback(locationId, interactionId, {
        userMessage,
        assistantResponse,
        toolsUsed,
      });
    });

    // Step 2: Infer and store preferences from the response
    const inferredPreferences = await step.run(
      "infer-preferences",
      async () => {
        const preferences: Record<string, string> = {};

        // Detect response style
        const style = detectResponseStyle(assistantResponse);
        if (style !== undefined && style !== null && style !== "") {
          preferences.responseStyle = style;
          await setPreference(
            locationId,
            PREFERENCE_KEYS.RESPONSE_STYLE,
            { style },
            "inferred",
          );
        }

        // Detect language preference
        const language = detectLanguage(assistantResponse);
        preferences.language = language;
        await setPreference(
          locationId,
          PREFERENCE_KEYS.PREFERRED_LANGUAGE,
          { language },
          "inferred",
        );

        // Detect response length preference
        const length = detectResponseLength(assistantResponse);
        preferences.length = length;
        await setPreference(
          locationId,
          PREFERENCE_KEYS.RESPONSE_LENGTH,
          { length },
          "inferred",
        );

        // Detect emoji usage
        const emojiUsage = detectEmojiUsage(assistantResponse);
        preferences.emojiUsage = emojiUsage;
        await setPreference(
          locationId,
          PREFERENCE_KEYS.EMOJI_PREFERENCE,
          { preference: emojiUsage },
          "inferred",
        );

        return preferences;
      },
    );

    // Step 3: Generate insight if we've learned something significant
    await step.run("generate-insight", async () => {
      const learnings = Object.entries(inferredPreferences)
        .filter(([, value]) => value)
        .map(([key, value]) => `${key}: ${value}`)
        .join(", ");

      if (learnings) {
        await recordInsight(locationId, `learning_${Date.now()}`, {
          title: "User Preference Learning",
          description: `Learned from positive feedback: ${learnings}`,
          confidence: 0.75,
          actionable: false,
        });
      }
    });

    return {
      status: "success",
      locationId,
      interactionId,
      inferredPreferences,
    };
  },
);

export { processPositiveFeedback as processMemoryLearning };
