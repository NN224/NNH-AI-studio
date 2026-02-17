/**
 * NNH AI Studio - Business Memory System
 *
 * Context-aware memory for AI personalization.
 * Stores and retrieves user preferences, decisions, patterns, and insights.
 *
 * Memory Types:
 * - preference: User preferences (response style, language, auto-approve rules)
 * - decision: Past decisions and their outcomes
 * - pattern: Recurring patterns (busy days, common complaints)
 * - insight: AI-generated insights about the business
 */

import { eq, and, desc, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  businessMemory,
  type BusinessMemory,
  type NewBusinessMemory,
} from "@/lib/db/schema";
import { generateEmbedding, cosineSimilarity } from "../embeddings";
import { logWarn } from "@/lib/logger";

// =============================================================================
// TYPES
// =============================================================================

export type MemoryType = "preference" | "decision" | "pattern" | "insight";
export type MemorySource = "explicit" | "inferred" | "observed";

export interface MemoryValue {
  [key: string]: unknown;
}

export interface RelevantMemory extends BusinessMemory {
  relevanceScore?: number;
}

// Common preference keys
export const PREFERENCE_KEYS = {
  RESPONSE_STYLE: "response_style", // formal | casual | friendly
  PREFERRED_LANGUAGE: "preferred_language", // ar | en | mixed
  AUTO_APPROVE_5STAR: "auto_approve_5star", // boolean
  AUTO_APPROVE_4STAR: "auto_approve_4star", // boolean
  EMOJI_PREFERENCE: "emoji_preference", // always | sometimes | never
  RESPONSE_LENGTH: "response_length", // short | medium | detailed
  SIGNATURE_STYLE: "signature_style", // with_name | without_name | custom
  BUSY_DAYS: "busy_days", // string[] of days
  PEAK_HOURS: "peak_hours", // { start: string, end: string }
  COMMON_COMPLAINTS: "common_complaints", // string[]
  SUCCESSFUL_RESPONSES: "successful_responses", // Array of response templates that worked
} as const;

// =============================================================================
// CORE FUNCTIONS
// =============================================================================

/**
 * Get a specific memory by key for a location
 */
export async function getMemory(
  locationId: string,
  key: string,
): Promise<BusinessMemory | null> {
  const [memory] = await db
    .select()
    .from(businessMemory)
    .where(
      and(
        eq(businessMemory.locationId, locationId),
        eq(businessMemory.key, key),
      ),
    )
    .limit(1);

  return memory ?? null;
}

/**
 * Get all memories of a specific type for a location
 */
export async function getMemoriesByType(
  locationId: string,
  memoryType: MemoryType,
): Promise<BusinessMemory[]> {
  return db
    .select()
    .from(businessMemory)
    .where(
      and(
        eq(businessMemory.locationId, locationId),
        eq(businessMemory.memoryType, memoryType),
      ),
    )
    .orderBy(desc(businessMemory.usageCount));
}

/**
 * Get all memories for a location
 */
export async function getAllMemories(
  locationId: string,
): Promise<BusinessMemory[]> {
  return db
    .select()
    .from(businessMemory)
    .where(eq(businessMemory.locationId, locationId))
    .orderBy(desc(businessMemory.usageCount));
}

/**
 * Record a new memory or update existing one
 */
