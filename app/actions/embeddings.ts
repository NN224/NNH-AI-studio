// app/actions/embeddings.ts
"use server";

import { eq, and, gt, sql, isNull, isNotNull, lt } from "drizzle-orm";
import { z } from "zod";
import {
  reviews,
  knowledgeBase,
  businessDna,
  semanticSearchCache,
} from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import {
  generateEmbedding,
  generateBatchEmbeddings,
  prepareTextForEmbedding,
  generateQueryHash,
  type ReviewSearchResult,
  type KnowledgeBaseSearchResult,
} from "@/lib/ai/embeddings";

// Helper type for raw SQL query results
type RawSQLResult = { rows: Record<string, unknown>[] };

// Exported result types for API route consumers
export type SemanticSearchActionResult = {
  results: ReviewSearchResult[] | KnowledgeBaseSearchResult[];
  fromCache: boolean;
};

export type GenerateEmbeddingsActionResult = {
  message?: string;
  processed?: number;
  failed?: number;
};

export type EmbeddingStatsResult = {
  reviews: {
    total: number;
    withEmbeddings: number;
    withoutEmbeddings: number;
  };
  knowledgeBase: {
    total: number;
    withEmbeddings: number;
    withoutEmbeddings: number;
  };
  cache: { total: number; expired: number; active: number };
};

/**
 * Generate embeddings for reviews that don't have them yet
 */
const generateReviewEmbeddingsSchema = z.object({
  locationId: z.string().uuid(),
  batchSize: z.number().min(1).max(10).default(5),
});

export const generateReviewEmbeddingsAction = createSafeAction(
  generateReviewEmbeddingsSchema,
  async (input, ctx) => {
    const { db } = ctx;

    // Verify user owns this location
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) {
      throw new Error("Unauthorized: You don't have access to this location");
    }

    // Find reviews without embeddings
    const reviewsWithoutEmbeddings = await db
      .select({
        id: reviews.id,
        comment: reviews.comment,
        rating: reviews.starRating,
        reviewerName: reviews.reviewerName,
        reviewDate: reviews.reviewDate,
      })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, input.locationId),
          isNull(reviews.embedding),
          isNotNull(reviews.comment),
        ),
      )
      .limit(input.batchSize);

    if (reviewsWithoutEmbeddings.length === 0) {
      return {
        message: "No reviews without embeddings found",
        processed: 0,
      };
    }

    // Prepare texts for embedding
    const texts = reviewsWithoutEmbeddings.map((review) =>
      prepareTextForEmbedding(review.comment || ""),
    );

    // Generate embeddings in batch (with retry mechanism)
    const embeddings = await generateBatchEmbeddings(texts, input.batchSize);

    // Update reviews with embeddings (skip failed ones - null values)
    let successCount = 0;
    const updatePromises = reviewsWithoutEmbeddings
      .map((review, index) => {
        const embedding = embeddings[index];
        if (embedding === null) {
          return null;
        }
        successCount++;
        return db
          .update(reviews)
          .set({
            embedding: embedding,
            embeddingUpdatedAt: new Date(),
          })
          .where(eq(reviews.id, review.id));
      })
      .filter(Boolean);

    await Promise.all(updatePromises);

    const failedCount = reviewsWithoutEmbeddings.length - successCount;
    return {
      message:
        failedCount > 0
          ? `Generated embeddings for ${successCount} reviews (${failedCount} failed)`
          : `Generated embeddings for ${successCount} reviews`,
      processed: successCount,
      failed: failedCount,
    };
  },
);

/**
 * Generate embeddings for knowledge base entries that don't have them
 */
const generateKnowledgeBaseEmbeddingsSchema = z.object({
  locationId: z.string().uuid(),
  batchSize: z.number().min(1).max(10).default(5),
});

