"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { db } from "@/lib/db";
import { userPreferences, reviewDrafts } from "@/lib/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { generateObject } from "ai";
import { AI_CONFIG } from "@/lib/ai/config";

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
 * Levenshtein distance algorithm
 */
function levenshteinDistance(str1: string, str2: string): number {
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
      schema,
      prompt,
      temperature: 0.3, // Lower for more consistent analysis
    });

    return result.object as LearningAnalysis;
  } catch (error) {
    console.error("[AI Learning] Analysis failed:", error);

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

/**
 * Get or create a user preference
 */
async function upsertUserPreference(
  userId: string,
  preferenceKey: string,
  preferenceValue: string,
  confidence: number,
  context?: Record<string, unknown>,
) {
  // Check if preference exists
  const existing = await db
    .select()
    .from(userPreferences)
    .where(
      and(
        eq(userPreferences.userId, userId),
        eq(userPreferences.preferenceKey, preferenceKey),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    // Update existing preference
    const current = existing[0];
    const currentConfidence = parseFloat(current.confidence || "0");
    const currentEdits = current.learnedFromEdits;

    // Weighted average of confidence (more recent edits have higher weight)
    const newConfidence = Math.min(
      currentConfidence * 0.7 + confidence * 0.3,
      0.99, // Cap at 99%
    );

    await db
      .update(userPreferences)
      .set({
        preferenceValue,
        confidence: newConfidence.toString(),
        learnedFromEdits: currentEdits + 1,
        context: context || current.context,
        updatedAt: new Date(),
      })
      .where(eq(userPreferences.id, current.id));

    return { created: false, updated: true };
  } else {
    // Create new preference
    await db.insert(userPreferences).values({
      userId,
      preferenceKey,
      preferenceValue,
      confidence: confidence.toString(),
      learnedFromEdits: 1,
      context: context || {},
    });

    return { created: true, updated: false };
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
 * 3. Stores learned preferences in userPreferences table
 * 4. Updates confidence scores based on edit severity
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

    console.warn("🧠 [AI Learning] Starting analysis", {
      requestId,
      userId: user.id,
      draftId: input.draftId,
    });

    try {
      // Step 1: Calculate similarity
      const similarity = calculateSimilarity(
        input.originalText,
        input.editedText,
      );

      console.warn(
        `📊 [AI Learning] Similarity: ${(similarity * 100).toFixed(1)}%`,
      );

      // Step 2: Analyze edits using AI (only if there are meaningful changes)
      let analysis: LearningAnalysis | null = null;

      if (similarity < 0.95) {
        // Only analyze if less than 95% similar
        analysis = await analyzeEdit(input.originalText, input.editedText);

        console.warn("🔍 [AI Learning] Patterns found:", {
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

      // Step 3: Store learned patterns
      const updates = {
        created: 0,
        updated: 0,
      };

      for (const pattern of analysis.patterns) {
        const result = await upsertUserPreference(
          user.id,
          pattern.category,
          pattern.observation,
          pattern.confidence,
          {
            lastSeen: new Date().toISOString(),
            editSeverity: analysis.editSeverity,
            draftId: input.draftId,
          },
        );

        if (result.created) updates.created++;
        if (result.updated) updates.updated++;
      }

      // Step 4: Update draft's final confidence score
      // This represents how well the AI did
      const finalConfidence = calculateFinalConfidence(
        similarity,
        analysis.editSeverity,
      );

      await dbClient
        .update(reviewDrafts)
        .set({
          confidence: finalConfidence.toString(),
          updatedAt: new Date(),
        })
        .where(eq(reviewDrafts.id, input.draftId));

      console.warn("✅ [AI Learning] Learning complete", {
        requestId,
        similarity: `${(similarity * 100).toFixed(1)}%`,
        finalConfidence: `${(finalConfidence * 100).toFixed(1)}%`,
        preferencesCreated: updates.created,
        preferencesUpdated: updates.updated,
      });

      // Return just the data - createSafeAction will wrap it in { success: true, data: ... }
      return {
        patternsLearned: analysis.patterns.length,
        preferencesCreated: updates.created,
        preferencesUpdated: updates.updated,
        similarity: parseFloat((similarity * 100).toFixed(1)),
        editSeverity: analysis.editSeverity,
        finalConfidence: parseFloat((finalConfidence * 100).toFixed(1)),
      };
    } catch (error) {
      console.error("❌ [AI Learning] Error:", {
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
// Utility Actions
// ============================================================================

/**
 * Get learned preferences for a user
 */
export const getUserPreferences = createSafeAction(
  z.object({ limit: z.number().optional() }),
  async (input, ctx) => {
    const { user, db: dbClient } = ctx;

    const preferences = await dbClient
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, user.id))
      .orderBy(desc(userPreferences.updatedAt))
      .limit(input.limit || 50);

    return preferences;
  },
);

/**
 * Clear a specific preference
 */
export const clearUserPreference = createSafeAction(
  z.object({ preferenceId: z.string().uuid() }),
  async (input, ctx) => {
    const { user, db: dbClient } = ctx;

    await dbClient
      .delete(userPreferences)
      .where(
        and(
          eq(userPreferences.id, input.preferenceId),
          eq(userPreferences.userId, user.id),
        ),
      );

    return { deleted: true };
  },
);
