/**
 * One-time script to reset review analysis
 * This allows all reviews to be re-analyzed with the fixed pattern detection
 *
 * Run with: npx tsx scripts/reset-review-analysis.ts
 */

import { config } from "dotenv";
config({ path: ".env.local" });

import { db } from "@/lib/db";
import { reviews, reviewPatterns } from "@/lib/db/schema";
import { sql } from "drizzle-orm";

async function resetReviewAnalysis() {
  console.log("🔄 Starting review analysis reset...\n");

  try {
    // Step 1: Count current state
    const [reviewCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(reviews);

    const [patternCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(reviewPatterns);

    console.log(`📊 Current state:`);
    console.log(`   - Reviews: ${reviewCount?.count ?? 0}`);
    console.log(`   - Patterns: ${patternCount?.count ?? 0}\n`);

    // Step 2: Reset analyzedAt for all reviews
    console.log("🧹 Resetting analyzedAt for all reviews...");
    const resetResult = await db
      .update(reviews)
      .set({ analyzedAt: null })
      .returning({ id: reviews.id });

    console.log(`   ✅ Reset ${resetResult.length} reviews\n`);

    // Step 3: Clear existing patterns
    console.log("🗑️  Clearing existing patterns...");
    const deleteResult = await db
      .delete(reviewPatterns)
      .returning({ id: reviewPatterns.id });

    console.log(`   ✅ Deleted ${deleteResult.length} patterns\n`);

    // Done
    console.log("═══════════════════════════════════════════════════════");
    console.log("✅ Reset complete!");
    console.log("");
    console.log("📋 Next steps:");
    console.log("   1. Users need to trigger a sync for their locations");
    console.log("   2. The sync will re-analyze all reviews");
    console.log(
      "   3. Patterns will be rebuilt with correct positive/negative detection",
    );
    console.log("═══════════════════════════════════════════════════════");
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }

  process.exit(0);
}

resetReviewAnalysis();