export const generateKnowledgeBaseEmbeddingsAction = createSafeAction(
  generateKnowledgeBaseEmbeddingsSchema,
  async (input, ctx) => {
    const { db } = ctx;

    // Verify user owns this location
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) {
      throw new Error("Unauthorized: You don't have access to this location");
    }

    // Find knowledge base entries without embeddings
    const kbWithoutEmbeddings = await db
      .select({
        id: knowledgeBase.id,
        question: knowledgeBase.question,
        answer: knowledgeBase.answer,
        category: knowledgeBase.category,
        usageCount: knowledgeBase.usageCount,
      })
      .from(knowledgeBase)
      .innerJoin(businessDna, eq(knowledgeBase.dnaId, businessDna.id))
      .where(
        and(
          eq(businessDna.locationId, input.locationId),
          isNull(knowledgeBase.embedding),
          isNotNull(knowledgeBase.question),
        ),
      )
      .limit(input.batchSize);

    if (kbWithoutEmbeddings.length === 0) {
      return {
        message: "No knowledge base entries without embeddings found",
        processed: 0,
      };
    }

    // Prepare texts for embedding (combine question and answer)
    const texts = kbWithoutEmbeddings.map((kb) =>
      prepareTextForEmbedding(`${kb.question} ${kb.answer}`),
    );

    // Generate embeddings in batch (with retry mechanism)
    const embeddings = await generateBatchEmbeddings(texts, input.batchSize);

    // Update knowledge base entries with embeddings (skip failed ones - null values)
    let successCount = 0;
    const updatePromises = kbWithoutEmbeddings
      .map((kb, index) => {
        const embedding = embeddings[index];
        if (embedding === null) {
          return null;
        }
        successCount++;
        return db
          .update(knowledgeBase)
          .set({
            embedding: embedding,
            embeddingUpdatedAt: new Date(),
          })
          .where(eq(knowledgeBase.id, kb.id));
      })
      .filter(Boolean);

    await Promise.all(updatePromises);

    const failedCount = kbWithoutEmbeddings.length - successCount;
    return {
      message:
        failedCount > 0
          ? `Generated embeddings for ${successCount} knowledge base entries (${failedCount} failed)`
          : `Generated embeddings for ${successCount} knowledge base entries`,
      processed: successCount,
      failed: failedCount,
    };
  },
);

/**
 * Semantic search for reviews
 */
const semanticSearchReviewsSchema = z.object({
  locationId: z.string().uuid(),
  query: z.string().min(1).max(1000),
  limit: z.number().min(1).max(50).default(10),
  threshold: z.number().min(0).max(1).default(0.7),
  useCache: z.boolean().default(true),
});

export const semanticSearchReviewsAction = createSafeAction(
  semanticSearchReviewsSchema,
  async (input, ctx) => {
    const { db } = ctx;
    const { locationId, query, limit, threshold, useCache } = input;

    // Verify user owns this location
    const isOwner = await ctx.helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Unauthorized: You don't have access to this location");
    }

    // Generate query hash for caching
    const queryHash = generateQueryHash(query);

    // Check cache first (if enabled)
    if (useCache) {
      const cachedResult = await db
        .select()
        .from(semanticSearchCache)
        .where(
          and(
            eq(semanticSearchCache.locationId, locationId),
            eq(semanticSearchCache.queryHash, queryHash),
            gt(semanticSearchCache.expiresAt, new Date()),
          ),
        )
        .limit(1);

      if (cachedResult.length > 0) {
        return {
          results: cachedResult[0].results as ReviewSearchResult[],
          fromCache: true,
        };
      }
    }

    // Generate embedding for query
    const queryEmbedding = await generateEmbedding(
      prepareTextForEmbedding(query),
    );

    // Format embedding as PostgreSQL vector literal using sql.raw to prevent parameterization
    const embeddingVector = sql.raw(`'[${queryEmbedding.join(",")}]'::vector`);

    // Perform semantic search using PostgreSQL vector similarity
    // Security: embeddingVector is from sql.raw() with AI-generated numeric array, not user input
    const searchResults = await db
      .select({
        id: reviews.id,
        text: reviews.comment,
        rating: reviews.starRating,
        reviewerName: reviews.reviewerName,
        reviewDate: reviews.reviewDate,
        similarityScore: sql`1 - (${reviews.embedding} <=> ${embeddingVector})`,
      })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, locationId),
          isNotNull(reviews.embedding),
          sql`1 - (${reviews.embedding} <=> ${embeddingVector}) >= ${threshold}`,
        ),
      )
      .orderBy(sql`1 - (${reviews.embedding} <=> ${embeddingVector}) DESC`)
      .limit(limit);

    const results: ReviewSearchResult[] = searchResults.map((row) => ({
      id: row.id,
      text: row.text || "",
      similarityScore: Number(row.similarityScore),
      rating: row.rating,
      reviewerName: row.reviewerName || "",
      reviewDate: row.reviewDate?.toISOString() || "",
    }));

    // Cache the results (if enabled) - wrapped in try-catch to not break search
    if (useCache && results.length > 0) {
      try {
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 1); // Cache for 1 hour

        await db
          .insert(semanticSearchCache)
          .values({
            locationId,
            queryHash,
            queryText: query,
            results: results,
            expiresAt,
          })
          .onConflictDoUpdate({
            target: [
              semanticSearchCache.locationId,
              semanticSearchCache.queryHash,
            ],
            set: {
              queryText: query,
              results: results,
              expiresAt,
            },
          });
      } catch {
        // Don't fail - caching is not critical
      }
    }

    return {
      results,
      fromCache: false,
    };
  },
);

