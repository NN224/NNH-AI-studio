"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { assertFeature } from "@/lib/billing-gate";
import {
  reviewDrafts,
  agentActions,
  locations,
  googleAccounts,
} from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { generateObject } from "ai";
import { AI_CONFIG } from "@/lib/ai/config";
import { recordMemory, recordInsight, type MemoryType } from "@/lib/ai/memory";
import { logError, logInfo, logWarn } from "@/lib/logger";
import { extractReviewIdFromActionData } from "@/lib/reviews/review-agent-actions";

// ============================================================================
// Schemas
// ============================================================================

const learnFromEditSchema = z.object({
  draftId: z.string().uuid("Invalid draft ID"),
  originalText: z.string().min(1, "Original text is required"),
  editedText: z.string().min(1, "Edited text is required"),
  wasApproved: z.boolean().default(true),
});

// ============================================================================
// Types
// ============================================================================

interface EditPattern {
  category: string; // e.g., "tone", "emoji_usage", "formality", "length"
  observation: string; // e.g., "User removed emojis"
  confidence: number; // 0-1
}

interface LearningAnalysis {
  patterns: EditPattern[];
  editSeverity: "minimal" | "moderate" | "substantial"; // How much was changed
  overallFeedback: "positive" | "neutral" | "negative"; // Based on changes
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Verify user owns a review draft through ownership chain:
 * user → googleAccounts → locations → reviewDrafts
 */
async function verifyReviewOwnership(
  db: typeof import("@/lib/db").db,
  userId: string,
  draftId: string,
): Promise<{
  isOwner: boolean;
  locationId?: string;
  source?: "review_draft" | "agent_action";
}> {
  const result = await db
    .select({ locationId: reviewDrafts.locationId })
    .from(reviewDrafts)
    .innerJoin(locations, eq(reviewDrafts.locationId, locations.id))
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(eq(reviewDrafts.id, draftId), eq(googleAccounts.profileId, userId)),
    )
    .limit(1);

  if (result.length > 0) {
    return {
      isOwner: true,
      locationId: result[0].locationId,
      source: "review_draft",
    };
  }

  const actionResult = await db
    .select({
      locationId: agentActions.locationId,
      actionData: agentActions.actionData,
    })
    .from(agentActions)
    .innerJoin(locations, eq(agentActions.locationId, locations.id))
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(
        eq(agentActions.id, draftId),
        eq(agentActions.actionType, "reply_to_review"),
        eq(googleAccounts.profileId, userId),
      ),
    )
    .limit(1);

  if (
    actionResult.length > 0 &&
    (extractReviewIdFromActionData(actionResult[0].actionData) ?? "") !== ""
  ) {
    return {
      isOwner: true,
      locationId: actionResult[0].locationId,
      source: "agent_action",
    };
  }

  return { isOwner: false };
}

/**
 * Calculate text similarity (Levenshtein distance ratio)
 * Returns a value between 0 (completely different) and 1 (identical)
 */
function calculateSimilarity(text1: string, text2: string): number {
  const longer = text1.length > text2.length ? text1 : text2;
  const shorter = text1.length > text2.length ? text2 : text1;

  if (longer.length === 0) {
    return 1.0;
  }

  const editDistance = levenshteinDistance(longer, shorter);
  return (longer.length - editDistance) / longer.length;
}

/**
 * Maximum string length to prevent performance issues in string comparison
 */
const MAX_LENGTH = 10000;

/**
 * Levenshtein distance algorithm with bounds checking
 * Prevents performance issues and stack overflow with very long strings
 */
function levenshteinDistance(str1: string, str2: string): number {
  // Validate string lengths
  if (str1.length > MAX_LENGTH || str2.length > MAX_LENGTH) {
    const err = new Error(
      `String length exceeds maximum of ${MAX_LENGTH} characters`,
    );
    (err as { code?: string }).code = "ERR_INPUT_TOO_LONG";
    throw err;
  }

  // Handle empty strings
  if (str1.length === 0) return str2.length;
  if (str2.length === 0) return str1.length;

  const matrix: number[][] = [];

  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1, // insertion
          matrix[i - 1][j] + 1, // deletion
        );
      }
    }
  }

  return matrix[str2.length][str1.length];
}

/**
 * Analyze the edit using AI to extract patterns
 */
