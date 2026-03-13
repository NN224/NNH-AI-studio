import { createHash } from "crypto";
import { generateEmbedding as generateEmbeddingViaAdapter } from "./adapter";
import { logError, logWarn } from "@/lib/logger";

/**
 * Generate text embeddings using the unified AI adapter
 * Uses Vercel AI SDK with configurable model from AI_CONFIG
 * @param text - The text to generate embeddings for
 * @returns Promise<number[]> - 768-dimensional vector
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const cleaned = prepareTextForEmbedding(text);
  if (cleaned === "") {
    logWarn("[Embeddings] Empty text after cleaning, returning empty array");
    return [];
  }

  try {
    const embedding = await generateEmbeddingViaAdapter(cleaned);

    // Validate dimensions if we got a result
    if (embedding.length === 0) {
      logWarn("[Embeddings] Adapter returned empty embedding");
      return [];
    }

    if (embedding.length !== 768) {
      logWarn(
        `[Embeddings] Unexpected dimensions: expected 768, got ${embedding.length}`,
      );
    }

    return embedding;
  } catch (error) {
    logError("[Embeddings] Failed to generate embedding:", error);
    return [];
  }
}

/**
 * Generate a single embedding with retry mechanism
 * @param text - Text to embed
 * @param maxRetries - Maximum retry attempts (default: 3)
 * @returns Promise<number[] | null> - Embedding or null if all retries failed
 */
async function generateEmbeddingWithRetry(
  text: string,
  maxRetries: number = 3,
): Promise<number[] | null> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await generateEmbedding(text);
    } catch (error) {
      logWarn(`Embedding attempt ${attempt}/${maxRetries} failed:`, {
        error: error instanceof Error ? error.message : String(error),
      });
      if (attempt < maxRetries) {
        // Exponential backoff: 1s, 2s, 4s
        const delay = Math.pow(2, attempt - 1) * 1000;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
  return null;
}

/**
 * Generate embeddings in batches for better performance
 * Uses retry mechanism with exponential backoff for failed items
 * @param texts - Array of texts to embed
 * @param batchSize - Number of texts to process in each batch (default: 5)
 * @returns Promise<(number[] | null)[]> - Array of embeddings (null for failed items)
 */
export async function generateBatchEmbeddings(
  texts: string[],
  batchSize: number = 5,
): Promise<(number[] | null)[]> {
  const embeddings: (number[] | null)[] = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    // Process each item with retry mechanism
    const batchPromises = batch.map((text) => generateEmbeddingWithRetry(text));

    const batchResults = await Promise.all(batchPromises);
    embeddings.push(...batchResults);

    // Add delay to avoid rate limiting
    if (i + batchSize < texts.length) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  return embeddings;
}

/**
 * Calculate cosine similarity between two vectors
 * @param vecA - First vector
 * @param vecB - Second vector
 * @returns number - Similarity score between 0 and 1
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) {
    throw new Error("Vectors must have the same dimensions");
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  normA = Math.sqrt(normA);
  normB = Math.sqrt(normB);

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dotProduct / (normA * normB);
}

/**
 * Prepare text for embedding by cleaning and normalizing
 * @param text - Raw text
 * @returns string - Cleaned text
 */
export function prepareTextForEmbedding(text: string): string {
  if (!text || typeof text !== "string") {
    return "";
  }

  const normalizedText = text.trim().replace(/\s+/g, " ");
  const withoutControlChars = Array.from(normalizedText)
    .filter((char) => {
      const code = char.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join("");

  return withoutControlChars.substring(0, 8000); // Limit length to avoid token limits
}

/**
 * Generate query hash for caching
 * @param query - Search query
 * @returns string - SHA-256 hash
 */
export function generateQueryHash(query: string): string {
  return createHash("sha256").update(query).digest("hex");
}

/**
 * Types for semantic search results
 */
export interface SemanticSearchResult {
  id: string;
  text: string;
  similarityScore: number;
  metadata?: Record<string, unknown>;
}

export interface ReviewSearchResult extends SemanticSearchResult {
  rating: number;
  reviewerName: string;
  reviewDate: string; // Changed from Date to string
}

export interface KnowledgeBaseSearchResult extends SemanticSearchResult {
  question: string;
  answer: string;
  category: string;
  usageCount: number;
}

export interface SemanticSearchOptions {
  limit?: number;
  threshold?: number;
  includeMetadata?: boolean;
}