/**
 * Semantic search for knowledge base
 */
const semanticSearchKnowledgeBaseSchema = z.object({
  locationId: z.string().uuid(),
  query: z.string().min(1).max(1000),
  limit: z.number().min(1).max(50).default(10),
  threshold: z.number().min(0).max(1).default(0.7),
  useCache: z.boolean().default(true),
});

export const semanticSearchKnowledgeBaseAction = createSafeAction(
  semanticSearchKnowledgeBaseSchema,
  async (input, ctx) => {
    const { db } = ctx;
    const { locationId, query, limit, threshold, useCache } = input;

    // Verify user owns this location
    const isOwner = await ctx.helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Unauthorized: You don't have access to this location");
    }

    // Generate query hash for caching
    const queryHash = generateQueryHash(query);

    // Check cache first (if enabled)
    if (useCache) {
      const cachedResult = await db
        .select()
        .from(semanticSearchCache)
        .where(
          and(
            eq(semanticSearchCache.locationId, locationId),
            eq(semanticSearchCache.queryHash, queryHash),
            gt(semanticSearchCache.expiresAt, new Date()),
          ),
        )
        .limit(1);

      if (cachedResult.length > 0) {
        return {
          results: cachedResult[0].results as KnowledgeBaseSearchResult[],
          fromCache: true,
        };
      }
    }

    // Generate embedding for query
    const queryEmbedding = await generateEmbedding(
      prepareTextForEmbedding(query),
    );

    // Format embedding as PostgreSQL vector literal using sql.raw to prevent parameterization
    const embeddingVector = sql.raw(`'[${queryEmbedding.join(",")}]'::vector`);

    // Perform semantic search using PostgreSQL vector similarity
    // Security: embeddingVector is from sql.raw() with AI-generated numeric array, not user input
    const searchResults = await db
      .select({
        id: knowledgeBase.id,
        question: knowledgeBase.question,
        answer: knowledgeBase.answer,
        category: knowledgeBase.category,
        usageCount: knowledgeBase.usageCount,
        similarityScore: sql`1 - (${knowledgeBase.embedding} <=> ${embeddingVector})`,
      })
      .from(knowledgeBase)
      .innerJoin(businessDna, eq(knowledgeBase.dnaId, businessDna.id))
      .where(
        and(
          eq(businessDna.locationId, locationId),
          isNotNull(knowledgeBase.embedding),
          sql`1 - (${knowledgeBase.embedding} <=> ${embeddingVector}) >= ${threshold}`,
        ),
      )
      .orderBy(
        sql`1 - (${knowledgeBase.embedding} <=> ${embeddingVector}) DESC`,
      )
      .limit(limit);

    const results: KnowledgeBaseSearchResult[] = searchResults.map((row) => ({
      id: row.id,
      text: `${row.question} ${row.answer}`,
      similarityScore: Number(row.similarityScore),
      question: row.question,
      answer: row.answer,
      category: row.category || "",
      usageCount: row.usageCount,
    }));

    // Cache the results (if enabled) - wrapped in try-catch to not break search
    if (useCache && results.length > 0) {
      try {
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 1); // Cache for 1 hour

        await db
          .insert(semanticSearchCache)
          .values({
            locationId,
            queryHash,
            queryText: query,
            results: results,
            expiresAt,
          })
          .onConflictDoUpdate({
            target: [
              semanticSearchCache.locationId,
              semanticSearchCache.queryHash,
            ],
            set: {
              queryText: query,
              results: results,
              expiresAt,
            },
          });
      } catch {
        // Don't fail - caching is not critical
      }
    }

    return {
      results,
      fromCache: false,
    };
  },
);