async function analyzeEdit(
  originalText: string,
  editedText: string,
): Promise<LearningAnalysis> {
  const schema = z.object({
    patterns: z.array(
      z.object({
        category: z.enum([
          "tone",
          "emoji_usage",
          "formality",
          "length",
          "personalization",
          "grammar",
          "politeness",
          "directness",
          "other",
        ]),
        observation: z.string(),
        confidence: z.number().min(0).max(1),
      }),
    ),
    editSeverity: z.enum(["minimal", "moderate", "substantial"]),
    overallFeedback: z.enum(["positive", "neutral", "negative"]),
  });

  const prompt = `You are analyzing how a user edited an AI-generated text to learn their preferences.

**Original AI Text:**
"${originalText}"

**User's Edited Version:**
"${editedText}"

**Your Task:**
Identify specific patterns in the user's edits. Focus on:
1. **Tone changes** (more/less formal, friendly, professional)
2. **Emoji usage** (added, removed, changed)
3. **Formality** (casual vs professional language)
4. **Length** (made shorter/longer, more concise)
5. **Personalization** (added/removed personal touches)
6. **Grammar/structure** (fixed errors, restructured)
7. **Politeness level** (more/less polite)
8. **Directness** (more/less direct)

**Guidelines:**
- Only identify patterns if there's a clear, consistent change
- Each pattern should be actionable for future AI generations
- Assign high confidence (0.8-1.0) for obvious patterns
- Assign medium confidence (0.5-0.7) for subtle patterns
- Ignore very minor changes (typos, spacing)

**Edit Severity:**
- "minimal": User approved with tiny tweaks (>90% similar)
- "moderate": User made noticeable changes (70-90% similar)
- "substantial": User rewrote significantly (<70% similar)

**Overall Feedback:**
- "positive": User mostly approved with minor refinements
- "neutral": User made moderate changes
- "negative": User heavily rewrote (AI missed the mark)`;

  try {
    const result = await generateObject({
      model: AI_CONFIG.chatModel,
      providerOptions: AI_CONFIG.providerOptions,
      maxOutputTokens: AI_CONFIG.maxOutputTokens.analysis,
      schema,
      prompt,
      temperature: 0.3, // Lower for more consistent analysis
    });

    return result.object as LearningAnalysis;
  } catch (error) {
    logError("[AI Learning] Analysis failed:", error);

    // Fallback: simple similarity-based analysis
    const similarity = calculateSimilarity(originalText, editedText);

    return {
      patterns: [],
      editSeverity:
        similarity > 0.9
          ? "minimal"
          : similarity > 0.7
            ? "moderate"
            : "substantial",
      overallFeedback: similarity > 0.9 ? "positive" : "neutral",
    };
  }
}

// ============================================================================
// Main Action
// ============================================================================

/**
 * Learn from user edits to improve future AI generations
 *
 * This action:
 * 1. Compares original AI text with user's edited version
 * 2. Uses AI to extract editing patterns
 * 3. Stores learned patterns in business_memory table (per location)
 * 4. Records insights for substantial edits
 *
 * @example
 * ```tsx
 * await learnFromEdit({
 *   draftId: "uuid",
 *   originalText: "Thank you so much! 😊",
 *   editedText: "Thank you for your feedback.",
 *   wasApproved: true
 * });
 * ```
 */
