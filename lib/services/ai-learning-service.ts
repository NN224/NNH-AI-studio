/**
 * AI Learning Service
 *
 * Core business logic for AI learning from user edits.
 * Analyzes user modifications to draft replies and learns preferences.
 *
 * Uses the business_memory system for location-based preference storage.
 */

import {
  recordMemory,
  getMemoriesByType,
  type MemoryType,
} from "@/lib/ai/memory";
import { logError, logWarn } from "@/lib/logger";

// ============================================================================
// Levenshtein Distance Algorithm
// ============================================================================

/**
 * Calculate Levenshtein distance between two strings
 * This measures the minimum number of single-character edits needed
 * to change one word into another.
 *
 * @param str1 - First string (original)
 * @param str2 - Second string (edited)
 * @returns Distance (0 = identical, higher = more different)
 */
function levenshteinDistance(str1: string, str2: string): number {
  const len1 = str1.length;
  const len2 = str2.length;

  // Create a 2D array for dynamic programming
  const matrix: number[][] = Array(len1 + 1)
    .fill(null)
    .map(() => Array(len2 + 1).fill(0));

  // Initialize first column and row
  for (let i = 0; i <= len1; i++) {
    matrix[i][0] = i;
  }
  for (let j = 0; j <= len2; j++) {
    matrix[0][j] = j;
  }

  // Fill the matrix
  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;

      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1, // deletion
        matrix[i][j - 1] + 1, // insertion
        matrix[i - 1][j - 1] + cost, // substitution
      );
    }
  }

  return matrix[len1][len2];
}

/**
 * Calculate similarity percentage between two strings
 * 100% = identical, 0% = completely different
 */
function calculateSimilarity(original: string, edited: string): number {
  const distance = levenshteinDistance(original, edited);
  const maxLength = Math.max(original.length, edited.length);

  if (maxLength === 0) return 100;

  const similarity = ((maxLength - distance) / maxLength) * 100;
  return Math.round(similarity * 100) / 100; // Round to 2 decimals
}

// ============================================================================
// Pattern Detection
// ============================================================================

interface DetectedPattern {
  type: "tone" | "length" | "formality" | "emoji" | "greeting" | "signature";
  value: string;
  confidence: number;
}

/**
 * Analyze differences between original and edited text
 * to detect user preferences
 */
function detectPatterns(original: string, edited: string): DetectedPattern[] {
  const patterns: DetectedPattern[] = [];

  // 1. Check for tone changes (formal → casual or vice versa)
  const originalFormal = /\b(please|kindly|sincerely|regards)\b/i.test(
    original,
  );
  const editedFormal = /\b(please|kindly|sincerely|regards)\b/i.test(edited);

  if (originalFormal && !editedFormal) {
    patterns.push({
      type: "tone",
      value: "casual",
      confidence: 0.7,
    });
  } else if (!originalFormal && editedFormal) {
    patterns.push({
      type: "tone",
      value: "formal",
      confidence: 0.7,
    });
  }

  // 2. Check for emoji addition/removal
  const emojiRegex = /[\p{Emoji}]/gu;
  const originalEmojis = (original.match(emojiRegex) || []).length;
  const editedEmojis = (edited.match(emojiRegex) || []).length;

  if (editedEmojis > originalEmojis) {
    patterns.push({
      type: "emoji",
      value: "prefers_emojis",
      confidence: 0.8,
    });
  } else if (editedEmojis < originalEmojis) {
    patterns.push({
      type: "emoji",
      value: "no_emojis",
      confidence: 0.8,
    });
  }

  // 3. Check for length preference
  const originalLength = original.length;
  const editedLength = edited.length;
  const lengthDiff = editedLength - originalLength;
  // Avoid division by zero
  const lengthChangePercent =
    originalLength > 0 ? (lengthDiff / originalLength) * 100 : 0;

  if (lengthChangePercent > 20) {
    patterns.push({
      type: "length",
      value: "prefers_longer",
      confidence: 0.6,
    });
  } else if (lengthChangePercent < -20) {
    patterns.push({
      type: "length",
      value: "prefers_shorter",
      confidence: 0.6,
    });
  }

  // 4. Check for greeting style
  const greetings = [
    "Hi",
    "Hello",
    "Hey",
    "Dear",
    "Greetings",
    "Good morning",
    "Good afternoon",
  ];
  const originalGreeting = greetings.find((g) =>
    original.toLowerCase().includes(g.toLowerCase()),
  );
  const editedGreeting = greetings.find((g) =>
    edited.toLowerCase().includes(g.toLowerCase()),
  );

  if (
    editedGreeting !== null &&
    editedGreeting !== undefined &&
    editedGreeting !== "" &&
    (originalGreeting === null ||
      originalGreeting === undefined ||
      editedGreeting !== originalGreeting)
  ) {
    patterns.push({
      type: "greeting",
      value: editedGreeting.toLowerCase(),
      confidence: 0.75,
    });
  }

  // 5. Check for signature addition
  const signaturePattern = /\n\n?-\s*(.+)$/;
  const editedSignature = edited.match(signaturePattern);

  if (
    editedSignature !== null &&
    editedSignature !== undefined &&
    editedSignature.length > 0 &&
    original.match(signaturePattern) === null
  ) {
    patterns.push({
      type: "signature",
      value: editedSignature[1].trim(),
      confidence: 0.85,
    });
  }

  return patterns;
}

// ============================================================================
// Public API
// ============================================================================

export interface LearnFromEditOptions {
  locationId: string;
  originalDraft: string;
  editedDraft: string;
  reviewId: string;
}