/**
 * Clean up expired search cache entries
 */
const cleanupSearchCacheSchema = z.object({});

export const cleanupSearchCacheAction = createSafeAction(
  cleanupSearchCacheSchema,
  async (input, ctx) => {
    const { db } = ctx;

    const _deletedResult = await db
      .delete(semanticSearchCache)
      .where(lt(semanticSearchCache.expiresAt, new Date()));

    return {
      message: `Cleaned up cache entries`,
      deletedCount: 0, // TODO: Fix rowCount issue
    };
  },
);

/**
 * Get embedding statistics for a location
 */
const getEmbeddingStatsSchema = z.object({
  locationId: z.string().uuid(),
});

export const getEmbeddingStatsAction = createSafeAction(
  getEmbeddingStatsSchema,
  async (input, ctx) => {
    const { db } = ctx;
    const { locationId } = input;

    // Verify user owns this location
    const isOwner = await ctx.helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Unauthorized: You don't have access to this location");
    }

    // Get review embedding stats (only count reviews WITH comments - rating-only reviews can't have embeddings)
    const reviewStats = await db
      .select({
        total:
          sql<number>`count(*) filter (where ${reviews.comment} is not null)`.mapWith(
            Number,
          ),
        withEmbeddings:
          sql<number>`count(${reviews.embedding}) filter (where ${reviews.comment} is not null)`.mapWith(
            Number,
          ),
        withoutEmbeddings:
          sql<number>`count(*) filter (where ${reviews.comment} is not null and ${reviews.embedding} is null)`.mapWith(
            Number,
          ),
      })
      .from(reviews)
      .where(eq(reviews.locationId, locationId));

    // Get knowledge base embedding stats
    const kbStats = await db
      .select({
        total: sql<number>`count(*)`.mapWith(Number),
        withEmbeddings: sql<number>`count(${knowledgeBase.embedding})`.mapWith(
          Number,
        ),
        withoutEmbeddings:
          sql<number>`count(*) - count(${knowledgeBase.embedding})`.mapWith(
            Number,
          ),
      })
      .from(knowledgeBase)
      .innerJoin(businessDna, eq(knowledgeBase.dnaId, businessDna.id))
      .where(eq(businessDna.locationId, locationId));

    // Get cache stats
    const cacheStats = await db
      .select({
        total: sql<number>`count(*)`.mapWith(Number),
        expired:
          sql<number>`count(*) filter (where ${semanticSearchCache.expiresAt} < NOW())`.mapWith(
            Number,
          ),
        active:
          sql<number>`count(*) filter (where ${semanticSearchCache.expiresAt} >= NOW())`.mapWith(
            Number,
          ),
      })
      .from(semanticSearchCache)
      .where(eq(semanticSearchCache.locationId, locationId));

    // Return data directly - createSafeAction wraps it in { success, data }
    return {
      reviews: reviewStats[0] || {
        total: 0,
        withEmbeddings: 0,
        withoutEmbeddings: 0,
      },
      knowledgeBase: kbStats[0] || {
        total: 0,
        withEmbeddings: 0,
        withoutEmbeddings: 0,
      },
      cache: cacheStats[0] || { total: 0, expired: 0, active: 0 },
    };
  },
);

// ============================================================================
// Hybrid Search Actions (Full-Text + Semantic)
// ============================================================================

/**
 * Hybrid search for reviews - combines full-text and semantic search
 * Uses RRF (Reciprocal Rank Fusion) for optimal ranking
 */
const hybridSearchReviewsSchema = z.object({
  locationId: z.string().uuid(),
  query: z.string().min(1).max(1000),
  limit: z.number().min(1).max(50).default(10),
  fullTextWeight: z.number().min(0).max(2).default(1.0),
  semanticWeight: z.number().min(0).max(2).default(1.0),
  useCache: z.boolean().default(true),
});

