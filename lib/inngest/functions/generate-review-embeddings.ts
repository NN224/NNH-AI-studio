// lib/inngest/functions/generate-review-embeddings.ts
import { and, eq, isNull, isNotNull, sql } from "drizzle-orm";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { reviews } from "@/lib/db/schema";
import {
  generateBatchEmbeddings,
  prepareTextForEmbedding,
} from "@/lib/ai/embeddings";

/**
 * Backfill review embeddings for a location.
 *
 * Every semantic feature reads reviews.embedding — semantic search, topic
 * clustering, similar and duplicate detection, and the keyword half of hybrid
 * search. Until now the only thing that wrote that column was a button on an
 * owner-only page that had no navigation entry, so in practice nothing ever
 * did: the column was null on all 2,640 reviews and every one of those
 * features returned empty results without erroring.
 *
 * This runs automatically after each review sync, so an embedding exists by
 * the time anything wants to search on it.
 */

/** Gemini rejects oversized batches; this also bounds one step's runtime. */
const BATCH_SIZE = 50;

/** Enough passes to clear a first-time backfill without running unbounded. */
const MAX_BATCHES = 20;

export const generateReviewEmbeddings = inngest.createFunction(
  {
    id: "generate-review-embeddings",
    name: "Reviews: Generate Missing Embeddings",
    retries: 2,
    // One location at a time — the embedding API is the bottleneck, not us.
    concurrency: { limit: 1, key: "event.data.locationId" },
  },
  { event: "app/embeddings.generate_reviews" },
  async ({ event, step, logger }) => {
    const { locationId } = event.data;

    let totalEmbedded = 0;
    let totalFailed = 0;

    for (let batch = 0; batch < MAX_BATCHES; batch += 1) {
      const result = await step.run(`embed-batch-${batch}`, async () => {
        const pending = await db
          .select({ id: reviews.id, comment: reviews.comment })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              isNull(reviews.embedding),
              isNotNull(reviews.comment),
              sql`${reviews.comment} <> ''`,
            ),
          )
          .limit(BATCH_SIZE);

        if (pending.length === 0) {
          return { embedded: 0, failed: 0, done: true };
        }

        const embeddings = await generateBatchEmbeddings(
          pending.map((r) => prepareTextForEmbedding(r.comment ?? "")),
          BATCH_SIZE,
        );

        let embedded = 0;
        let failed = 0;

        for (const [index, review] of pending.entries()) {
          const embedding = embeddings[index];

          // A null here means the provider failed for that one text. Leaving
          // the column null lets the next run retry it rather than burying it.
          if (embedding === null || embedding === undefined) {
            failed += 1;
            continue;
          }

          await db
            .update(reviews)
            .set({ embedding, embeddingUpdatedAt: new Date() })
            .where(eq(reviews.id, review.id));
          embedded += 1;
        }

        return { embedded, failed, done: pending.length < BATCH_SIZE };
      });

      totalEmbedded += result.embedded;
      totalFailed += result.failed;

      if (result.done) {
        break;
      }
    }

    logger.info(
      `Embedded ${totalEmbedded} review(s) for location ${locationId}` +
        (totalFailed > 0 ? `, ${totalFailed} failed and will retry` : ""),
    );

    return { success: true, embedded: totalEmbedded, failed: totalFailed };
  },
);
