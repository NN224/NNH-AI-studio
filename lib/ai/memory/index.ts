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

import { eq, and, desc, sql, inArray, isNotNull } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  businessMemory,
  type BusinessMemory,
  type NewBusinessMemory,
} from "@/lib/db/schema";
import { generateEmbedding } from "../embeddings";
import { logWarn } from "@/lib/logger";

const EMBEDDING_DIMENSIONS = 768;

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

// Every column except the 768-dim embedding (~8-10 KB per row as text).
const memoryColumns = {
  id: businessMemory.id,
  locationId: businessMemory.locationId,
  memoryType: businessMemory.memoryType,
  key: businessMemory.key,
  value: businessMemory.value,
  confidence: businessMemory.confidence,
  sourceType: businessMemory.sourceType,
  sourceInteractionId: businessMemory.sourceInteractionId,
  usageCount: businessMemory.usageCount,
  lastUsedAt: businessMemory.lastUsedAt,
  createdAt: businessMemory.createdAt,
  updatedAt: businessMemory.updatedAt,
};

// Callers type rows as BusinessMemory; the vector is never read outside this
// module, so reads return it as null instead of shipping it from the database.
function withoutEmbedding<T extends Omit<BusinessMemory, "embedding">>(
  row: T,
): T & { embedding: null } {
  return { ...row, embedding: null };
}

function formatEmbeddingForPgvector(embedding: number[]): string {
  if (embedding.length === 0) {
    throw new Error("Invalid embedding: array is empty");
  }
  if (embedding.some((val) => !Number.isFinite(val))) {
    throw new Error("Invalid embedding: non-finite value");
  }
  return `[${embedding.join(",")}]`;
}

interface StoredMemory {
  id: string;
  value: unknown;
  confidence: number;
  usageCount: number;
}

// =============================================================================
// CORE FUNCTIONS
// =============================================================================

/**
 * Get a specific memory by key for a location
 */
async function getMemory(
  locationId: string,
  key: string,
): Promise<StoredMemory | null> {
  const [memory] = await db
    .select({
      id: businessMemory.id,
      value: businessMemory.value,
      confidence: businessMemory.confidence,
      usageCount: businessMemory.usageCount,
    })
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
  limit?: number,
): Promise<BusinessMemory[]> {
  const query = db
    .select(memoryColumns)
    .from(businessMemory)
    .where(
      and(
        eq(businessMemory.locationId, locationId),
        eq(businessMemory.memoryType, memoryType),
      ),
    )
    .orderBy(desc(businessMemory.usageCount));
  const rows = limit === undefined ? await query : await query.limit(limit);
  return rows.map(withoutEmbedding);
}

/**
 * Get all memories for a location
 */
export async function getAllMemories(
  locationId: string,
  limit?: number,
): Promise<BusinessMemory[]> {
  const query = db
    .select(memoryColumns)
    .from(businessMemory)
    .where(eq(businessMemory.locationId, locationId))
    .orderBy(desc(businessMemory.usageCount));
  const rows = limit === undefined ? await query : await query.limit(limit);
  return rows.map(withoutEmbedding);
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
async function updateMemoryUsage(memoryId: string): Promise<void> {
  await db
    .update(businessMemory)
    .set({
      usageCount: sql`${businessMemory.usageCount} + 1`,
      lastUsedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(businessMemory.id, memoryId));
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

  const queryEmbedding = await generateEmbedding(query);
  // generateEmbedding returns [] when the provider rejects the call; pgvector
  // would throw on a wrong-length vector, so bail out instead of failing chat.
  if (queryEmbedding.length !== EMBEDDING_DIMENSIONS) {
    logWarn(
      `[Memory] Skipping relevance lookup: query embedding has ${queryEmbedding.length} dims`,
    );
    return [];
  }
  const vector = formatEmbeddingForPgvector(queryEmbedding);
  const distance = sql`${businessMemory.embedding} <=> ${vector}::vector`;
  const similarity = sql<number>`1 - (${distance})`;

  const rows = await db
    .select({ ...memoryColumns, relevanceScore: similarity })
    .from(businessMemory)
    .where(
      and(
        eq(businessMemory.locationId, locationId),
        isNotNull(businessMemory.embedding),
        memoryTypes && memoryTypes.length > 0
          ? inArray(businessMemory.memoryType, memoryTypes)
          : undefined,
        sql`${similarity} >= ${minSimilarity}`,
      ),
    )
    .orderBy(distance)
    .limit(limit);

  // Update usage for retrieved memories
  for (const memory of rows) {
    await updateMemoryUsage(memory.id);
  }

  return rows.map(withoutEmbedding);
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