export async function recordMemory(
  locationId: string,
  memoryType: MemoryType,
  key: string,
  value: MemoryValue,
  options?: {
    sourceType?: MemorySource;
    sourceInteractionId?: string;
    confidence?: number;
    generateEmbedding?: boolean;
  },
): Promise<BusinessMemory> {
  const {
    sourceType = "observed",
    sourceInteractionId,
    confidence = 0.8,
    generateEmbedding: shouldGenerateEmbedding = false,
  } = options ?? {};

  // Generate embedding if requested
  let embedding: number[] | undefined;
  if (shouldGenerateEmbedding) {
    const textToEmbed = `${key}: ${JSON.stringify(value)}`;
    embedding = await generateEmbedding(textToEmbed);
  }

  // Check if memory already exists
  const existing = await getMemory(locationId, key);

  if (existing !== null && existing !== undefined) {
    // Update existing memory
    const [updated] = await db
      .update(businessMemory)
      .set({
        value: value as unknown as Record<string, unknown>,
        confidence: Math.min(1, (existing.confidence || 0.8) + 0.05), // Increase confidence
        usageCount: (existing.usageCount || 0) + 1,
        lastUsedAt: new Date(),
        updatedAt: new Date(),
        ...(embedding && { embedding }),
      })
      .where(eq(businessMemory.id, existing.id))
      .returning();

    return updated;
  }

  // Create new memory
  const newMemory: NewBusinessMemory = {
    locationId,
    memoryType,
    key,
    value: value as unknown as Record<string, unknown>,
    confidence,
    sourceType,
    sourceInteractionId,
    usageCount: 1,
    lastUsedAt: new Date(),
    ...(embedding && { embedding }),
  };

  const [created] = await db
    .insert(businessMemory)
    .values(newMemory)
    .returning();

  return created;
}

/**
 * Update memory usage count (call when memory is used)
 */
