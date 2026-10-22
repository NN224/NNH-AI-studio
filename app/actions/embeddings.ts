// app/actions/embeddings.ts
"use server";

import { eq, and, gt, sql, isNull, isNotNull } from "drizzle-orm";
import { z } from "zod";
import {
  reviews,
  knowledgeBase,
  businessDna,
  semanticSearchCache,
} from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { assertFeature } from "@/lib/billing-gate";
import {
  generateEmbedding,
  generateBatchEmbeddings,
  prepareTextForEmbedding,
  generateQueryHash,
  type ReviewSearchResult,
  type KnowledgeBaseSearchResult,
} from "@/lib/ai/embeddings";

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
    const { db, user } = ctx;

    await assertFeature(user.id, "semanticSearch");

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
      prepareTextForEmbedding(review.comment ?? ""),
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
    const { db, user } = ctx;

    await assertFeature(user.id, "semanticSearch");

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
    const { db, user } = ctx;
    const { locationId, query, limit, threshold, useCache } = input;

    await assertFeature(user.id, "semanticSearch");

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
      text: row.text ?? "",
      similarityScore: Number(row.similarityScore),
      rating: row.rating,
      reviewerName: row.reviewerName ?? "",
      reviewDate: row.reviewDate?.toISOString() ?? "",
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
    const { db, user } = ctx;
    const { locationId, query, limit, threshold, useCache } = input;

    await assertFeature(user.id, "semanticSearch");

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
      category: row.category ?? "",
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
      reviews: reviewStats[0] ?? {
        total: 0,
        withEmbeddings: 0,
        withoutEmbeddings: 0,
      },
      knowledgeBase: kbStats[0] ?? {
        total: 0,
        withEmbeddings: 0,
        withoutEmbeddings: 0,
      },
      cache: cacheStats[0] ?? { total: 0, expired: 0, active: 0 },
    };
  },
);