export const learnFromEdit = createSafeAction(
  learnFromEditSchema,
  async (input, ctx) => {
    const { user, db: dbClient, requestId } = ctx;

    await assertFeature(user.id, "aiLearning");

    logWarn("🧠 [AI Learning] Starting analysis", {
      requestId,
      userId: user.id,
      draftId: input.draftId,
    });

    try {
      // Step 0: Verify ownership and get locationId
      const { isOwner, locationId, source } = await verifyReviewOwnership(
        dbClient,
        user.id,
        input.draftId,
      );

      if ((isOwner ?? false) !== true || (locationId ?? "").trim() === "") {
        throw new Error("Draft not found or access denied");
      }

      // Step 1: Calculate similarity
      const similarity = calculateSimilarity(
        input.originalText,
        input.editedText,
      );

      logWarn(`📊 [AI Learning] Similarity: ${(similarity * 100).toFixed(1)}%`);

      // Step 2: Analyze edits using AI (only if there are meaningful changes)
      let analysis: LearningAnalysis | null = null;

      if (similarity < 0.95) {
        // Only analyze if less than 95% similar
        analysis = await analyzeEdit(input.originalText, input.editedText);

        logWarn("🔍 [AI Learning] Patterns found", {
          patterns: analysis.patterns.length,
          severity: analysis.editSeverity,
          feedback: analysis.overallFeedback,
        });
      } else {
        // High similarity - user approved with minimal changes
        analysis = {
          patterns: [],
          editSeverity: "minimal",
          overallFeedback: "positive",
        };
      }

      // Step 3: Store learned patterns in the new memory system
      const memoriesRecorded: string[] = [];

      for (const pattern of analysis.patterns) {
        // Map pattern category to memory type
        const memoryType: MemoryType =
          pattern.category === "tone" ||
          pattern.category === "formality" ||
          pattern.category === "emoji_usage" ||
          pattern.category === "politeness"
            ? "preference"
            : "pattern";

        await recordMemory(
          locationId as string,
          memoryType,
          `edit_${pattern.category}`,
          {
            observation: pattern.observation,
            confidence: pattern.confidence,
            editSeverity: analysis.editSeverity,
            draftId: input.draftId,
            learnedAt: new Date().toISOString(),
          },
          {
            sourceType: "observed",
            sourceInteractionId: input.draftId,
            confidence: pattern.confidence,
            generateEmbedding: true, // Required to enable Semantic Search (RAG)
          },
        );

        memoriesRecorded.push(pattern.category);
      }

      // Step 3.5: Record insight for substantial edits (AI significantly missed the mark)
      if (analysis.editSeverity === "substantial") {
        await recordInsight(
          locationId as string,
          `correction_insight_${input.draftId}`,
          {
            title: "AI Response Needed Major Correction",
            description: `User significantly rewrote AI response (${(similarity * 100).toFixed(0)}% similarity). Patterns: ${analysis.patterns.map((p) => p.category).join(", ") || "none detected"}`,
            confidence: 0.9,
            actionable: true,
            suggestedActions: [
              "Review and update response style preferences",
              "Consider adjusting AI tone settings",
            ],
          },
        );
      }

      // Step 4: Update draft's final confidence score
      // This represents how well the AI did
      const finalConfidence = calculateFinalConfidence(
        similarity,
        analysis.editSeverity,
      );

      if (source === "agent_action") {
        await dbClient
          .update(agentActions)
          .set({
            confidenceScore: finalConfidence,
            updatedAt: new Date(),
          })
          .where(eq(agentActions.id, input.draftId));
      } else {
        await dbClient
          .update(reviewDrafts)
          .set({
            confidence: finalConfidence.toString(),
            updatedAt: new Date(),
          })
          .where(eq(reviewDrafts.id, input.draftId));
      }

      logInfo("✅ [AI Learning] Learning complete", {
        requestId,
        locationId,
        similarity: `${(similarity * 100).toFixed(1)}%`,
        finalConfidence: `${(finalConfidence * 100).toFixed(1)}%`,
        memoriesRecorded: memoriesRecorded.length,
        categories: memoriesRecorded,
      });

      // Return just the data - createSafeAction will wrap it in { success: true, data: ... }
      return {
        patternsLearned: analysis.patterns.length,
        memoriesRecorded: memoriesRecorded.length,
        similarity: parseFloat((similarity * 100).toFixed(1)),
        editSeverity: analysis.editSeverity,
        finalConfidence: parseFloat((finalConfidence * 100).toFixed(1)),
      };
    } catch (error) {
      logError("❌ [AI Learning] Error:", {
        requestId,
        error: error instanceof Error ? error.message : String(error),
      });

      // Throw error - createSafeAction will catch and wrap it
      throw error instanceof Error
        ? error
        : new Error("Failed to learn from edit");
    }
  },
);

/**
 * Calculate final confidence score based on edit similarity
 */
function calculateFinalConfidence(
  similarity: number,
  editSeverity: "minimal" | "moderate" | "substantial",
): number {
  // Base confidence from similarity
  let confidence = similarity;

  // Adjust based on severity
  if (editSeverity === "minimal") {
    confidence = Math.min(confidence * 1.05, 0.99); // Slight boost
  } else if (editSeverity === "substantial") {
    confidence = confidence * 0.8; // Significant reduction
  }

  return Math.max(0.1, Math.min(confidence, 0.99)); // Keep between 10% and 99%
}

// ============================================================================
// Note: User preferences are now managed via the business_memory system.
// See lib/ai/memory/index.ts for the new memory management functions.
// ============================================================================