export interface HybridReviewResult {
  id: string;
  reviewerName: string;
  comment: string;
  starRating: number;
  reviewDate: string;
  isReplied: boolean;
  score: number;
}

export const hybridSearchReviewsAction = createSafeAction(
  hybridSearchReviewsSchema,
  async (input, ctx) => {
    const { db } = ctx;
    const {
      locationId,
      query,
      limit,
      fullTextWeight,
      semanticWeight,
      useCache,
    } = input;

    // Verify user owns this location
    const isOwner = await ctx.helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Unauthorized: You don't have access to this location");
    }

    // Generate query hash for caching (include weights in hash)
    const cacheKey = `hybrid:${query}:${fullTextWeight}:${semanticWeight}`;
    const queryHash = generateQueryHash(cacheKey);

    // Check cache first (if enabled)
    if (useCache) {
      const cachedResult = await db
        .select()
        .from(semanticSearchCache)
        .where(
          and(
            eq(semanticSearchCache.locationId, locationId),
            eq(semanticSearchCache.queryHash, queryHash),
            gt(semanticSearchCache.expiresAt, new Date()),
          ),
        )
        .limit(1);

      if (cachedResult.length > 0) {
        return {
          results: cachedResult[0].results as HybridReviewResult[],
          fromCache: true,
          searchType: "hybrid",
        };
      }
    }

    // Generate embedding for query
    const queryEmbedding = await generateEmbedding(
      prepareTextForEmbedding(query),
    );

    // Format embedding as PostgreSQL vector literal
    const embeddingLiteral = `[${queryEmbedding.join(",")}]`;

    // Call the hybrid_search_reviews database function
    const searchResults = (await db.execute(
      sql`SELECT * FROM hybrid_search_reviews(
        ${query}::TEXT,
        ${embeddingLiteral}::vector(768),
        ${locationId}::UUID,
        ${limit}::INT,
        ${fullTextWeight}::FLOAT,
        ${semanticWeight}::FLOAT
      )`,
    )) as unknown as RawSQLResult;

    const results: HybridReviewResult[] = (searchResults.rows || []).map(
      (row) => ({
        id: String(row.id),
        reviewerName: String(row.reviewer_name || ""),
        comment: String(row.comment || ""),
        starRating: Number(row.star_rating),
        reviewDate: row.review_date
          ? new Date(String(row.review_date)).toISOString()
          : "",
        isReplied: Boolean(row.is_replied),
        score: Number(row.score),
      }),
    );

    // Cache the results
    if (useCache && results.length > 0) {
      try {
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 1);

        await db
          .insert(semanticSearchCache)
          .values({
            locationId,
            queryHash,
            queryText: query,
            results: results,
            expiresAt,
          })
          .onConflictDoUpdate({
            target: [
              semanticSearchCache.locationId,
              semanticSearchCache.queryHash,
            ],
            set: {
              queryText: query,
              results: results,
              expiresAt,
            },
          });
      } catch {
        // Don't fail - caching is not critical
      }
    }

    return {
      results,
      fromCache: false,
      searchType: "hybrid",
    };
  },
);

/**
 * Hybrid search for knowledge base
 */
const hybridSearchKnowledgeBaseSchema = z.object({
  locationId: z.string().uuid(),
  query: z.string().min(1).max(1000),
  limit: z.number().min(1).max(20).default(5),
  fullTextWeight: z.number().min(0).max(2).default(1.0),
  semanticWeight: z.number().min(0).max(2).default(1.0),
});

export interface HybridKBResult {
  id: string;
  question: string;
  answer: string;
  category: string;
  confidenceScore: number;
  score: number;
}

