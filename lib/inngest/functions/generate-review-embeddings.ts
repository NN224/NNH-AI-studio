// lib/inngest/functions/generate-review-embeddings.ts
import { and, eq, isNull, isNotNull, sql, type SQL } from "drizzle-orm";
import {
  isProviderAuthError,
  isProviderQuotaError,
} from "../utils/provider-errors";
import { NonRetriableError } from "inngest";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { reviews, locations, googleAccounts } from "@/lib/db/schema";
import { getEntitlementsForProfile } from "@/app/data/subscription";
import { generateEmbedding as generateEmbeddingStrict } from "@/lib/ai/adapter";
import {
  generateBatchEmbeddings,
  prepareTextForEmbedding,
} from "@/lib/ai/embeddings";
import { logError } from "@/lib/logger";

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

/**
 * lib/ai/embeddings swallows provider errors and returns an empty vector, so
 * an auth failure there is indistinguishable from a bad text. The first text
 * goes through the adapter directly, which rethrows, to surface auth errors.
 */
async function embedTexts(
  texts: string[],
  locationId: string,
): Promise<(number[] | null)[]> {
  const [first, ...rest] = texts;

  try {
    const probe = await generateEmbeddingStrict(first);
    const others = await generateBatchEmbeddings(rest, BATCH_SIZE);
    return [probe, ...others];
  } catch (error) {
    if (isProviderAuthError(error)) {
      logError(
        `[Embeddings] Provider rejected credentials for location ${locationId}: ` +
          (error instanceof Error ? error.message : String(error)),
        error,
      );
      throw new NonRetriableError(
        "Embedding provider rejected credentials; fix AI keys and re-run",
      );
    }
    if (isProviderQuotaError(error)) {
      // The provider refuses every call (rate limit, quota, spending cap):
      // the other 49 texts would be refused too. The next sync tries again.
      throw new NonRetriableError(
        "Embedding provider is over its quota or spending cap; stopped after one call",
      );
    }
    return generateBatchEmbeddings(texts, BATCH_SIZE);
  }
}

function pendingFilter(locationId: string): SQL | undefined {
  return and(
    eq(reviews.locationId, locationId),
    isNull(reviews.embedding),
    isNotNull(reviews.comment),
    sql`${reviews.comment} <> ''`,
  );
}

async function embedNextBatch(
  locationId: string,
): Promise<{ embedded: number; failed: number; done: boolean }> {
  const pending = await db
    .select({ id: reviews.id, comment: reviews.comment })
    .from(reviews)
    .where(pendingFilter(locationId))
    .limit(BATCH_SIZE);

  if (pending.length === 0) {
    return { embedded: 0, failed: 0, done: true };
  }

  const embeddings = await embedTexts(
    pending.map((r) => prepareTextForEmbedding(r.comment ?? "")),
    locationId,
  );

  let embedded = 0;
  let failed = 0;

  for (const [index, review] of pending.entries()) {
    const embedding = embeddings[index];

    // Null or empty means the provider failed for that one text. Leaving the
    // column null lets the next run retry it rather than burying it.
    if (!embedding || embedding.length === 0) {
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
}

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

    const ownerId = await step.run("get-location-owner", async () => {
      const [row] = await db
        .select({ profileId: googleAccounts.profileId })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .where(eq(locations.id, locationId))
        .limit(1);
      return row?.profileId ?? null;
    });

    if (!ownerId) {
      logger.warn(
        `No owner found for location ${locationId}; skipping embeddings`,
      );
      return { status: "no-owner-skipped" };
    }

    const hasSemanticSearch = await step.run(
      "check-semantic-search-entitlement",
      async () => {
        const entitlements = await getEntitlementsForProfile(ownerId);
        return Boolean(entitlements.features.semanticSearch);
      },
    );

    if (!hasSemanticSearch) {
      logger.info(
        `Owner ${ownerId} plan lacks semanticSearch; skipping review embeddings for location ${locationId}`,
      );
      return { status: "skipped-no-semantic-search" };
    }

    const pendingCount = await step.run("count-pending", async () => {
      const [row] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(reviews)
        .where(pendingFilter(locationId));
      return row?.count ?? 0;
    });

    if (pendingCount === 0) {
      return { status: "nothing-to-do" };
    }

    let totalEmbedded = 0;
    let totalFailed = 0;

    for (let batch = 0; batch < MAX_BATCHES; batch += 1) {
      const result = await step.run(`embed-batch-${batch}`, () =>
        embedNextBatch(locationId),
      );

      totalEmbedded += result.embedded;
      totalFailed += result.failed;

      // A batch that embedded nothing would select the same rows again.
      if (result.done || result.embedded === 0) {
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
