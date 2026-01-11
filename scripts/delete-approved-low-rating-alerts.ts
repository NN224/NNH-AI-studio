/**
 * Script to delete all approved send_alert actions with low_rating_period
 */

import { config } from "dotenv";
config({ path: ".env.local" });

import { db } from "@/lib/db";
import { agentActions } from "@/lib/db/schema";
import { eq, and, sql, inArray } from "drizzle-orm";

async function deleteApprovedLowRatingAlerts() {
  console.log("🔍 Searching for all approved low_rating_period alerts...\n");

  try {
    // Find all approved send_alert actions with low_rating_period
    const approvedLowRatingAlerts = await db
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
          eq(agentActions.status, "approved"),
          sql`${agentActions.actionData}->>'alertType' = 'low_rating_period'`,
        ),
      )
      .orderBy(agentActions.createdAt);

    if (approvedLowRatingAlerts.length === 0) {
      console.log("   ✅ No approved low_rating_period alerts found!\n");
      return;
    }

    console.log(
      `   Found ${approvedLowRatingAlerts.length} approved low_rating_period alert(s):\n`,
    );

    approvedLowRatingAlerts.forEach((action, index) => {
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
      `\n   ❌ Deleting ${approvedLowRatingAlerts.length} approved alert(s)...`,
    );

    // Delete all found actions
    const idsToDelete = approvedLowRatingAlerts.map((a) => a.id);
    await db.delete(agentActions).where(inArray(agentActions.id, idsToDelete));

    console.log(
      `   ✅ Deleted ${approvedLowRatingAlerts.length} approved alert(s)!\n`,
    );

    console.log("✨ Cleanup completed successfully!\n");
  } catch (error) {
    console.error("❌ Error deleting approved alerts:", error);
    throw error;
  }
}

// Run the script
deleteApprovedLowRatingAlerts()
  .then(() => {
    console.log("\n✅ Script completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Script failed:", error);
    process.exit(1);
  });
