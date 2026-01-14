// lib/inngest/functions/embedding-processor.ts
// ============================================================================
// Auto-Embedding Processor
// ============================================================================
// Scheduled job that processes pending embeddings across all tables
// Runs every 15 minutes to keep embeddings up-to-date
// ============================================================================

import { eq, isNull, isNotNull, and, sql } from "drizzle-orm";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import {
  reviews,
  knowledgeBase,
  learnedPatterns,
  reviewPatterns,
  businessMemory,
} from "@/lib/db/schema";
import {
  generateEmbedding,
  generateBatchEmbeddings,
} from "@/lib/ai/embeddings";

// ============================================================================
// Types
// ============================================================================

interface EmbeddingResult {
  table: string;
  processed: number;
  failed: number;
  skipped: number;
}

// ============================================================================
// Scheduled Embedding Processor
// ============================================================================

/**
 * Embedding Processor Scheduler
 * Runs every 15 minutes to process pending embeddings
 */
export const embeddingProcessorScheduler = inngest.createFunction(
  {
    id: "embedding-processor-scheduler",
    name: "Embedding Processor Scheduler",
    retries: 2,
  },
  { cron: "*/15 * * * *" }, // Every 15 minutes
  async ({ step, logger }) => {
    logger.info("🔄 [Embedding Processor] Starting scheduled run");

    // Fan out to process each table
    const tables = [
      "reviews",
      "knowledge_base",
      "learned_patterns",
      "review_patterns",
      "business_memory",
    ];

    // Send events for each table processing
    await step.sendEvent(
      "fan-out-embedding-processing",
      tables.map((table) => ({
        name: "app/embeddings.process_table" as const,
        data: { table },
      })),
    );

    logger.info(
      `📤 [Embedding Processor] Fanned out to ${tables.length} tables`,
    );

    return { tablesQueued: tables.length };
  },
);

/**
 * Process Embeddings for a Single Table
 * Handles batch embedding generation with rate limiting
 */