export async function updateMemoryUsage(memoryId: string): Promise<void> {
  await db
    .update(businessMemory)
    .set({
      usageCount: sql`${businessMemory.usageCount} + 1`,
      lastUsedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(businessMemory.id, memoryId));
}

/**
 * Delete a memory
 */
export async function deleteMemory(memoryId: string): Promise<void> {
  await db.delete(businessMemory).where(eq(businessMemory.id, memoryId));
}

// =============================================================================
// SEMANTIC RETRIEVAL
// =============================================================================

/**
 * Get semantically relevant memories based on a query
 */
export async function getRelevantMemories(
  locationId: string,
  query: string,
  options?: {
    limit?: number;
    minSimilarity?: number;
    memoryTypes?: MemoryType[];
  },
): Promise<RelevantMemory[]> {
  const { limit = 5, minSimilarity = 0.5, memoryTypes } = options || {};

  // Generate embedding for the query
  const queryEmbedding = await generateEmbedding(query);

  // Get all memories for the location (with embeddings)
  let memories = await db
    .select()
    .from(businessMemory)
    .where(eq(businessMemory.locationId, locationId));

  // Filter by memory types if specified
  if (memoryTypes && memoryTypes.length > 0) {
    memories = memories.filter((m) =>
      memoryTypes.includes(m.memoryType as MemoryType),
    );
  }

  // Filter to only memories with embeddings and calculate similarity
  const memoriesWithScores: RelevantMemory[] = memories
    .filter((m) => (m.embedding ?? []).length > 0)
    .map((m) => {
      // Validate dimensions match before calculating similarity
      const embedding = m.embedding as number[];
      const relevanceScore =
        embedding.length === queryEmbedding.length
          ? cosineSimilarity(queryEmbedding, embedding)
          : 0;

      if (embedding.length !== queryEmbedding.length) {
        logWarn("[Memory] Dimension mismatch", {
          memoryId: m.id,
          queryDim: queryEmbedding.length,
          memoryDim: embedding.length,
        });
      }

      return {
        ...m,
        relevanceScore,
      };
    })
    .filter((m) => (m.relevanceScore ?? 0) >= minSimilarity)
    .sort((a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0))
    .slice(0, limit);

  // Update usage for retrieved memories
  for (const memory of memoriesWithScores) {
    await updateMemoryUsage(memory.id);
  }

  return memoriesWithScores;
}

// =============================================================================
// PREFERENCE HELPERS
// =============================================================================

/**
 * Get a specific preference value
 */
export async function getPreference<T = MemoryValue>(
  locationId: string,
  key: string,
  defaultValue?: T,
): Promise<T | null> {
  const memory = await getMemory(locationId, key);
  if (!memory) return defaultValue ?? null;
  return memory.value as T;
}

/**
 * Set a preference value
 */
export async function setPreference(
  locationId: string,
  key: string,
  value: MemoryValue,
  sourceType: MemorySource = "explicit",
): Promise<BusinessMemory> {
  return recordMemory(locationId, "preference", key, value, {
    sourceType,
    confidence: sourceType === "explicit" ? 1.0 : 0.8,
  });
}

/**
 * Get all preferences for a location as a map
 */
export async function getAllPreferences(
  locationId: string,
): Promise<Map<string, MemoryValue>> {
  const preferences = await getMemoriesByType(locationId, "preference");
  const map = new Map<string, MemoryValue>();

  for (const pref of preferences) {
    map.set(pref.key, pref.value as MemoryValue);
  }

  return map;
}

// =============================================================================
// PATTERN LEARNING
// =============================================================================

/**
 * Record a pattern observation (e.g., user behavior, business pattern)
 */
export async function observePattern(
  locationId: string,
  patternKey: string,
  observation: MemoryValue,
  sourceInteractionId?: string,
): Promise<BusinessMemory> {
  return recordMemory(locationId, "pattern", patternKey, observation, {
    sourceType: "observed",
    sourceInteractionId,
    generateEmbedding: true,
  });
}

/**
 * Record a decision and its context
 */
export async function recordDecision(
  locationId: string,
  decisionKey: string,
  decision: {
    action: string;
    context: MemoryValue;
    outcome?: "success" | "failure" | "pending";
    feedback?: string;
  },
  sourceInteractionId?: string,
): Promise<BusinessMemory> {
  return recordMemory(locationId, "decision", decisionKey, decision, {
    sourceType: "observed",
    sourceInteractionId,
    generateEmbedding: true,
  });
}

/**
 * Record an AI-generated insight
 */
export async function recordInsight(
  locationId: string,
  insightKey: string,
  insight: {
    title: string;
    description: string;
    confidence: number;
    actionable: boolean;
    suggestedActions?: string[];
  },
): Promise<BusinessMemory> {
  return recordMemory(locationId, "insight", insightKey, insight, {
    sourceType: "inferred",
    confidence: insight.confidence,
    generateEmbedding: true,
  });
}

// =============================================================================
// LEARNING FROM FEEDBACK
// =============================================================================

/**
 * Extract and store preferences from a thumbs-up interaction
 */
export async function learnFromPositiveFeedback(
  locationId: string,
  interactionId: string,
  context: {
    userMessage: string;
    assistantResponse: string;
    toolsUsed?: string[];
    responseStyle?: string;
  },
): Promise<void> {
  // Record the successful response pattern
  await recordMemory(
    locationId,
    "pattern",
    `successful_response_${Date.now()}`,
    {
      userMessageSample: context.userMessage.slice(0, 200),
      responseSample: context.assistantResponse.slice(0, 500),
      toolsUsed: context.toolsUsed ?? [],
      timestamp: new Date().toISOString(),
    },
    {
      sourceType: "observed",
      sourceInteractionId: interactionId,
      generateEmbedding: true,
    },
  );

  // If we can detect response style, store it as preference
  if ((context.responseStyle ?? "").trim() !== "") {
    await setPreference(
      locationId,
      PREFERENCE_KEYS.RESPONSE_STYLE,
      { style: context.responseStyle },
      "inferred",
    );
  }
}

/**
 * Learn from explicit user correction
 */
export async function learnFromCorrection(
  locationId: string,
  correction: {
    originalResponse: string;
    correctedResponse: string;
    correctionType: "tone" | "content" | "length" | "language" | "other";
    userFeedback?: string;
  },
): Promise<void> {
  await recordMemory(
    locationId,
    "decision",
    `correction_${Date.now()}`,
    {
      ...correction,
      timestamp: new Date().toISOString(),
    },
    {
      sourceType: "explicit",
      confidence: 1.0,
      generateEmbedding: true,
    },
  );

  // Update preference based on correction type
  if (correction.correctionType === "tone") {
    // Could infer preferred tone from corrected response
    await recordInsight(locationId, "tone_preference_update", {
      title: "User prefers different tone",
      description: `User corrected response tone. Original was modified.`,
      confidence: 0.9,
      actionable: true,
      suggestedActions: ["Update response style preference"],
    });
  }
}

// =============================================================================
// MEMORY CLEANUP
// =============================================================================

/**
 * Clean up old, unused memories
 */
export async function cleanupOldMemories(
  locationId: string,
  options?: {
    maxAge?: number; // Days
    minUsageCount?: number;
  },
): Promise<number> {
  const { maxAge = 90, minUsageCount = 1 } = options || {};

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - maxAge);

  const deleted = await db
    .delete(businessMemory)
    .where(
      and(
        eq(businessMemory.locationId, locationId),
        sql`${businessMemory.lastUsedAt} < ${cutoffDate}`,
        sql`${businessMemory.usageCount} < ${minUsageCount}`,
      ),
    )
    .returning({ id: businessMemory.id });

  return deleted.length;
}

