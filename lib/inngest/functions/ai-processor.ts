// lib/inngest/functions/ai-processor.ts
import { eq, and, isNull, isNotNull, sql, gte, inArray } from "drizzle-orm";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import {
  reviews,
  businessDna,
  knowledgeBase,
  locations,
} from "@/lib/db/schema";
import { generateEmbedding } from "@/lib/ai/embeddings";
import { GoogleGenerativeAI } from "@google/generative-ai";

// ============================================================================
// Dead Letter Handler for AI Processing
// ============================================================================

/**
 * Handles permanent AI processing failures.
 * Logs the failure for observability but doesn't block the sync pipeline.
 */
async function handleAIProcessingFailure(
  locationId: string,
  error: Error,
  logger: {
    error: (msg: string, data?: unknown) => void;
    info: (msg: string) => void;
  },
) {
  logger.error(
    `🚨 [Dead Letter] AI processing failed permanently for location: ${locationId}`,
    {
      error: error.message,
      stack: error.stack,
    },
  );

  try {
    // Update location to indicate AI processing issue (optional)
    await db
      .update(locations)
      .set({
        lastSyncError: `AI processing: ${error.message}`.substring(0, 500),
        updatedAt: new Date(),
      })
      .where(eq(locations.id, locationId));

    logger.info(
      `[Dead Letter] Recorded AI processing failure for location ${locationId}`,
    );
  } catch (dbError) {
    logger.error(
      `[Dead Letter] Failed to record AI processing failure: ${dbError}`,
    );
  }
}

/**
 * AI Processor Function - Background processing for review embeddings and FAQ extraction
 *
 * Triggered by: `app/ai.process_reviews`
 * Processes: Review embeddings and FAQ extraction in background
 *
 * Architecture:
 * - Decoupled from core sync for better reliability
 * - Handles rate limiting gracefully with retries
 * - Processes reviews in batches
 *
 * Error Handling:
 * - Rate limits (429): Throws to trigger Inngest retry with backoff
 * - Other errors: Logged and processed, but non-critical failures don't block
 */
