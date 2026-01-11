/**
 * Script to delete duplicate agent actions
 * Removes duplicate actions based on locationId, actionType, and actionData key fields
 */

import { config } from "dotenv";
config({ path: ".env.local" });

import { db } from "@/lib/db";
import { agentActions } from "@/lib/db/schema";
import { eq, and, sql, or } from "drizzle-orm";

async function deleteDuplicateActions() {
  console.log("🔍 Searching for duplicate agent actions...\n");

  try {
    // ========================================================================
    // Step 1: Find and delete duplicate send_alert actions with same alertType
    // ========================================================================
    console.log("📋 Step 1: Searching for duplicate send_alert actions...");

    // Find all pending send_alert actions grouped by locationId and alertType
    // Use raw SQL query to group and find duplicates
    const duplicateAlertsResult = await db.execute(sql`
      SELECT 
        location_id,
        action_data->>'alertType' as alert_type,
        COUNT(*)::int as count,
        array_agg(id::text ORDER BY created_at)::text[] as action_ids
      FROM agent_actions
      WHERE action_type = 'send_alert'
        AND status = 'pending_approval'
        AND action_data->>'alertType' IS NOT NULL
      GROUP BY location_id, action_data->>'alertType'
      HAVING COUNT(*) > 1
    `);

    const duplicateAlerts = duplicateAlertsResult.rows || [];

    if (duplicateAlerts.length > 0) {
      console.log(
        `   Found ${duplicateAlerts.length} group(s) of duplicate alerts:\n`,
      );

      let totalDeleted = 0;

      for (const group of duplicateAlerts) {
        const locationId = group.location_id as string;
        const alertType = group.alert_type as string;
        const count = Number(group.count);
        // Parse array_agg result (comes as string like "{id1,id2,id3}")
        const actionIdsStr = group.action_ids as string;
        const actionIds = actionIdsStr
          .replace(/[{}]/g, "")
          .split(",")
          .filter(Boolean);

        console.log(
          `   📌 Location: ${locationId.substring(0, 8)}... Alert Type: ${alertType}`,
        );
        console.log(`      Found ${count} duplicate action(s)`);

        // Keep the oldest action (first in array), delete the rest
        const idsToDelete = actionIds.slice(1); // Skip first one (oldest)

        console.log(
          `      ✅ Keeping oldest action: ${actionIds[0].substring(0, 8)}...`,
        );
        console.log(`      ❌ Deleting ${idsToDelete.length} duplicate(s)...`);

        // Delete duplicate actions
        await db
          .delete(agentActions)
          .where(sql`${agentActions.id} = ANY(${idsToDelete})`);

        totalDeleted += idsToDelete.length;
        console.log(`      ✅ Deleted ${idsToDelete.length} duplicate(s)!\n`);
      }

      console.log(
        `   ✨ Total: Deleted ${totalDeleted} duplicate alert action(s)!\n`,
      );
    } else {
      console.log("   ✅ No duplicate alert actions found!\n");
    }

    // ========================================================================
    // Step 2: Find and delete duplicate reply_to_review actions with same reviewId
    // ========================================================================
    console.log(
      "📋 Step 2: Searching for duplicate reply_to_review actions...",
    );

    const duplicateRepliesResult = await db.execute(sql`
      SELECT 
        location_id,
        action_data->>'reviewId' as review_id,
        COUNT(*)::int as count,
        array_agg(id::text ORDER BY created_at)::text[] as action_ids
      FROM agent_actions
      WHERE action_type = 'reply_to_review'
        AND (status = 'pending_approval' OR status = 'approved')
        AND action_data->>'reviewId' IS NOT NULL
      GROUP BY location_id, action_data->>'reviewId'
      HAVING COUNT(*) > 1
    `);

    const duplicateReplies = duplicateRepliesResult.rows || [];

    if (duplicateReplies.length > 0) {
      console.log(
        `   Found ${duplicateReplies.length} group(s) of duplicate replies:\n`,
      );

      let totalDeleted = 0;

      for (const group of duplicateReplies) {
        const locationId = group.location_id as string;
        const reviewId = group.review_id as string;
        const count = Number(group.count);
        // Parse array_agg result (comes as string like "{id1,id2,id3}")
        const actionIdsStr = group.action_ids as string;
        const actionIds = actionIdsStr
          .replace(/[{}]/g, "")
          .split(",")
          .filter(Boolean);

        console.log(
          `   📌 Location: ${locationId.substring(0, 8)}... Review ID: ${reviewId.substring(0, 8)}...`,
        );
        console.log(`      Found ${count} duplicate action(s)`);

        // Keep the oldest action (first in array), delete the rest
        const idsToDelete = actionIds.slice(1); // Skip first one (oldest)

        console.log(
          `      ✅ Keeping oldest action: ${actionIds[0].substring(0, 8)}...`,
        );
        console.log(`      ❌ Deleting ${idsToDelete.length} duplicate(s)...`);

        // Delete duplicate actions
        await db
          .delete(agentActions)
          .where(sql`${agentActions.id} = ANY(${idsToDelete})`);

        totalDeleted += idsToDelete.length;
        console.log(`      ✅ Deleted ${idsToDelete.length} duplicate(s)!\n`);
      }

      console.log(
        `   ✨ Total: Deleted ${totalDeleted} duplicate reply action(s)!\n`,
      );
    } else {
      console.log("   ✅ No duplicate reply actions found!\n");
    }

    console.log("✨ Cleanup completed successfully!");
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