// =============================================================================
// CONVERSATION MEMORY
// =============================================================================

/**
 * Store conversation summary for cross-session context
 */
export async function storeConversationSummary(
  locationId: string,
  chatId: string,
  summary: {
    mainTopics: string[];
    decisions: string[];
    pendingActions: string[];
    keyFacts: string[];
  },
): Promise<BusinessMemory> {
  return recordMemory(
    locationId,
    "insight",
    `conversation_${chatId.slice(0, 8)}`,
    {
      type: "conversation_summary",
      chatId,
      ...summary,
      timestamp: new Date().toISOString(),
    },
    {
      sourceType: "inferred",
      confidence: 0.9,
      generateEmbedding: true,
    },
  );
}

/**
 * Get recent conversation summaries for context
 */
export async function getRecentConversations(
  locationId: string,
  limit: number = 5,
): Promise<BusinessMemory[]> {
  const insights = await getMemoriesByType(locationId, "insight");
  return insights
    .filter((m) => {
      const value = m.value as Record<string, unknown> | null;
      return value?.type === "conversation_summary";
    })
    .slice(0, limit);
}

/**
 * Extract and store key facts from conversation
 */
export async function storeKeyFact(
  locationId: string,
  fact: {
    category:
      | "business_info"
      | "customer_preference"
      | "operational"
      | "competitive";
    content: string;
    source: string;
    confidence: number;
  },
): Promise<BusinessMemory> {
  return recordMemory(
    locationId,
    "insight",
    `fact_${fact.category}_${Date.now()}`,
    {
      type: "key_fact",
      ...fact,
      timestamp: new Date().toISOString(),
    },
    {
      sourceType: "inferred",
      confidence: fact.confidence,
      generateEmbedding: true,
    },
  );
}

// =============================================================================
// SMART RECOMMENDATIONS
// =============================================================================

export interface Recommendation {
  id: string;
  type: "response_template" | "action" | "improvement" | "content";
  title: string;
  description: string;
  confidence: number;
  basedOn: string; // What pattern/data this is based on
  actionable: boolean;
  suggestedAction?: string;
}

/**
 * Get personalized recommendations based on patterns and history
 */