export const hybridSearchKnowledgeBaseAction = createSafeAction(
  hybridSearchKnowledgeBaseSchema,
  async (input, ctx) => {
    const { db } = ctx;
    const { locationId, query, limit, fullTextWeight, semanticWeight } = input;

    // Verify user owns this location
    const isOwner = await ctx.helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Unauthorized: You don't have access to this location");
    }

    // Get the DNA ID for this location
    const dnaResult = await db
      .select({ id: businessDna.id })
      .from(businessDna)
      .where(eq(businessDna.locationId, locationId))
      .limit(1);

    if (dnaResult.length === 0) {
      return {
        results: [],
        error: "No Business DNA found for this location",
      };
    }

    const dnaId = dnaResult[0].id;

    // Generate embedding for query
    const queryEmbedding = await generateEmbedding(
      prepareTextForEmbedding(query),
    );

    // Format embedding as PostgreSQL vector literal
    const embeddingLiteral = `[${queryEmbedding.join(",")}]`;

    // Call the hybrid_search_knowledge_base database function
    const searchResults = (await db.execute(
      sql`SELECT * FROM hybrid_search_knowledge_base(
        ${query}::TEXT,
        ${embeddingLiteral}::vector(768),
        ${dnaId}::UUID,
        ${limit}::INT,
        ${fullTextWeight}::FLOAT,
        ${semanticWeight}::FLOAT
      )`,
    )) as unknown as RawSQLResult;

    const results: HybridKBResult[] = (searchResults.rows || []).map(
      (row: Record<string, unknown>) => ({
        id: String(row.id),
        question: String(row.question || ""),
        answer: String(row.answer || ""),
        category: String(row.category || ""),
        confidenceScore: Number(row.confidence_score),
        score: Number(row.score),
      }),
    );

    return {
      results,
      searchType: "hybrid",
    };
  },
);

/**
 * Keyword-only search for reviews (fallback when no embeddings)
 */
const keywordSearchReviewsSchema = z.object({
  locationId: z.string().uuid(),
  query: z.string().min(1).max(500),
  limit: z.number().min(1).max(50).default(10),
});

export const keywordSearchReviewsAction = createSafeAction(
  keywordSearchReviewsSchema,
  async (input, ctx) => {
    const { db } = ctx;
    const { locationId, query, limit } = input;

    // Verify user owns this location
    const isOwner = await ctx.helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Unauthorized: You don't have access to this location");
    }

    // Call the keyword_search_reviews database function
    const searchResults = (await db.execute(
      sql`SELECT * FROM keyword_search_reviews(
        ${query}::TEXT,
        ${locationId}::UUID,
        ${limit}::INT
      )`,
    )) as unknown as RawSQLResult;

    const results = (searchResults.rows || []).map(
      (row: Record<string, unknown>) => ({
        id: String(row.id),
        reviewerName: String(row.reviewer_name || ""),
        comment: String(row.comment || ""),
        starRating: Number(row.star_rating),
        reviewDate: row.review_date
          ? new Date(String(row.review_date)).toISOString()
          : "",
        isReplied: Boolean(row.is_replied),
        rank: Number(row.rank),
      }),
    );

    return {
      results,
      searchType: "keyword",
    };
  },
);

// ============================================================================
// Duplicate Detection Actions
// ============================================================================

/**
 * Find reviews similar to a specific review
 */
const findSimilarReviewsSchema = z.object({
  reviewId: z.string().uuid(),
  threshold: z.number().min(0.5).max(1).default(0.85),
  limit: z.number().min(1).max(50).default(10),
});

export const findSimilarReviewsAction = createSafeAction(
  findSimilarReviewsSchema,
  async (input, ctx) => {
    const { db } = ctx;
    const { reviewId, threshold, limit } = input;

    const results = (await db.execute(
      sql`SELECT * FROM find_similar_reviews(
        ${reviewId}::UUID,
        ${threshold}::FLOAT,
        ${limit}::INT
      )`,
    )) as unknown as RawSQLResult;

    return {
      similarReviews: (results.rows || []).map(
        (row: Record<string, unknown>) => ({
          id: String(row.id),
          reviewerName: String(row.reviewer_name || ""),
          comment: String(row.comment || ""),
          starRating: Number(row.star_rating),
          reviewDate: row.review_date
            ? new Date(String(row.review_date)).toISOString()
            : "",
          similarity: Number(row.similarity),
        }),
      ),
    };
  },
);

/**
 * Find all duplicate review pairs in a location
 */
const findDuplicateReviewsSchema = z.object({
  locationId: z.string().uuid(),
  threshold: z.number().min(0.7).max(1).default(0.9),
  limit: z.number().min(1).max(100).default(50),
});