export interface LearnFromEditResult {
  success: boolean;
  data?: {
    similarity: number;
    patternsDetected: number;
    preferencesUpdated: number;
  };
  error?: string;
}

/**
 * Learn from user edits by analyzing changes and updating preferences
 *
 * This function:
 * 1. Calculates similarity between original and edited drafts
 * 2. Detects patterns in the changes
 * 3. Stores patterns in business_memory (per location)
 */
export async function learnFromEdit(
  options: LearnFromEditOptions,
): Promise<LearnFromEditResult> {
  const { locationId, originalDraft, editedDraft, reviewId } = options;

  try {
    // 1. Calculate similarity
    const similarity = calculateSimilarity(originalDraft, editedDraft);

    // If changes are minimal (>95% similar), no need to learn
    if (similarity > 95) {
      return {
        success: true,
        data: {
          similarity,
          patternsDetected: 0,
          preferencesUpdated: 0,
        },
      };
    }

    // 2. Detect patterns
    const patterns = detectPatterns(originalDraft, editedDraft);

    // 3. Store patterns in business_memory
    let preferencesUpdated = 0;
    const memoryWrites = patterns.map((pattern) => {
      const memoryType: MemoryType =
        pattern.type === "tone" ||
        pattern.type === "emoji" ||
        pattern.type === "greeting" ||
        pattern.type === "signature"
          ? "preference"
          : "pattern";

      return recordMemory(
        locationId,
        memoryType,
        `learned_${pattern.type}`,
        {
          value: pattern.value,
          confidence: pattern.confidence,
          reviewId,
          learnedAt: new Date().toISOString(),
        },
        {
          sourceType: "observed",
          sourceInteractionId: reviewId,
          confidence: pattern.confidence,
          generateEmbedding: true, // Required to enable Semantic Search (RAG)
        },
      );
    });

    const memoryResults = await Promise.allSettled(memoryWrites);
    preferencesUpdated = memoryResults.filter(
      (
        res,
      ): res is PromiseFulfilledResult<
        Awaited<ReturnType<typeof recordMemory>>
      > => res.status === "fulfilled",
    ).length;
    const failures = memoryResults.filter(
      (res): res is PromiseRejectedResult => res.status === "rejected",
    );
    if (failures.length > 0) {
      failures.forEach((failure) =>
        logError("[AI Learning] Memory write failed:", failure.reason),
      );
    }

    return {
      success: true,
      data: {
        similarity,
        patternsDetected: patterns.length,
        preferencesUpdated,
      },
    };
  } catch (error) {
    logError("[AI Learning] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Get location preferences for applying to future drafts
 */
export async function getLocationPreferences(locationId: string): Promise<
  Array<{
    type: string;
    value: string;
    confidence: number;
    usageCount: number;
  }>
> {
  try {
    const memories = await getMemoriesByType(locationId, "preference");

    const isLearnedMemoryValue = (
      value: unknown,
    ): value is { value?: string; confidence?: number } => {
      if (value === null || value === undefined || typeof value !== "object")
        return false;
      return "value" in value || "confidence" in value;
    };

    return memories
      .filter((m) => m.key.startsWith("learned_"))
      .map((m) => {
        const value = isLearnedMemoryValue(m.value) ? m.value : null;
        const confidence =
          typeof value?.confidence === "number"
            ? value.confidence
            : m.confidence || 0;
        return {
          type: m.key.replace("learned_", ""),
          value: (value?.value ?? "") !== "" ? (value?.value ?? "") : "",
          confidence,
          usageCount: m.usageCount || 0,
        };
      })
      .sort((a, b) => b.confidence - a.confidence);
  } catch (error) {
    logError("[AI Learning] Error getting preferences:", error);
    return [];
  }
}

/**
 * @deprecated Use getLocationPreferences instead
 * Kept for backward compatibility during migration
 */
export async function getUserPreferences(
  _userId: string,
): Promise<Array<unknown>> {
  logWarn(
    "[AI Learning] getUserPreferences is deprecated, use getLocationPreferences",
  );
  return [];
}

/**
 * Apply learned preferences to a draft
 *
 * This function takes user preferences and suggests modifications
 * to make the draft match the user's style.
 */
export function applyUserPreferences(
  draft: string,
  preferences: Array<{
    type: string;
    value: string;
    confidence: number;
  }>,
): string {
  let modifiedDraft = draft;

  for (const pref of preferences) {
    // Only apply high-confidence preferences (>0.7)
    if (pref.confidence < 0.7) continue;

    switch (pref.type) {
      case "emoji":
        if (pref.value === "no_emojis") {
          // Remove emojis
          modifiedDraft = modifiedDraft.replace(/[\p{Emoji}]/gu, "").trim();
        }
        // Adding emojis requires AI, skip for now
        break;

      case "greeting": {
        // Replace greeting if found
        const greetings = ["Hi", "Hello", "Hey", "Dear", "Greetings"];
        for (const greeting of greetings) {
          const regex = new RegExp(`^${greeting}\\b`, "i");
          if (regex.test(modifiedDraft)) {
            modifiedDraft = modifiedDraft.replace(
              regex,
              pref.value.charAt(0).toUpperCase() + pref.value.slice(1),
            );
            break;
          }
        }
        break;
      }

      case "signature":
        // Add signature if not present
        if (!modifiedDraft.includes("\n-")) {
          modifiedDraft += `\n\n- ${pref.value}`;
        }
        break;

      // Other preferences require AI regeneration
      default:
        break;
    }
  }

  return modifiedDraft;
}