export async function getRecommendations(
  locationId: string,
  context?: {
    currentTask?: string;
    reviewType?: "positive" | "negative" | "neutral";
  },
): Promise<Recommendation[]> {
  const recommendations: Recommendation[] = [];
  const allMemories = await getAllMemories(locationId);

  // Get successful patterns
  const patterns = allMemories.filter((m) => m.memoryType === "pattern");
  const decisions = allMemories.filter((m) => m.memoryType === "decision");
  const insights = allMemories.filter((m) => m.memoryType === "insight");

  // Recommendation 1: Based on successful response patterns
  const successfulPatterns = patterns.filter((p) => {
    const value = p.value as Record<string, unknown> | null;
    return (
      value !== null &&
      value !== undefined &&
      value.responseSample !== null &&
      value.responseSample !== undefined &&
      (p.usageCount ?? 0) > 1
    );
  });

  if (successfulPatterns.length > 0) {
    const topPattern = successfulPatterns[0];
    recommendations.push({
      id: `rec_pattern_${topPattern.id}`,
      type: "response_template",
      title: "Use Proven Response Style",
      description: `This response style has worked well ${topPattern.usageCount} times`,
      confidence: Math.min(0.95, 0.5 + (topPattern.usageCount || 0) * 0.1),
      basedOn: `${topPattern.usageCount} successful interactions`,
      actionable: true,
      suggestedAction: "Apply this response pattern to similar reviews",
    });
  }

  // Recommendation 2: Based on insights with high confidence
  const actionableInsights = insights.filter((i) => {
    const value = i.value as Record<string, unknown> | null;
    return (
      value !== null &&
      value !== undefined &&
      value.actionable === true &&
      (i.confidence ?? 0) > 0.7
    );
  });

  for (const insight of actionableInsights.slice(0, 2)) {
    const value = insight.value as Record<string, unknown> | null;
    recommendations.push({
      id: `rec_insight_${insight.id}`,
      type: "improvement",
      title: String((value?.title ?? "Business Insight") as string),
      description: String((value?.description ?? "") as string),
      confidence: insight.confidence ?? 0.7,
      basedOn: "AI analysis of your business patterns",
      actionable: true,
      suggestedAction: Array.isArray(value?.suggestedActions)
        ? (value.suggestedActions[0] as string | undefined)
        : undefined,
    });
  }

  // Recommendation 3: Based on context (if reviewing negative reviews)
  if ((context?.reviewType ?? "") === "negative") {
    const negativeDecisions = decisions.filter((d) => {
      const value = d.value as Record<string, unknown> | null;
      return (
        value !== null &&
        value !== undefined &&
        value.outcome === "success" &&
        String(value?.context ?? "").includes("negative")
      );
    });

    if (negativeDecisions.length > 0) {
      recommendations.push({
        id: "rec_negative_handling",
        type: "action",
        title: "Handle with Care",
        description:
          "Based on past successful responses to negative reviews, consider acknowledging the issue first",
        confidence: 0.8,
        basedOn: `${negativeDecisions.length} successful negative review responses`,
        actionable: true,
        suggestedAction:
          "Start with empathy, acknowledge the issue, then offer solution",
      });
    }
  }

  // Sort by confidence
  return recommendations.sort((a, b) => b.confidence - a.confidence);
}

/**
 * Get content suggestions based on past successful posts
 */
export async function getContentSuggestions(
  locationId: string,
  _contentType?: "post" | "offer" | "event" | "update",
): Promise<
  {
    suggestion: string;
    confidence: number;
    basedOn: string;
  }[]
> {
  const patterns = await getMemoriesByType(locationId, "pattern");
  const suggestions: {
    suggestion: string;
    confidence: number;
    basedOn: string;
  }[] = [];

  // Find content-related patterns
  const contentPatterns = patterns.filter((p) => {
    const value = p.value as Record<string, unknown> | null;
    return (
      (value !== null &&
        value !== undefined &&
        value.type === "successful_post") ||
      (value !== null &&
        value !== undefined &&
        value.engagement !== null &&
        value.engagement !== undefined)
    );
  });

  for (const pattern of contentPatterns.slice(0, 3)) {
    const value = pattern.value as Record<string, unknown> | null;
    suggestions.push({
      suggestion: String(
        (value?.topic ?? value?.content ?? "Create engaging content") as string,
      ),
      confidence: pattern.confidence ?? 0.7,
      basedOn: `Post with ${(value?.engagement ?? "high") as string} engagement`,
    });
  }

  // Default suggestions if no patterns
  if (suggestions.length === 0) {
    suggestions.push(
      {
        suggestion: "Share behind-the-scenes content to build connection",
        confidence: 0.6,
        basedOn: "General best practices",
      },
      {
        suggestion: "Highlight customer success stories",
        confidence: 0.6,
        basedOn: "General best practices",
      },
    );
  }

  return suggestions;
}
