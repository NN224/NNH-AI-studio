/**
 * Script to delete all rejected send_alert actions with low_rating_period
 */

import { config } from "dotenv";
config({ path: ".env.local" });

import { db } from "@/lib/db";
import { agentActions } from "@/lib/db/schema";
import { eq, and, sql, inArray } from "drizzle-orm";

async function deleteRejectedLowRatingAlerts() {
  console.log("🔍 Searching for all rejected low_rating_period alerts...\n");

  try {
    // Find all rejected send_alert actions with low_rating_period
    const rejectedLowRatingAlerts = await db
      .select({
        id: agentActions.id,
        locationId: agentActions.locationId,
        actionData: agentActions.actionData,
        status: agentActions.status,
        createdAt: agentActions.createdAt,
      })
      .from(agentActions)
      .where(
        and(
          eq(agentActions.actionType, "send_alert"),
          eq(agentActions.status, "rejected"),
          sql`${agentActions.actionData}->>'alertType' = 'low_rating_period'`,
        ),
      )
      .orderBy(agentActions.createdAt);

    if (rejectedLowRatingAlerts.length === 0) {
      console.log("   ✅ No rejected low_rating_period alerts found!\n");
      return;
    }

    console.log(
      `   Found ${rejectedLowRatingAlerts.length} rejected low_rating_period alert(s):\n`,
    );

    rejectedLowRatingAlerts.forEach((action, index) => {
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

    console.log(
      `\n   ❌ Deleting ${rejectedLowRatingAlerts.length} rejected alert(s)...`,
    );

    // Delete all found actions
    const idsToDelete = rejectedLowRatingAlerts.map((a) => a.id);
    await db.delete(agentActions).where(inArray(agentActions.id, idsToDelete));

    console.log(
      `   ✅ Deleted ${rejectedLowRatingAlerts.length} rejected alert(s)!\n`,
    );

    console.log("✨ Cleanup completed successfully!");
  } catch (error) {
    console.error("❌ Error deleting rejected alerts:", error);
    throw error;
  }
}

// Run the script
deleteRejectedLowRatingAlerts()
  .then(() => {
    console.log("\n✅ Script completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Script failed:", error);
    process.exit(1);
  });