export const findDuplicateReviewsAction = createSafeAction(
  findDuplicateReviewsSchema,
  async (input, ctx) => {
    const { db } = ctx;
    const { locationId, threshold, limit } = input;

    // Verify user owns this location
    const isOwner = await ctx.helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Unauthorized: You don't have access to this location");
    }

    const results = (await db.execute(
      sql`SELECT * FROM find_duplicate_reviews(
        ${locationId}::UUID,
        ${threshold}::FLOAT,
        ${limit}::INT
      )`,
    )) as unknown as RawSQLResult;

    return {
      duplicatePairs: (results.rows || []).map(
        (row: Record<string, unknown>) => ({
          review1: {
            id: String(row.review1_id),
            text: String(row.review1_text || ""),
            date: row.review1_date
              ? new Date(String(row.review1_date)).toISOString()
              : "",
          },
          review2: {
            id: String(row.review2_id),
            text: String(row.review2_text || ""),
            date: row.review2_date
              ? new Date(String(row.review2_date)).toISOString()
              : "",
          },
          similarity: Number(row.similarity),
        }),
      ),
    };
  },
);

/**
 * Find similar/duplicate knowledge base entries
 */
const findSimilarKBEntriesSchema = z.object({
  locationId: z.string().uuid(),
  threshold: z.number().min(0.5).max(1).default(0.85),
  limit: z.number().min(1).max(50).default(20),
});

export const findSimilarKBEntriesAction = createSafeAction(
  findSimilarKBEntriesSchema,
  async (input, ctx) => {
    const { db } = ctx;
    const { locationId, threshold, limit } = input;

    // Verify user owns this location
    const isOwner = await ctx.helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Unauthorized: You don't have access to this location");
    }

    // Get DNA ID first
    const dnaResult = await db
      .select({ id: businessDna.id })
      .from(businessDna)
      .where(eq(businessDna.locationId, locationId))
      .limit(1);

    if (dnaResult.length === 0) {
      return { similarPairs: [], error: "No Business DNA found" };
    }

    const dnaId = dnaResult[0].id;

    const results = (await db.execute(
      sql`SELECT * FROM find_similar_kb_entries(
        ${dnaId}::UUID,
        ${threshold}::FLOAT,
        ${limit}::INT
      )`,
    )) as unknown as RawSQLResult;

    return {
      similarPairs: (results.rows || []).map(
        (row: Record<string, unknown>) => ({
          kb1: {
            id: String(row.kb1_id),
            question: String(row.kb1_question || ""),
          },
          kb2: {
            id: String(row.kb2_id),
            question: String(row.kb2_question || ""),
          },
          similarity: Number(row.similarity),
        }),
      ),
    };
  },
);

/**
 * Cluster reviews by topic similarity
 */
const clusterReviewsSchema = z.object({
  locationId: z.string().uuid(),
  threshold: z.number().min(0.5).max(1).default(0.75),
  minClusterSize: z.number().min(2).max(10).default(2),
});

export interface ReviewCluster {
  clusterId: number;
  topic: string;
  reviews: {
    id: string;
    text: string;
    starRating: number;
    similarity: number;
  }[];
}

export const clusterReviewsAction = createSafeAction(
  clusterReviewsSchema,
  async (input, ctx) => {
    const { db } = ctx;
    const { locationId, threshold, minClusterSize } = input;

    // Verify user owns this location
    const isOwner = await ctx.helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Unauthorized: You don't have access to this location");
    }

    const results = (await db.execute(
      sql`SELECT * FROM cluster_reviews_by_topic(
        ${locationId}::UUID,
        ${threshold}::FLOAT,
        ${minClusterSize}::INT
      )`,
    )) as unknown as RawSQLResult;

    // Group results by cluster
    const clusterMap = new Map<number, ReviewCluster>();

    for (const row of (results.rows || []) as Record<string, unknown>[]) {
      const clusterId = Number(row.cluster_id);

      if (!clusterMap.has(clusterId)) {
        clusterMap.set(clusterId, {
          clusterId,
          topic: String(row.cluster_topic || "").substring(0, 100),
          reviews: [],
        });
      }

      clusterMap.get(clusterId)!.reviews.push({
        id: String(row.review_id),
        text: String(row.review_text || ""),
        starRating: Number(row.star_rating),
        similarity: Number(row.similarity_to_center),
      });
    }

    return {
      clusters: Array.from(clusterMap.values()),
      totalClusters: clusterMap.size,
    };
  },
);
