/**
 * Script to delete duplicate agent actions (simplified version)
 * Finds and deletes duplicate send_alert actions with same alertType
 */

import { config } from "dotenv";
config({ path: ".env.local" });

import { db } from "@/lib/db";
import { agentActions } from "@/lib/db/schema";
import { eq, and, sql, inArray } from "drizzle-orm";

async function deleteDuplicateActions() {
  console.log("🔍 Searching for duplicate agent actions...\n");

  try {
    // ========================================================================
    // Step 1: Find all pending send_alert actions with low_rating_period
    // ========================================================================
    console.log(
      "📋 Step 1: Finding all pending send_alert actions with low_rating_period...\n",
    );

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

    console.log(
      `   Found ${allLowRatingAlerts.length} action(s) with low_rating_period:\n`,
    );

    if (allLowRatingAlerts.length === 0) {
      console.log("   ✅ No actions found!\n");
      return;
    }

    // Group by locationId and actionData (check if same alertType, threshold, reviewCount, averageRating)
    const grouped: Record<string, typeof allLowRatingAlerts> = {};

    for (const action of allLowRatingAlerts) {
      const locationId = action.locationId;
      const actionData = action.actionData as {
        alertType?: string;
        threshold?: number;
        reviewCount?: number;
        averageRating?: string;
      };

      // Create a unique key for grouping: locationId + alertType + threshold + reviewCount + averageRating
      const key = `${locationId}-${actionData.alertType}-${actionData.threshold}-${actionData.reviewCount}-${actionData.averageRating}`;

      if (!grouped[key]) {
        grouped[key] = [];
      }
      grouped[key].push(action);
    }

    // Find groups with duplicates (more than 1 action)
    const duplicateGroups = Object.entries(grouped).filter(
      ([_, actions]) => actions.length > 1,
    );

    if (duplicateGroups.length === 0) {
      console.log("   ✅ No duplicate groups found!\n");
      return;
    }

    console.log(
      `   Found ${duplicateGroups.length} group(s) with duplicates:\n`,
    );

    let totalDeleted = 0;

    for (const [key, actions] of duplicateGroups) {
      const [locationId] = key.split("-");
      const firstAction = actions[0];
      const duplicates = actions.slice(1); // Keep oldest, delete rest

      console.log(`   📌 Location: ${locationId.substring(0, 8)}...`);
      console.log(
        `      Found ${actions.length} duplicate action(s) (same alertType, threshold, reviewCount, averageRating)`,
      );
      console.log(
        `      ✅ Keeping oldest: ${firstAction.id.substring(0, 8)}... (created: ${new Date(firstAction.createdAt).toLocaleString()})`,
      );
      console.log(`      ❌ Deleting ${duplicates.length} duplicate(s)...`);

      // Delete duplicate actions
      const idsToDelete = duplicates.map((a) => a.id);
      await db
        .delete(agentActions)
        .where(inArray(agentActions.id, idsToDelete));

      duplicates.forEach((action) => {
        console.log(
          `         - ${action.id.substring(0, 8)}... (created: ${new Date(action.createdAt).toLocaleString()})`,
        );
      });

      totalDeleted += duplicates.length;
      console.log(`      ✅ Deleted ${duplicates.length} duplicate(s)!\n`);
    }

    console.log(`✨ Total: Deleted ${totalDeleted} duplicate action(s)!\n`);
  } catch (error) {
    console.error("❌ Error deleting duplicate actions:", error);
    throw error;
  }
}

// Run the script
deleteDuplicateActions()
  .then(() => {
    console.log("\n✅ Script completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Script failed:", error);
    process.exit(1);
  });
