// lib/inngest/functions/sync-location-kb.ts
import { eq, and, sql } from "drizzle-orm";
import { NonRetriableError } from "inngest";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { locations, knowledgeBase, googleAccounts } from "@/lib/db/schema";
import { createInitialKnowledgeBase } from "@/lib/business-dna/extractors";
import { locationSyncSkipReason } from "@/lib/locations/google-live";
import {
  generateBatchEmbeddings,
  prepareTextForEmbedding,
} from "@/lib/ai/embeddings";
import { trackAIUsage } from "@/lib/ai/track-usage";
import type { GoogleLocation } from "@/lib/google/api-client";

function normalizeQuestion(question: string): string {
  return question
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[?!.]+$/, "")
    .trim();
}

/**
 * Location Knowledge Base Sync Function
 *
 * Triggered by: `app/sync.location_kb`
 * Purpose: Creates FAQ entries for a location's Business DNA
 *
 * This is an independent sync that:
 * - Checks KB entries directly (not DNA state)
 * - Creates entries if none exist
 * - Can force regenerate with forceRegenerate flag
 * - Generates embeddings for semantic search
 */
export const syncLocationKb = inngest.createFunction(
  {
    id: "sync-location-kb",
    name: "Sync Knowledge Base for Location",
    retries: 3,
    concurrency: [
      {
        limit: 5,
        key: "event.data.accountId",
      },
    ],
  },
  { event: "app/sync.location_kb" },
  async ({ event, step, logger }) => {
    const { locationId, dnaId, googleLocationId, forceRegenerate } = event.data;

    logger.info(`Starting KB sync for location: ${locationId}, DNA: ${dnaId}`);

    // Before anything is deleted: no AI work for a paused location or one not live on Google
    const skip = await step.run("check-location-active", async () => {
      const [row] = await db
        .select({
          pausedAt: locations.pausedAt,
          isLiveOnGoogle: locations.isLiveOnGoogle,
        })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);
      return row === undefined ? null : locationSyncSkipReason(row);
    });
    if (skip !== null) {
      logger.info(`Location ${locationId} skipped (${skip}); no KB sync`);
      return {
        success: true,
        action: "skipped",
        message: skip,
        entriesCount: 0,
      };
    }

    // Step 1: Check existing KB entries
    const existingCount = await step.run("check-existing-kb", async () => {
      const result = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(knowledgeBase)
        .where(eq(knowledgeBase.dnaId, dnaId));

      return result[0]?.count ?? 0;
    });

    if (existingCount > 0 && forceRegenerate !== true) {
      logger.info(
        `KB already has ${existingCount} entries for DNA ${dnaId}, skipping`,
      );
      return {
        success: true,
        action: "skipped",
        message: `KB already has ${existingCount} entries`,
        entriesCount: existingCount,
      };
    }

    // Step 2: If force regenerate, delete existing auto-generated entries
    if (forceRegenerate === true && existingCount > 0) {
      await step.run("delete-existing-kb", async () => {
        await db
          .delete(knowledgeBase)
          .where(
            and(
              eq(knowledgeBase.dnaId, dnaId),
              eq(knowledgeBase.source, "auto"),
            ),
          );

        logger.info(
          `Deleted auto-generated KB entries for regeneration for DNA ${dnaId}`,
        );
      });
    }

    // Step 3: Fetch location data
    const locationData = await step.run("fetch-location-data", async () => {
      const result = await db
        .select({
          id: locations.id,
          locationName: locations.locationName,
          primaryCategory: locations.primaryCategory,
          primaryCategoryId: locations.primaryCategoryId,
          phone: locations.phone,
          websiteUrl: locations.websiteUrl,
          address: locations.address,
          regularHours: locations.regularHours,
        })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);

      if (result.length === 0) {
        throw new NonRetriableError(`Location not found: ${locationId}`);
      }

      return result[0];
    });

    // Step 4: Create KB entries
    const insertedEntries = await step.run("create-kb-entries", async () => {
      // Build GoogleLocation data from stored location
      const pid2 = locationData.primaryCategoryId;
      const pc2 = locationData.primaryCategory;
      const categoryForMatching =
        (pid2 !== undefined && pid2 !== null && pid2 !== ""
          ? pid2.replace("gcid:", "")
          : null) ??
        pc2 ??
        null;

      const googleData: GoogleLocation = {
        name: googleLocationId,
        title: locationData.locationName,
        storefrontAddress:
          locationData.address as GoogleLocation["storefrontAddress"],
        categories:
          categoryForMatching !== null && categoryForMatching !== ""
            ? {
                primaryCategory: {
                  displayName: categoryForMatching,
                  name: locationData.primaryCategoryId ?? null,
                },
              }
            : null,
        phoneNumbers:
          locationData.phone !== undefined &&
          locationData.phone !== null &&
          locationData.phone !== ""
            ? {
                primaryPhone: locationData.phone,
              }
            : null,
        websiteUri: locationData.websiteUrl,
        regularHours:
          locationData.regularHours as GoogleLocation["regularHours"],
      };

      const kbEntries = createInitialKnowledgeBase(googleData);

      if (kbEntries.length === 0) {
        logger.warn(`No KB entries generated for location ${locationId}`);
        return [];
      }

      // Check existing entries to avoid duplicates with manual (or remaining) entries
      const existingEntries = await db
        .select({ question: knowledgeBase.question })
        .from(knowledgeBase)
        .where(eq(knowledgeBase.dnaId, dnaId));

      const existingNormalized = new Set(
        existingEntries.map((e) => normalizeQuestion(e.question)),
      );

      const entriesToInsert = kbEntries.filter(
        (entry) => !existingNormalized.has(normalizeQuestion(entry.question)),
      );

      if (entriesToInsert.length === 0) {
        logger.info(`All generated KB entries already exist for DNA ${dnaId}`);
        return [];
      }

      // Insert entries
      const inserted = await db
        .insert(knowledgeBase)
        .values(
          entriesToInsert.map((entry) => ({
            dnaId,
            question: entry.question,
            answer: entry.answer,
            category: entry.category,
            usageCount: 0,
            confidenceScore: 1.0,
            source: "auto" as const,
          })),
        )
        .returning({
          id: knowledgeBase.id,
          question: knowledgeBase.question,
          answer: knowledgeBase.answer,
        });

      logger.info(`Created ${inserted.length} KB entries for DNA ${dnaId}`);
      return inserted;
    });

    if (insertedEntries.length === 0) {
      return {
        success: true,
        action: "no_entries",
        message: "No KB entries to create",
        entriesCount: 0,
      };
    }

    // Step 5: Generate embeddings for semantic search
    const embeddingResult = await step.run("generate-embeddings", async () => {
      try {
        const textsToEmbed = insertedEntries.map((e) =>
          prepareTextForEmbedding(`${e.question} ${e.answer}`),
        );

        const embeddings = await generateBatchEmbeddings(textsToEmbed, 5);

        // Update entries with embeddings
        let embeddingCount = 0;
        for (let i = 0; i < insertedEntries.length; i++) {
          const embedding = embeddings[i];
          if (embedding) {
            await db
              .update(knowledgeBase)
              .set({
                embedding: embedding,
                embeddingUpdatedAt: new Date(),
              })
              .where(eq(knowledgeBase.id, insertedEntries[i].id));
            embeddingCount++;
          }
        }

        logger.info(
          `Generated embeddings for ${embeddingCount}/${insertedEntries.length} entries`,
        );

        // Record AI usage for paid embedding call
        if (embeddingCount > 0) {
          try {
            const ownerResult = await db
              .select({ profileId: googleAccounts.profileId })
              .from(locations)
              .innerJoin(
                googleAccounts,
                eq(locations.accountId, googleAccounts.id),
              )
              .where(eq(locations.id, locationId))
              .limit(1);

            const userId = ownerResult[0]?.profileId;
            if (userId) {
              const estimatedTokens = textsToEmbed.reduce(
                (sum, text) => sum + Math.ceil(text.length / 4),
                0,
              );

              await trackAIUsage({
                userId,
                locationId,
                actionType: "embedding",
                modelName: "gemini-embedding-001",
                tokensInput: estimatedTokens,
                tokensOutput: 0,
                metadata: {
                  dnaId,
                  entriesCount: insertedEntries.length,
                  embeddingsCount: embeddingCount,
                },
              });
            }
          } catch (trackingError) {
            logger.warn(
              `Failed to track AI usage for embeddings: ${trackingError}`,
            );
          }
        }

        return { success: true, count: embeddingCount };
      } catch (error) {
        // Don't fail sync if embedding generation fails
        logger.warn(`Failed to generate embeddings: ${error}`);
        return { success: false, count: 0, error: String(error) };
      }
    });

    return {
      success: true,
      action: forceRegenerate === true ? "regenerated" : "created",
      message: `KB entries ${forceRegenerate === true ? "regenerated" : "created"} successfully`,
      entriesCount: insertedEntries.length,
      embeddingsGenerated: embeddingResult.count,
    };
  },
);
