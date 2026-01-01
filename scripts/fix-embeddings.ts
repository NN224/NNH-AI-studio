// scripts/fix-embeddings.ts
// Load environment FIRST before any imports
require("dotenv").config({ path: ".env.local" });

const BATCH_SIZE = 5;

async function fixReviewEmbeddings() {
  const { db } = await import("@/lib/db");
  const { reviews } = await import("@/lib/db/schema");
  const { generateBatchEmbeddings, prepareTextForEmbedding } = await import("@/lib/ai/embeddings");
  const { eq, sql, and } = await import("drizzle-orm");

  console.log("\n=== FIXING REVIEW EMBEDDINGS ===\n");

  // Get all reviews without embeddings that have comments
  const reviewsWithoutEmbeddings = await db
    .select({
      id: reviews.id,
      comment: reviews.comment,
      locationId: reviews.locationId,
    })
    .from(reviews)
    .where(
      and(
        sql`${reviews.embedding} IS NULL`,
        sql`${reviews.comment} IS NOT NULL`,
        sql`${reviews.comment} != ''`
      )
    );

  console.log(`Found ${reviewsWithoutEmbeddings.length} reviews without embeddings\n`);

  if (reviewsWithoutEmbeddings.length === 0) {
    console.log("No reviews to fix!");
    return;
  }

  // Process in batches
  let processed = 0;
  let failed = 0;

  for (let i = 0; i < reviewsWithoutEmbeddings.length; i += BATCH_SIZE) {
    const batch = reviewsWithoutEmbeddings.slice(i, i + BATCH_SIZE);
    console.log(`Processing batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(reviewsWithoutEmbeddings.length / BATCH_SIZE)}...`);

    try {
      // Prepare texts
      const texts = batch.map((r) => prepareTextForEmbedding(r.comment || ""));

      // Generate embeddings
      const embeddings = await generateBatchEmbeddings(texts, BATCH_SIZE);

      // Update each review
      for (let j = 0; j < batch.length; j++) {
        const review = batch[j];
        const embedding = embeddings[j];

        if (embedding === null) {
          console.log(`  Failed: Review ${review.id}`);
          failed++;
          continue;
        }

        await db
          .update(reviews)
          .set({
            embedding: embedding,
            embeddingUpdatedAt: new Date(),
          })
          .where(eq(reviews.id, review.id));

        processed++;
      }

      console.log(`  Batch complete: ${processed} processed, ${failed} failed`);

      // Rate limiting - wait between batches
      if (i + BATCH_SIZE < reviewsWithoutEmbeddings.length) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    } catch (error) {
      console.error(`  Batch error:`, error);
      failed += batch.length;
    }
  }

  console.log(`\nReview embeddings complete: ${processed} processed, ${failed} failed`);
}

async function fixKnowledgeBaseEmbeddings() {
  const { db } = await import("@/lib/db");
  const { knowledgeBase } = await import("@/lib/db/schema");
  const { generateBatchEmbeddings, prepareTextForEmbedding } = await import("@/lib/ai/embeddings");
  const { eq, sql, and } = await import("drizzle-orm");

  console.log("\n=== FIXING KNOWLEDGE BASE EMBEDDINGS ===\n");

  // Get all KB entries without embeddings
  const kbWithoutEmbeddings = await db
    .select({
      id: knowledgeBase.id,
      question: knowledgeBase.question,
      answer: knowledgeBase.answer,
      dnaId: knowledgeBase.dnaId,
    })
    .from(knowledgeBase)
    .where(
      and(
        sql`${knowledgeBase.embedding} IS NULL`,
        sql`${knowledgeBase.question} IS NOT NULL`
      )
    );

  console.log(`Found ${kbWithoutEmbeddings.length} KB entries without embeddings\n`);

  if (kbWithoutEmbeddings.length === 0) {
    console.log("No KB entries to fix!");
    return;
  }

  // Process in batches
  let processed = 0;
  let failed = 0;

  for (let i = 0; i < kbWithoutEmbeddings.length; i += BATCH_SIZE) {
    const batch = kbWithoutEmbeddings.slice(i, i + BATCH_SIZE);
    console.log(`Processing batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(kbWithoutEmbeddings.length / BATCH_SIZE)}...`);

    try {
      // Prepare texts (combine question and answer)
      const texts = batch.map((kb) =>
        prepareTextForEmbedding(`${kb.question} ${kb.answer}`)
      );

      // Generate embeddings
      const embeddings = await generateBatchEmbeddings(texts, BATCH_SIZE);

      // Update each KB entry
      for (let j = 0; j < batch.length; j++) {
        const kb = batch[j];
        const embedding = embeddings[j];

        if (embedding === null) {
          console.log(`  Failed: KB ${kb.id}`);
          failed++;
          continue;
        }

        await db
          .update(knowledgeBase)
          .set({
            embedding: embedding,
            embeddingUpdatedAt: new Date(),
          })
          .where(eq(knowledgeBase.id, kb.id));

        processed++;
      }

      console.log(`  Batch complete: ${processed} processed, ${failed} failed`);

      // Rate limiting
      if (i + BATCH_SIZE < kbWithoutEmbeddings.length) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    } catch (error) {
      console.error(`  Batch error:`, error);
      failed += batch.length;
    }
  }

  console.log(`\nKB embeddings complete: ${processed} processed, ${failed} failed`);
}

async function main() {
  console.log("Starting embedding fix script...\n");

  await fixReviewEmbeddings();
  await fixKnowledgeBaseEmbeddings();

  console.log("\n=== DONE ===\n");
  process.exit(0);
}

main().catch((error) => {
  console.error("Script failed:", error);
  process.exit(1);
});
