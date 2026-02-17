import { GoogleGenerativeAI } from "@google/generative-ai";
import { createHash } from "crypto";
import { generateEmbedding as generateEmbeddingViaAdapter } from "./adapter";
import { logError, logWarn } from "@/lib/logger";

// Initialize Gemini AI for multimodal features only (image analysis)
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "");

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

  return (
    text
      .trim()
      .replace(/\s+/g, " ") // Normalize whitespace
      // eslint-disable-next-line no-control-regex
      .replace(/[\x00-\x1F\x7F]/g, "") // Remove control characters only, keep Unicode (Arabic, etc.)
      .substring(0, 8000)
  ); // Limit length to avoid token limits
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

/**
 * Default options for semantic search
 */
export const DEFAULT_SEARCH_OPTIONS: Required<SemanticSearchOptions> = {
  limit: 10,
  threshold: 0.7,
  includeMetadata: true,
};

// =============================================================================
// MULTI-MODAL SEARCH (Phase 6)
// =============================================================================

/**
 * Analyze image and generate text description using Gemini Vision
 * This is used to create searchable text from images
 * @param imageUrl - URL of the image to analyze
 * @returns Promise<string> - Text description of the image
 */
export async function analyzeImageForSearch(imageUrl: string): Promise<{
  description: string;
  objects: string[];
  text: string[];
  sentiment: "positive" | "neutral" | "negative";
  businessRelevance: number;
}> {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });

    // Fetch image as base64
    const imageResponse = await fetch(imageUrl);
    const imageBuffer = await imageResponse.arrayBuffer();
    const base64Image = Buffer.from(imageBuffer).toString("base64");
    const mimeType = imageResponse.headers.get("content-type") ?? "image/jpeg";

    const result = await model.generateContent([
      {
        inlineData: {
          mimeType,
          data: base64Image,
        },
      },
      `Analyze this image for a business review/post context. Return JSON:
{
  "description": "Brief description of what's in the image",
  "objects": ["list", "of", "main", "objects"],
  "text": ["any", "text", "visible", "in", "image"],
  "sentiment": "positive|neutral|negative (based on image mood)",
  "businessRelevance": 0.0-1.0 (how relevant to business/product)
}`,
    ]);

    const text = result.response.text();
    const jsonMatch = text.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      return {
        description: "Image analysis unavailable",
        objects: [],
        text: [],
        sentiment: "neutral",
        businessRelevance: 0.5,
      };
    }

    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    logError("Error analyzing image:", error);
    return {
      description: "Image analysis failed",
      objects: [],
      text: [],
      sentiment: "neutral",
      businessRelevance: 0,
    };
  }
}

/**
 * Generate multimodal embedding by combining image analysis with text
 * @param imageUrl - URL of the image
 * @param contextText - Optional context text (e.g., review text)
 * @returns Promise<number[]> - Combined embedding vector
 */
export async function generateMultimodalEmbedding(
  imageUrl: string,
  contextText?: string,
): Promise<{
  embedding: number[];
  analysis: {
    description: string;
    objects: string[];
    sentiment: "positive" | "neutral" | "negative";
  };
}> {
  // Analyze image to get text representation
  const imageAnalysis = await analyzeImageForSearch(imageUrl);

  // Combine image description with context
  const combinedText = [
    imageAnalysis.description,
    imageAnalysis.objects.join(", "),
    imageAnalysis.text.join(" "),
    contextText ?? "",
  ]
    .filter((text) => text !== "")
    .join(". ");

  // Generate embedding from combined text
  const embedding = await generateEmbedding(
    prepareTextForEmbedding(combinedText),
  );

  return {
    embedding,
    analysis: {
      description: imageAnalysis.description,
      objects: imageAnalysis.objects,
      sentiment: imageAnalysis.sentiment,
    },
  };
}

/**
 * Search images by text query
 * Creates embedding for query and compares with stored image embeddings
 */
export interface ImageSearchResult {
  imageUrl: string;
  similarity: number;
  description: string;
  objects: string[];
  sentiment: "positive" | "neutral" | "negative";
  relatedReviewId?: string;
  relatedPostId?: string;
}

/**
 * Compare two images for similarity
 * Uses image analysis and embedding comparison
 */
export async function compareImages(
  imageUrl1: string,
  imageUrl2: string,
): Promise<{
  visualSimilarity: number;
  semanticSimilarity: number;
  sharedObjects: string[];
}> {
  const [analysis1, analysis2] = await Promise.all([
    generateMultimodalEmbedding(imageUrl1),
    generateMultimodalEmbedding(imageUrl2),
  ]);

  // Validate embeddings before comparison
  let semanticSimilarity = 0;
  if (
    analysis1.embedding.length > 0 &&
    analysis2.embedding.length > 0 &&
    analysis1.embedding.length === analysis2.embedding.length
  ) {
    semanticSimilarity = cosineSimilarity(
      analysis1.embedding,
      analysis2.embedding,
    );
  } else {
    logWarn(
      `[Embeddings] Cannot compare images: dimension mismatch (${analysis1.embedding.length} vs ${analysis2.embedding.length})`,
    );
  }

  // Find shared objects
  const objects1 = new Set(
    analysis1.analysis.objects.map((o) => o.toLowerCase()),
  );
  const sharedObjects = analysis2.analysis.objects.filter((o) =>
    objects1.has(o.toLowerCase()),
  );

  // Visual similarity based on object overlap
  const totalObjects = new Set([
    ...analysis1.analysis.objects,
    ...analysis2.analysis.objects,
  ]).size;
  const visualSimilarity =
    totalObjects > 0 ? sharedObjects.length / totalObjects : 0;

  return {
    visualSimilarity,
    semanticSimilarity,
    sharedObjects,
  };
}
