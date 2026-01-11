// scripts/test-agent-flow.ts
// Test script to simulate a new review and trigger the autonomous agent flow
// Usage: pnpm tsx scripts/test-agent-flow.ts <locationId> [starRating] [reviewerName] [comment]

import { config } from "dotenv";
config({ path: ".env.local" });

import { inngest } from "@/lib/inngest/client";
import { db } from "@/lib/db";
import { locations, googleAccounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

/**
 * Test script to simulate a new review and trigger the autonomous agent
 *
 * This script:
 * 1. Validates the location exists and has autonomous mode enabled
 * 2. Sends a test "app/review.created" event to Inngest
 * 3. The event triggers handleNewReview which creates an agent_action
 * 4. Check the Agent Dashboard to see the pending action
 *
 * Usage:
 *   pnpm tsx scripts/test-agent-flow.ts <locationId>
 *   pnpm tsx scripts/test-agent-flow.ts <locationId> 5 "Happy Customer" "Great service!"
 *   pnpm tsx scripts/test-agent-flow.ts <locationId> 2 "Angry Customer" "Terrible experience!"
 */
async function main() {
  console.log("🚀 Testing Autonomous Agent Flow\n");

  // Parse command line arguments
  const args = process.argv.slice(2);
  const locationId = args[0];
  const starRating = args[1] ? parseInt(args[1], 10) : 3;
  const reviewerName = args[2] || `Test Reviewer ${Date.now()}`;
  const comment = args[3] || getDefaultComment(starRating);

  // Validate inputs
  if (!locationId) {
    console.error("❌ Error: Location ID is required");
    console.log("\nUsage:");
    console.log("  pnpm tsx scripts/test-agent-flow.ts <locationId>");
    console.log(
      "  pnpm tsx scripts/test-agent-flow.ts <locationId> <starRating> <reviewerName> <comment>",
    );
    console.log("\nExamples:");
    console.log(
      '  pnpm tsx scripts/test-agent-flow.ts abc-123 5 "Happy Customer" "Great service!"',
    );
    console.log(
      '  pnpm tsx scripts/test-agent-flow.ts abc-123 2 "Angry Customer" "Terrible experience!"',
    );
    console.log(
      "\n💡 Tip: To list available locations, check your database or use:",
    );
    console.log(
      "  SELECT id, location_name, autonomous_enabled FROM locations LIMIT 10;",
    );
    process.exit(1);
  }

  if (isNaN(starRating) || starRating < 1 || starRating > 5) {
    console.error("❌ Error: Star rating must be between 1 and 5");
    process.exit(1);
  }

  try {
    // Step 1: Verify location exists and has autonomous mode enabled
    console.log("📋 Step 1: Verifying location...");
    const [location] = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
        autonomousEnabled: locations.autonomousEnabled,
        accountId: locations.accountId,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(eq(locations.id, locationId))
      .limit(1);

    if (!location) {
      console.error(
        `❌ Error: Location with ID "${locationId}" not found or you don't have access to it`,
      );
      process.exit(1);
    }

    console.log(`✅ Location found: ${location.locationName || locationId}`);
    console.log(
      `   Autonomous Mode: ${location.autonomousEnabled ? "✅ Enabled" : "⚠️  Disabled"}`,
    );

    if (!location.autonomousEnabled) {
      console.warn(
        "\n⚠️  Warning: Autonomous mode is disabled for this location",
      );
      console.warn(
        "   The agent will skip processing. Enable it in Settings > Autonomous Agent",
      );
      console.warn("   Continuing anyway for testing purposes...\n");
    }

    // Step 2: Generate test review ID
    const testReviewId = `test_review_${Date.now()}_${Math.random().toString(36).substring(7)}`;

    // Step 3: Send event to Inngest
    console.log("\n📤 Step 2: Sending test review event to Inngest...");
    console.log(`   Event: app/review.created`);
    console.log(`   Location ID: ${locationId}`);
    console.log(`   Review ID: ${testReviewId}`);
    console.log(`   Star Rating: ${starRating} ⭐`);
    console.log(`   Reviewer: ${reviewerName}`);
    console.log(
      `   Comment: ${comment.substring(0, 80)}${comment.length > 80 ? "..." : ""}`,
    );

    const eventResult = await inngest.send({
      name: "app/review.created",
      data: {
        reviewId: testReviewId,
        locationId: locationId,
        starRating: starRating,
        reviewerName: reviewerName,
        comment: comment,
      },
    });

    console.log("\n✅ Event sent successfully!");
    console.log(`   Event ID: ${eventResult.ids[0] || "N/A"}`);
    console.log(`   Timestamp: ${new Date().toISOString()}`);

    // Step 4: Instructions
    console.log("\n📋 Next Steps:");
    console.log("   1. Check Inngest Dev Server: http://localhost:9288");
    console.log(`      - Look for function: "Autonomous: Handle New Review"`);
    console.log(`      - Check the execution logs for any errors`);
    console.log("\n   2. Check Agent Dashboard:");
    console.log(
      `      - Navigate to: /dashboard/locations/${locationId}/agent`,
    );
    console.log(
      `      - Look for a new pending action in the "Approval Queue"`,
    );
    console.log("\n   3. If the action appears:");
    console.log(`      - You can Approve or Reject it from the dashboard`);
    console.log(
      `      - If approved and requiresApproval=false, it will execute automatically`,
    );
    console.log("\n   4. If the action doesn't appear:");
    console.log(`      - Check Inngest logs for errors`);
    console.log(
      `      - Verify autonomous settings in: /dashboard/locations/${locationId}/settings`,
    );
    console.log(
      `      - Ensure autonomousEnabled=true and autoReplyPositive/autoReplyNegative are set`,
    );

    console.log("\n✨ Test completed successfully!\n");
  } catch (error) {
    console.error("\n❌ Error occurred:");
    if (error instanceof Error) {
      console.error(`   Message: ${error.message}`);
      console.error(`   Stack: ${error.stack}`);
    } else {
      console.error(`   Unknown error: ${JSON.stringify(error, null, 2)}`);
    }
    process.exit(1);
  }
}

/**
 * Get a default comment based on star rating
 */
function getDefaultComment(starRating: number): string {
  const comments: Record<number, string> = {
    5: "Excellent service! The staff was friendly, the food was amazing, and the atmosphere was perfect. Highly recommend!",
    4: "Great experience overall. The service was good and the food was tasty. Will definitely come back.",
    3: "It was okay. The service was decent but could be improved. The food was average. Nothing special.",
    2: "Not impressed. The service was slow and the quality wasn't great. Expected better for the price.",
    1: "Terrible experience. Poor service, cold food, and rude staff. Would not recommend to anyone.",
  };

  return comments[starRating] || comments[3];
}

// Run the script
main();
