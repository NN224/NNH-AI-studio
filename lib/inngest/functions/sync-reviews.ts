// lib/inngest/functions/sync-reviews.ts
import { eq, isNull, and, isNotNull, sql, gte } from "drizzle-orm";
import { inngest } from "../client";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { googleAccounts, locations, reviews, profiles, businessDna, knowledgeBase } from "@/lib/db/schema";
import { createMyBusinessClient } from "@/lib/google/api-client";
import { getValidAccessToken } from "../utils/auth";
import {
  generateAutoReply,
  postAutoReplyToGoogle,
  markReviewAsReplied,
  getAutoReplyRule,
  getDelayDuration,
} from "../utils/auto-reply";
import {
  sendNegativeReviewNotification,
  sendThreeStarNotification,
} from "../utils/notifications";
import { generateEmbedding } from "@/lib/ai/adapter";
import { GoogleGenerativeAI } from "@google/generative-ai";

// Types for Google My Business API responses
interface GoogleReview {
  name?: string | null;
  reviewId?: string | null;
  reviewer?: {
    displayName?: string | null;
    profilePhotoUrl?: string | null;
  } | null;
  starRating?: string | null;
  comment?: string | null;
  createTime?: string | null;
  updateTime?: string | null;
  reviewReply?: {
    comment?: string | null;
    updateTime?: string | null;
  } | null;
}

interface ListReviewsResponse {
  reviews?: GoogleReview[];
  nextPageToken?: string | null;
  averageRating?: number | null;
  totalReviewCount?: number | null;
}

/**
 * Convert Google star rating string to number
 */
function parseStarRating(rating: string | null | undefined): number {
  const ratingMap: Record<string, number> = {
    ONE: 1,
    TWO: 2,
    THREE: 3,
    FOUR: 4,
    FIVE: 5,
    STAR_RATING_UNSPECIFIED: 0,
  };
  return ratingMap[rating ?? ""] ?? 0;
}

/**
 * Location-Level Review Sync Function
 *
 * Triggered by: `app/sync.location_reviews`
 * Processes: Single Location
 * Fan-out: None (leaf node in the architecture)
 *
 * Concurrency: Limited to 1 run per locationId
 * Rate Limiting: Strict key-based rate limiting per location
 *
 * Architecture Flow:
 * 1. Fetch location and account details
 * 2. Get valid access token
 * 3. Fetch reviews from Google My Business API
 * 4. Upsert reviews to database
 * 5. Update location statistics
 *
 * Error Handling:
 * - Individual location failures don't affect other locations
 * - Automatic retries with exponential backoff
 * - Rate limit protection with step.sleep
 */