export const processReviewsAI = inngest.createFunction(
  {
    id: "process-reviews-ai",
    name: "Process Reviews AI (Embeddings & FAQ Extraction)",
    retries: 3, // Increased retries for rate limit handling
    concurrency: [
      {
        limit: 2, // Allow 2 concurrent AI processing jobs
        key: "event.data.locationId",
      },
    ],
    onFailure: async ({ event, error, logger }) => {
      // Dead Letter Handler - called after all retries are exhausted
      const locationId = event.data.event.data.locationId;
      await handleAIProcessingFailure(locationId, error, logger);
    },
  },
  { event: "app/ai.process_reviews" },
  async ({ event, step, logger }) => {
    const { locationId, reviewIds } = event.data;
    const startTime = Date.now();

    logger.info(`🤖 [AI Processor] Starting`, {
      locationId,
      reviewCount: reviewIds.length,
      timestamp: new Date().toISOString(),
    });

    // Step 1: Generate embeddings for reviews without embeddings
    const embeddingResult = await step.run("generate-embeddings", async () => {
      // Get reviews without embeddings from the provided review IDs
      const reviewsToProcess = await db
        .select({
          id: reviews.id,
          comment: reviews.comment,
          reviewerName: reviews.reviewerName,
          starRating: reviews.starRating,
        })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, locationId),
            inArray(reviews.id, reviewIds),
            isNull(reviews.embedding),
            isNotNull(reviews.comment),
          ),
        )
        .limit(50); // Process max 50 at a time to avoid timeouts

      if (reviewsToProcess.length === 0) {
        return { processed: 0, skipped: 0 };
      }

      let processed = 0;
      let skipped = 0;

      for (const review of reviewsToProcess) {
        try {
          // Skip if no meaningful content
          if (!review.comment || review.comment.trim().length < 3) {
            skipped++;
            continue;
          }

          // Create rich text for embedding (includes context)
          const textToEmbed = `${review.starRating}-star review from ${review.reviewerName}: ${review.comment}`;

          // Generate embedding using Gemini text-embedding-004
          const embedding = await generateEmbedding(textToEmbed);

          // Store embedding in database
          await db
            .update(reviews)
            .set({
              embedding: embedding,
            })
            .where(eq(reviews.id, review.id));

          processed++;

          // Small delay to avoid rate limiting Gemini API
          if (processed % 10 === 0) {
            await new Promise((resolve) => setTimeout(resolve, 200));
          }
        } catch (error) {
          // Check if this is a rate limit error
          const isRateLimit =
            error &&
            typeof error === "object" &&
            (("code" in error && (error as { code: number }).code === 429) ||
              ("status" in error &&
                (error as { status: number }).status === 429) ||
              (error instanceof Error && error.message.includes("429")));

          if (isRateLimit) {
            // IMPORTANT: Throw to let Inngest retry with backoff
            logger.warn(
              `⚠️ [AI Processor] Rate limit hit during embedding generation`,
              {
                reviewId: review.id,
                processed,
                skipped,
              },
            );
            throw new Error(
              `Rate limit hit after processing ${processed} embeddings`,
            );
          }

          // Non-rate-limit errors: log and continue (don't block other reviews)
          logger.error(
            `❌ [AI Processor] Embedding failed for review ${review.id}`,
            {
              error: error instanceof Error ? error.message : String(error),
            },
          );
          skipped++;
        }
      }

      logger.info(`✅ [AI Processor] Embeddings complete`, {
        processed,
        skipped,
        duration: `${Date.now() - startTime}ms`,
      });

      return { processed, skipped };
    });

    // Step 2: Extract FAQs from informative reviews
    const faqExtractionResult = await step.run(
      "extract-faqs-from-reviews",
      async () => {
        // Check if this location has a Business DNA configured
        const dna = await db
          .select({ id: businessDna.id })
          .from(businessDna)
          .where(eq(businessDna.locationId, locationId))
          .limit(1);

        if (dna.length === 0) {
          return { extracted: 0, skipped: "No Business DNA configured" };
        }

        const dnaId = dna[0].id;

        // Get recent reviews with substantial comments (last 7 days, 4+ star)
        // We only extract from positive reviews as they contain reliable info
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

        // Filter to only process reviews from the provided reviewIds
        const informativeReviews = await db
          .select({
            id: reviews.id,
            comment: reviews.comment,
            starRating: reviews.starRating,
          })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              inArray(reviews.id, reviewIds),
              gte(reviews.starRating, 4), // Only 4-5 star reviews
              gte(reviews.reviewDate, oneWeekAgo),
              isNotNull(reviews.comment),
              sql`length(${reviews.comment}) > 50`, // Substantial comments
            ),
          )
          .limit(10); // Process max 10 at a time

        if (informativeReviews.length === 0) {
          return { extracted: 0, skipped: "No informative reviews to process" };
        }

        // Batch process reviews for FAQ extraction
        const reviewTexts = informativeReviews
          .map((r) => r.comment)
          .filter((c) => c && c.length > 50)
          .slice(0, 5); // Limit to 5 for API efficiency

        if (reviewTexts.length === 0) {
          return { extracted: 0, skipped: "No suitable comments" };
        }

        try {
          const genAI = new GoogleGenerativeAI(
            process.env.GEMINI_API_KEY || "",
          );
          const model = genAI.getGenerativeModel({
            model: "gemini-2.0-flash-exp",
          });

          const extractionPrompt = `Analyze these customer reviews and extract useful FAQ entries.
Only extract information that answers common customer questions like:
- Pricing info ("كم سعر...", "How much...")
- Service details ("شو يتضمن...", "What includes...")
- Timing/Hours info ("متى...", "When...")
- Quality/Experience details ("كيف كان...", "How was...")

Reviews:
${reviewTexts.map((r, i) => `${i + 1}. ${r}`).join("\n\n")}

Return JSON array (max 3 entries, only if useful info found):
[
  {
    "question": "Question in same language as review",
    "answer": "Answer based on review info",
    "category": "pricing|services|hours|quality|general"
  }
]

If no useful FAQ-worthy information found, return empty array: []
Return ONLY valid JSON, no markdown.`;

          const result = await model.generateContent(extractionPrompt);
          const responseText = result.response.text().trim();

          // Parse JSON response
          let faqs: { question: string; answer: string; category: string }[] =
            [];
          try {
            // Clean response (remove markdown if present)
            const cleanJson = responseText
              .replace(/```json\n?|\n?```/g, "")
              .trim();
            faqs = JSON.parse(cleanJson);
          } catch {
            logger.warn("Failed to parse FAQ extraction response");
            return { extracted: 0, skipped: "JSON parse error" };
          }

          if (!Array.isArray(faqs) || faqs.length === 0) {
            return { extracted: 0, skipped: "No FAQs extracted" };
          }

          // Insert extracted FAQs into knowledge base
          let inserted = 0;
          for (const faq of faqs) {
            if (!faq.question || !faq.answer) continue;

            // Check for similar existing FAQ to avoid duplicates
            const existing = await db
              .select({ id: knowledgeBase.id })
              .from(knowledgeBase)
              .where(
                and(
                  eq(knowledgeBase.dnaId, dnaId),
                  sql`${knowledgeBase.question} ILIKE ${`%${faq.question.slice(0, 30)}%`}`,
                ),
              )
              .limit(1);

            if (existing.length > 0) continue; // Skip duplicate

            // Generate embedding for the FAQ
            const textToEmbed = `${faq.question} ${faq.answer}`;
            const embedding = await generateEmbedding(textToEmbed);

            // Insert new FAQ entry
            await db.insert(knowledgeBase).values({
              dnaId,
              question: faq.question,
              answer: faq.answer,
              category: faq.category || "review_extracted",
              embedding,
              embeddingUpdatedAt: new Date(),
              confidenceScore: 0.8, // Slightly lower confidence for auto-extracted
            });

            inserted++;

            // Rate limit
            await new Promise((resolve) => setTimeout(resolve, 100));
          }

          logger.info(
            `Extracted ${inserted} FAQs from reviews for location ${locationId}`,
          );
          return { extracted: inserted, processed: reviewTexts.length };
        } catch (error) {
          // Check if this is a rate limit error
          const isRateLimit =
            error &&
            typeof error === "object" &&
            (("code" in error && (error as { code: number }).code === 429) ||
              ("status" in error &&
                (error as { status: number }).status === 429) ||
              (error instanceof Error && error.message.includes("429")));

          if (isRateLimit) {
            // IMPORTANT: Throw to let Inngest retry with backoff
            logger.warn(
              `⚠️ [AI Processor] Rate limit hit during FAQ extraction`,
              {
                locationId,
              },
            );
            throw new Error("Rate limit hit during FAQ extraction");
          }

          // Non-rate-limit errors: log but don't fail the whole job
          logger.error(`❌ [AI Processor] FAQ extraction failed`, {
            locationId,
            error: error instanceof Error ? error.message : String(error),
          });

          return { extracted: 0, error: String(error) };
        }
      },
    );

    const faqsExtracted =
      typeof faqExtractionResult === "object" &&
      "extracted" in faqExtractionResult
        ? faqExtractionResult.extracted
        : 0;

    const totalDuration = Date.now() - startTime;

    logger.info(`✅ [AI Processor] Completed`, {
      locationId,
      embeddingsGenerated: embeddingResult.processed,
      embeddingsSkipped: embeddingResult.skipped,
      faqsExtracted,
      duration: `${totalDuration}ms`,
    });

    return {
      success: true,
      embeddingsGenerated: embeddingResult.processed,
      embeddingsSkipped: embeddingResult.skipped,
      faqsExtracted,
      locationId,
      duration: totalDuration,
    };
  },
);
