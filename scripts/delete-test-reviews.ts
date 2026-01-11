// scripts/delete-test-reviews.ts
// Script to delete test reviews created during testing
import { config } from "dotenv";
config({ path: ".env.local" });

import { db } from "@/lib/db";
import { reviews, agentActions } from "@/lib/db/schema";
import { or, like, inArray, sql } from "drizzle-orm";

async function deleteTestReviews() {
  console.log("🔍 Searching for test reviews and agent actions...\n");

  try {
    // ========================================================================
    // Step 1: Delete test reviews
    // ========================================================================
    console.log("📋 Step 1: Searching for test reviews...");

    // Only delete reviews with googleReviewId starting with "test_"
    // This is the safest pattern - test reviews from the test script have this pattern
    // We avoid searching in comments/reviewer names to prevent false positives

    // Find test reviews by googleReviewId pattern only
    const testReviews = await db
      .select({
        id: reviews.id,
        googleReviewId: reviews.googleReviewId,
        reviewerName: reviews.reviewerName,
        comment: reviews.comment,
        starRating: reviews.starRating,
      })
      .from(reviews)
      .where(like(reviews.googleReviewId, "test_%"));

    if (testReviews.length > 0) {
      console.log(`   Found ${testReviews.length} test review(s):`);
      testReviews.forEach((review, index) => {
        console.log(
          `     ${index + 1}. ${review.reviewerName} (${review.starRating}⭐) - "${review.comment?.substring(0, 50) || "No comment"}..."`,
        );
      });

      // Delete the test reviews
      const reviewIds = testReviews.map((r) => r.id);

      await db.delete(reviews).where(inArray(reviews.id, reviewIds));

      console.log(`   ✅ Deleted ${testReviews.length} test review(s)!\n`);
    } else {
      console.log("   ✅ No test reviews found!\n");
    }

    // ========================================================================
    // Step 2: Delete test agent actions (created by test script)
    // ========================================================================
    console.log("📋 Step 2: Searching for test agent actions...");

    // Agent actions created by test script have reviewId in actionData starting with "test_"
    // This is the safest pattern - only delete actions with test review IDs
    const testAgentActions = await db
      .select({
        id: agentActions.id,
        actionType: agentActions.actionType,
        status: agentActions.status,
        actionData: agentActions.actionData,
        createdAt: agentActions.createdAt,
      })
      .from(agentActions)
      .where(
        // Only check if actionData.reviewId starts with "test_"
        sql`${agentActions.actionData}->>'reviewId' LIKE 'test_%'`,
      );

    if (testAgentActions.length > 0) {
      console.log(`   Found ${testAgentActions.length} test agent action(s):`);
      testAgentActions.forEach((action, index) => {
        const reviewId = (action.actionData as any)?.reviewId || "N/A";
        console.log(
          `     ${index + 1}. ${action.actionType} (${action.status}) - Review ID: ${reviewId}`,
        );
      });

      // Delete the test agent actions
      const actionIds = testAgentActions.map((a) => a.id);

      await db.delete(agentActions).where(inArray(agentActions.id, actionIds));

      console.log(
        `   ✅ Deleted ${testAgentActions.length} test agent action(s)!\n`,
      );
    } else {
      console.log("   ✅ No test agent actions found!\n");
    }

    console.log("✨ Cleanup completed successfully!");
  } catch (error) {
    console.error("❌ Error deleting test data:", error);
    throw error;
  }
}

// Run the script
deleteTestReviews()
  .then(() => {
    console.log("\n✅ Script completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Script failed:", error);
    process.exit(1);
  });