export const syncReviews = inngest.createFunction(
  {
    id: "sync-reviews",
    name: "Sync Reviews for Single Location",
    retries: 3,
    concurrency: [
      {
        // Strict: Only 1 concurrent run per location
        limit: 1,
        key: "event.data.locationId",
      },
    ],
    rateLimit: {
      // Global rate limit: Max 10 review syncs per minute
      limit: 10,
      period: "1m",
      key: "event.data.accountId", // Rate limit per account
    },
  },
  { event: "app/sync.location_reviews" },
  async ({ event, step, logger }) => {
    const { locationId, accountId } = event.data;

    logger.info(`Starting review sync for location: ${locationId}`);

    // Step 1: Fetch location details (including settings)
    const location = await step.run("fetch-location-details", async () => {
      const result = await db
        .select({
          id: locations.id,
          googleLocationId: locations.googleLocationId,
          locationName: locations.locationName,
          accountId: locations.accountId,
          settings: locations.settings,
        })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);

      if (result.length === 0) {
        throw new Error(`Location not found: ${locationId}`);
      }

      return result[0];
    });

    // Step 1b: Fetch user email for notifications through account relationship
    const userEmail = await step.run("fetch-user-email", async () => {
      const result = await db
        .select({ 
          email: profiles.email,
        })
        .from(googleAccounts)
        .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
        .where(eq(googleAccounts.id, location.accountId))
        .limit(1);

      return result.length > 0 ? result[0].email : null;
    });

    // Step 2: Fetch account details
    const account = await step.run("fetch-account-details", async () => {
      const result = await db
        .select({
          id: googleAccounts.id,
          googleAccountId: googleAccounts.googleAccountId,
          accessToken: googleAccounts.accessToken,
          refreshToken: googleAccounts.refreshToken,
          tokenExpiresAt: googleAccounts.tokenExpiresAt,
          status: googleAccounts.status,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.id, accountId))
        .limit(1);

      if (result.length === 0) {
        throw new Error(`Account not found: ${accountId}`);
      }

      if (result[0].status !== "connected") {
        throw new Error(`Account is not connected: ${accountId}`);
      }

      return result[0];
    });

    // Step 3: Get valid access token
    const accessToken = await step.run("get-valid-token", async () => {
      // Convert tokenExpiresAt to Date if it's a string
      const accountWithDate = {
        ...account,
        tokenExpiresAt: account.tokenExpiresAt ? new Date(account.tokenExpiresAt) : null
      };
      
      const token = await getValidAccessToken(accountWithDate);

      if (!token) {
        // Mark account as expired
        await db
          .update(googleAccounts)
          .set({ status: "expired", updatedAt: new Date() })
          .where(eq(googleAccounts.id, accountId));

        throw new Error(`Failed to get valid token for account: ${accountId}`);
      }

      return token;
    });

    // Step 4: Mark location as syncing
    await step.run("mark-location-syncing", async () => {
      await db
        .update(locations)
        .set({ isSyncing: true })
        .where(eq(locations.id, locationId));
    });

    // Step 5: Fetch and upsert reviews
    let syncResult = { syncedCount: 0, avgRating: null as number | null, totalCount: null as number | null };
    try {
      syncResult = (await step.run("fetch-and-upsert-reviews", async () => {
        // استخدام الدالة المخصصة التي تضمن العمل مع V4
        const mybusiness = createMyBusinessClient(accessToken);

        let pageToken: string | undefined;
        let syncedCount = 0;
        let avgRating: number | null = null;
        let totalCount: number | null = null;

        // Build valid parent resource name with accounts prefix
        let accountName = account.googleAccountId as string;
        if (accountName && !accountName.startsWith("accounts/")) {
          accountName = `accounts/${accountName}`;
        }
        const validParent = `${accountName}/${location.googleLocationId}`;

        do {
          try {
            const response = await mybusiness.accounts.locations.reviews.list({
              parent: validParent,
              pageSize: 50,
              pageToken,
            });

            const data = response.data as ListReviewsResponse;
            const fetchedReviews = data.reviews ?? [];
            pageToken = data.nextPageToken ?? undefined;

            // Capture rating stats from first page
            if (avgRating === null) {
              avgRating = data.averageRating ?? null;
              totalCount = data.totalReviewCount ?? null;
            }

            // Upsert each review
            for (const review of fetchedReviews) {
              if (!review.reviewId) continue;

              const googleReviewId = review.reviewId;
              const starRating = parseStarRating(review.starRating);
              const reviewDate = review.createTime
                ? new Date(review.createTime)
                : new Date();

              // Check if review exists (include reply and isReplied to preserve local state)
              const existing = await db
                .select({
                  id: reviews.id,
                  reply: reviews.reply,
                  isReplied: reviews.isReplied,
                })
                .from(reviews)
                .where(eq(reviews.googleReviewId, googleReviewId))
                .limit(1);

              const isNewReview = existing.length === 0;

              // Get reply from Google
              const googleReply = review.reviewReply?.comment ?? null;

              // For existing reviews: preserve local reply/isReplied if Google hasn't propagated
              let finalReply = googleReply;
              let finalIsReplied = !!googleReply;

              if (!isNewReview) {
                const localReply = existing[0].reply;
                const localIsReplied = existing[0].isReplied;
                // Use Google's reply if exists, otherwise keep local (handles propagation delay)
                finalReply = googleReply || localReply;
                // Preserve isReplied if: Google has reply, OR local has reply, OR user manually marked as replied
                finalIsReplied = !!googleReply || !!localReply || !!localIsReplied;
              }

              const reviewData = {
                locationId: location.id,
                googleReviewId,
                reviewerName: review.reviewer?.displayName ?? "Anonymous",
                reviewerPhotoUrl: review.reviewer?.profilePhotoUrl ?? null,
                starRating,
                comment: review.comment ?? null,
                reply: finalReply,
                isReplied: finalIsReplied,
                reviewDate,
              };

              if (!isNewReview) {
                // Update existing review
                await db
                  .update(reviews)
                  .set(reviewData)
                  .where(eq(reviews.googleReviewId, googleReviewId));
              } else {
                // Insert new review
                await db.insert(reviews).values(reviewData);
              }

              syncedCount++;

              // ========================================
              // AUTO-REPLY LOGIC FOR NEW REVIEWS
              // ========================================
              if (isNewReview && !reviewData.isReplied) {
                // Check if auto-reply is enabled and get the rule
                const autoReplySettings = location.settings?.autoReply;

                if (autoReplySettings?.enabled) {
                  const rule = getAutoReplyRule(starRating, autoReplySettings);

                  if (rule) {
                    logger.info(
                      `Auto-reply rule matched for ${starRating}-star review: ${googleReviewId}`
                    );

                    // Handle auto-reply action
                    if (rule.action === "auto" && rule.tone && rule.delay) {
                      // Generate AI reply with specific tone
                      const aiReplyResult = await step.run(
                        `generate-ai-reply-${googleReviewId}`,
                        async () => {
                          return await generateAutoReply(
                            reviewData.reviewerName,
                            reviewData.comment,
                            starRating,
                            location.locationName,
                            rule.tone!
                          );
                        }
                      );

                      if (aiReplyResult.success && aiReplyResult.reply) {
                        // Apply delay if configured
                        const delayDuration = getDelayDuration(rule.delay);
                        if (delayDuration !== "0s") {
                          logger.info(
                            `Applying delay of ${delayDuration} before posting reply`
                          );
                          await step.sleep(
                            `delay-reply-${googleReviewId}`,
                            delayDuration
                          );
                        }

                        // Post reply to Google API
                        const postResult = await step.run(
                          `post-reply-to-google-${googleReviewId}`,
                          async () => {
                            return await postAutoReplyToGoogle(
                              location.googleLocationId,
                              googleReviewId,
                              aiReplyResult.reply!,
                              accessToken
                            );
                          }
                        );

                        if (postResult.success) {
                          // Update database to mark as replied
                          await step.run(
                            `mark-review-replied-${googleReviewId}`,
                            async () => {
                              // Find the newly inserted review ID
                              const insertedReview = await db
                                .select({ id: reviews.id })
                                .from(reviews)
                                .where(
                                  eq(reviews.googleReviewId, googleReviewId)
                                )
                                .limit(1);

                              if (insertedReview.length > 0) {
                                await markReviewAsReplied(
                                  insertedReview[0].id,
                                  aiReplyResult.reply!
                                );
                              }
                            }
                          );

                          logger.info(
                            `Successfully auto-replied to ${starRating}-star review: ${googleReviewId}`
                          );
                        } else {
                          logger.error(
                            `Failed to post auto-reply to Google: ${postResult.error}`
                          );
                        }
                      } else {
                        logger.error(
                          `Failed to generate AI reply: ${aiReplyResult.error}`
                        );
                      }
                    }

                    // Handle notifications for 3-star reviews
                    if (starRating === 3 && rule.notify) {
                      await step.run(
                        `notify-3star-${googleReviewId}`,
                        async () => {
                          await sendThreeStarNotification({
                            reviewerName: reviewData.reviewerName,
                            starRating,
                            comment: reviewData.comment,
                            locationName: location.locationName,
                            reviewDate,
                          });
                        }
                      );
                    }

                    // Handle email notifications for negative reviews (1-2 stars)
                    if (starRating <= 2 && rule.notifyEmail && userEmail) {
                      await step.run(
                        `notify-negative-${googleReviewId}`,
                        async () => {
                          await sendNegativeReviewNotification({
                            reviewerName: reviewData.reviewerName,
                            starRating,
                            comment: reviewData.comment,
                            locationName: location.locationName,
                            reviewDate,
                            userEmail,
                          });
                        }
                      );
                    }
                  }
                }
              }
            }

            // Rate limit protection between pages
            if (pageToken) {
              await new Promise((resolve) => setTimeout(resolve, 500));
            }
          } catch (error) {
            // Handle rate limit errors
            if (
              error &&
              typeof error === "object" &&
              "code" in error &&
              (error as { code: number }).code === 429
            ) {
              logger.warn(
                `Rate limit hit for location ${locationId}, will retry`
              );
              throw error; // Let Inngest retry
            }

            logger.error(`Error fetching reviews: ${error}`);
            throw error;
          }
        } while (pageToken);

        logger.info(
          `Synced ${syncedCount} reviews for location ${locationId}`
        );

        return {
          syncedCount,
          avgRating,
          totalCount,
        };
      })) as unknown as { syncedCount: number; avgRating: number | null; totalCount: number | null };
    } catch (error) {
      // Reset syncing flag on error
      await step.run("reset-syncing-flag-error", async () => {
        await db
          .update(locations)
          .set({ isSyncing: false })
          .where(eq(locations.id, locationId));
      });

      throw error;
    }

    // Step 6: AI Indexing Pipeline - Generate embeddings for new reviews
    const embeddingResult = await step.run("generate-embeddings", async () => {
      // Get reviews without embeddings (new or updated reviews)
      const reviewsWithoutEmbeddings = await db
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
            isNull(reviews.embedding),
            isNotNull(reviews.comment)
          )
        )
        .limit(50); // Process max 50 at a time to avoid timeouts

      if (reviewsWithoutEmbeddings.length === 0) {
        return { processed: 0, skipped: 0 };
      }

      let processed = 0;
      let skipped = 0;

      for (const review of reviewsWithoutEmbeddings) {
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
          logger.error(`Failed to generate embedding for review ${review.id}: ${error}`);
          skipped++;
        }
      }

      logger.info(`Generated embeddings: ${processed} processed, ${skipped} skipped`);

      return { processed, skipped };
    });

    // Step 7: Extract FAQs from informative reviews
    const faqExtractionResult = await step.run("extract-faqs-from-reviews", async () => {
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

      // Get recent reviews with substantial comments (last 7 days, 4+ star, not processed)
      // We only extract from positive reviews as they contain reliable info
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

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
            gte(reviews.starRating, 4), // Only 4-5 star reviews
            gte(reviews.reviewDate, oneWeekAgo),
            isNotNull(reviews.comment),
            sql`length(${reviews.comment}) > 50` // Substantial comments
          )
        )
        .limit(10); // Process max 10 at a time

      if (informativeReviews.length === 0) {
        return { extracted: 0, skipped: "No informative reviews to process" };
      }

      // Batch process reviews for FAQ extraction
      const reviewTexts = informativeReviews
        .map(r => r.comment)
        .filter(c => c && c.length > 50)
        .slice(0, 5); // Limit to 5 for API efficiency

      if (reviewTexts.length === 0) {
        return { extracted: 0, skipped: "No suitable comments" };
      }

      try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });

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
        let faqs: { question: string; answer: string; category: string }[] = [];
        try {
          // Clean response (remove markdown if present)
          const cleanJson = responseText.replace(/```json\n?|\n?```/g, "").trim();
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
                sql`${knowledgeBase.question} ILIKE ${`%${faq.question.slice(0, 30)}%`}`
              )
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
          await new Promise(resolve => setTimeout(resolve, 100));
        }

        logger.info(`Extracted ${inserted} FAQs from reviews for location ${locationId}`);
        return { extracted: inserted, processed: reviewTexts.length };
      } catch (error) {
        logger.error(`FAQ extraction failed: ${error}`);
        return { extracted: 0, error: String(error) };
      }
    });

    // Step 8: Update location stats and reset syncing flag
    await step.run("update-location-stats", async () => {
      await db
        .update(locations)
        .set({
          averageRating: syncResult.avgRating?.toString() ?? null,
          totalReviewCount: syncResult.totalCount ?? syncResult.syncedCount,
          lastSyncAt: new Date(),
          isSyncing: false,
        })
        .where(eq(locations.id, locationId));
    });

    // Step 9: Add small delay to avoid hammering the API
    await step.sleep("rate-limit-cooldown", "1s");

    const faqsExtracted = typeof faqExtractionResult === 'object' && 'extracted' in faqExtractionResult
      ? faqExtractionResult.extracted
      : 0;

    logger.info(
      `Successfully synced ${syncResult.syncedCount} reviews for location ${locationId}, generated ${embeddingResult.processed} embeddings, extracted ${faqsExtracted} FAQs`
    );

    return {
      success: true,
      message: `Synced ${syncResult.syncedCount} review(s), indexed ${embeddingResult.processed} for AI search, extracted ${faqsExtracted} FAQs`,
      reviewsSynced: syncResult.syncedCount,
      embeddingsGenerated: embeddingResult.processed,
      embeddingsSkipped: embeddingResult.skipped,
      faqsExtracted,
      location: {
        id: location.id,
        name: location.locationName,
        averageRating: syncResult.avgRating,
        totalReviewCount: syncResult.totalCount,
      },
    };
  }
);