export const processTableEmbeddings = inngest.createFunction(
  {
    id: "process-table-embeddings",
    name: "Process Table Embeddings",
    retries: 3,
    concurrency: [
      {
        limit: 2, // Max 2 concurrent table processors
        key: "event.data.table",
      },
    ],
  },
  { event: "app/embeddings.process_table" },
  async ({ event, step, logger }) => {
    const { table } = event.data;
    const startTime = Date.now();
    const BATCH_SIZE = 20;

    logger.info(`🔄 [Embedding Processor] Processing table: ${table}`);

    const result = await step.run(`process-${table}-embeddings`, async () => {
      let processed = 0;
      let failed = 0;
      let skipped = 0;

      try {
        switch (table) {
          case "reviews": {
            // Get reviews without embeddings
            const pendingReviews = await db
              .select({
                id: reviews.id,
                comment: reviews.comment,
                reviewerName: reviews.reviewerName,
                starRating: reviews.starRating,
              })
              .from(reviews)
              .where(
                and(
                  isNull(reviews.embedding),
                  isNotNull(reviews.comment),
                  sql`length(${reviews.comment}) >= 3`,
                ),
              )
              .limit(BATCH_SIZE);

            if (pendingReviews.length === 0) {
              return { table, processed: 0, failed: 0, skipped: 0 };
            }

            // Prepare texts for batch embedding
            const textsToEmbed = pendingReviews.map(
              (r) =>
                `${r.starRating}-star review from ${r.reviewerName}: ${r.comment}`,
            );

            // Generate embeddings in batch
            const embeddings = await generateBatchEmbeddings(textsToEmbed);

            // Update each review
            for (let i = 0; i < pendingReviews.length; i++) {
              const review = pendingReviews[i];
              const embedding = embeddings[i];

              if (embedding && embedding.length > 0) {
                try {
                  await db
                    .update(reviews)
                    .set({
                      embedding,
                      embeddingUpdatedAt: new Date(),
                    })
                    .where(eq(reviews.id, review.id));
                  processed++;
                } catch (error) {
                  logger.error(`Failed to update review ${review.id}:`, {
                    error,
                  });
                  failed++;
                }
              } else {
                skipped++;
              }
            }
            break;
          }

          case "knowledge_base": {
            // Get KB entries without embeddings
            const pendingKB = await db
              .select({
                id: knowledgeBase.id,
                question: knowledgeBase.question,
                answer: knowledgeBase.answer,
              })
              .from(knowledgeBase)
              .where(isNull(knowledgeBase.embedding))
              .limit(BATCH_SIZE);

            if (pendingKB.length === 0) {
              return { table, processed: 0, failed: 0, skipped: 0 };
            }

            const textsToEmbed = pendingKB.map(
              (kb) => `${kb.question} ${kb.answer}`,
            );

            const embeddings = await generateBatchEmbeddings(textsToEmbed);

            for (let i = 0; i < pendingKB.length; i++) {
              const kb = pendingKB[i];
              const embedding = embeddings[i];

              if (embedding && embedding.length > 0) {
                try {
                  await db
                    .update(knowledgeBase)
                    .set({
                      embedding,
                      embeddingUpdatedAt: new Date(),
                    })
                    .where(eq(knowledgeBase.id, kb.id));
                  processed++;
                } catch (error) {
                  logger.error(`Failed to update KB ${kb.id}:`, { error });
                  failed++;
                }
              } else {
                skipped++;
              }
            }
            break;
          }

          case "learned_patterns": {
            // Get patterns without embeddings
            const pendingPatterns = await db
              .select({
                id: learnedPatterns.id,
                questionPattern: learnedPatterns.questionPattern,
                goodAnswer: learnedPatterns.goodAnswer,
              })
              .from(learnedPatterns)
              .where(isNull(learnedPatterns.questionEmbedding))
              .limit(BATCH_SIZE);

            if (pendingPatterns.length === 0) {
              return { table, processed: 0, failed: 0, skipped: 0 };
            }

            const textsToEmbed = pendingPatterns.map(
              (p) => `${p.questionPattern} ${p.goodAnswer}`,
            );

            const embeddings = await generateBatchEmbeddings(textsToEmbed);

            for (let i = 0; i < pendingPatterns.length; i++) {
              const pattern = pendingPatterns[i];
              const embedding = embeddings[i];

              if (embedding && embedding.length > 0) {
                try {
                  await db
                    .update(learnedPatterns)
                    .set({
                      questionEmbedding: embedding,
                    })
                    .where(eq(learnedPatterns.id, pattern.id));
                  processed++;
                } catch (error) {
                  logger.error(`Failed to update pattern ${pattern.id}:`, {
                    error,
                  });
                  failed++;
                }
              } else {
                skipped++;
              }
            }
            break;
          }

          case "review_patterns": {
            // Get review patterns without embeddings
            const pendingReviewPatterns = await db
              .select({
                id: reviewPatterns.id,
                topic: reviewPatterns.topic,
                patternType: reviewPatterns.patternType,
              })
              .from(reviewPatterns)
              .where(isNull(reviewPatterns.embedding))
              .limit(BATCH_SIZE);

            if (pendingReviewPatterns.length === 0) {
              return { table, processed: 0, failed: 0, skipped: 0 };
            }

            const textsToEmbed = pendingReviewPatterns.map(
              (p) => `${p.patternType}: ${p.topic}`,
            );

            const embeddings = await generateBatchEmbeddings(textsToEmbed);

            for (let i = 0; i < pendingReviewPatterns.length; i++) {
              const pattern = pendingReviewPatterns[i];
              const embedding = embeddings[i];

              if (embedding && embedding.length > 0) {
                try {
                  await db
                    .update(reviewPatterns)
                    .set({
                      embedding,
                    })
                    .where(eq(reviewPatterns.id, pattern.id));
                  processed++;
                } catch (error) {
                  logger.error(
                    `Failed to update review pattern ${pattern.id}:`,
                    { error },
                  );
                  failed++;
                }
              } else {
                skipped++;
              }
            }
            break;
          }

          case "business_memory": {
            // Get business memory without embeddings
            const pendingMemory = await db
              .select({
                id: businessMemory.id,
                key: businessMemory.key,
                value: businessMemory.value,
                memoryType: businessMemory.memoryType,
              })
              .from(businessMemory)
              .where(isNull(businessMemory.embedding))
              .limit(BATCH_SIZE);

            if (pendingMemory.length === 0) {
              return { table, processed: 0, failed: 0, skipped: 0 };
            }

            const textsToEmbed = pendingMemory.map(
              (m) => `${m.memoryType} - ${m.key}: ${JSON.stringify(m.value)}`,
            );

            const embeddings = await generateBatchEmbeddings(textsToEmbed);

            for (let i = 0; i < pendingMemory.length; i++) {
              const memory = pendingMemory[i];
              const embedding = embeddings[i];

              if (embedding && embedding.length > 0) {
                try {
                  await db
                    .update(businessMemory)
                    .set({
                      embedding,
                    })
                    .where(eq(businessMemory.id, memory.id));
                  processed++;
                } catch (error) {
                  logger.error(`Failed to update memory ${memory.id}:`, {
                    error,
                  });
                  failed++;
                }
              } else {
                skipped++;
              }
            }
            break;
          }
        }
      } catch (error) {
        // Check for rate limit
        const isRateLimit =
          error instanceof Error &&
          (error.message.includes("429") || error.message.includes("rate"));

        if (isRateLimit) {
          logger.warn(`⚠️ Rate limit hit for ${table}, will retry`);
          throw error; // Let Inngest retry
        }

        logger.error(`❌ Error processing ${table}:`, { error });
        failed++;
      }

      return { table, processed, failed, skipped };
    });

    const duration = Date.now() - startTime;

    logger.info(`✅ [Embedding Processor] Completed ${table}`, {
      ...result,
      duration: `${duration}ms`,
    });

    return result;
  },
);

/**
 * Manual Trigger for Embedding Processing
 * Can be called from admin dashboard or API
 */
export const triggerEmbeddingProcessing = inngest.createFunction(
  {
    id: "trigger-embedding-processing",
    name: "Trigger Embedding Processing",
  },
  { event: "app/embeddings.trigger" },
  async ({ event, step, logger }) => {
    const { table } = event.data;

    logger.info(
      `🔄 [Embedding Processor] Manual trigger for: ${table || "all"}`,
    );

    if (table) {
      // Process single table
      await step.sendEvent("process-single-table", {
        name: "app/embeddings.process_table",
        data: { table },
      });
    } else {
      // Process all tables
      const tables = [
        "reviews",
        "knowledge_base",
        "learned_patterns",
        "review_patterns",
        "business_memory",
      ];

      await step.sendEvent(
        "process-all-tables",
        tables.map((t) => ({
          name: "app/embeddings.process_table" as const,
          data: { table: t },
        })),
      );
    }

    return { triggered: true, table: table || "all" };
  },
);
