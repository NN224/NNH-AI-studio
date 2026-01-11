/**
 * Script to delete all pending send_alert actions with low_rating_period
 */

import { config } from "dotenv";
config({ path: ".env.local" });

import { db } from "@/lib/db";
import { agentActions } from "@/lib/db/schema";
import { eq, and, sql, inArray } from "drizzle-orm";

async function deleteAllLowRatingAlerts() {
  console.log("🔍 Searching for all pending low_rating_period alerts...\n");

  try {
    // Find all pending send_alert actions with low_rating_period
    const allLowRatingAlerts = await db
      .select({
        id: agentActions.id,
        locationId: agentActions.locationId,
        actionData: agentActions.actionData,
        createdAt: agentActions.createdAt,
      })
      .from(agentActions)
      .where(
        and(
          eq(agentActions.actionType, "send_alert"),
          eq(agentActions.status, "pending_approval"),
          sql`${agentActions.actionData}->>'alertType' = 'low_rating_period'`,
        ),
      )
      .orderBy(agentActions.createdAt);

    if (allLowRatingAlerts.length === 0) {
      console.log("   ✅ No pending low_rating_period alerts found!\n");
      return;
    }

    console.log(
      `   Found ${allLowRatingAlerts.length} pending low_rating_period alert(s):\n`,
    );

    allLowRatingAlerts.forEach((action, index) => {
      const actionData = action.actionData as {
        alertType?: string;
        threshold?: number;
        reviewCount?: number;
        averageRating?: string;
      };
      console.log(
        `     ${index + 1}. ${action.id.substring(0, 8)}... - ${actionData.averageRating}⭐ (${actionData.reviewCount} reviews) - Created: ${new Date(action.createdAt).toLocaleString()}`,
      );
    });

    console.log(`\n   ❌ Deleting ${allLowRatingAlerts.length} alert(s)...`);

    // Delete all found actions
    const idsToDelete = allLowRatingAlerts.map((a) => a.id);
    await db.delete(agentActions).where(inArray(agentActions.id, idsToDelete));

    console.log(`   ✅ Deleted ${allLowRatingAlerts.length} alert(s)!\n`);

    console.log("✨ Cleanup completed successfully!");
  } catch (error) {
    console.error("❌ Error deleting alerts:", error);
    throw error;
  }
}

// Run the script
deleteAllLowRatingAlerts()
  .then(() => {
    console.log("\n✅ Script completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Script failed:", error);
    process.exit(1);
  });
