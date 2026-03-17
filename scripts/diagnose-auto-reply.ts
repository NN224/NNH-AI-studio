// scripts/diagnose-auto-reply.ts
// Run with: npx tsx scripts/diagnose-auto-reply.ts <locationId>
//
// This script checks every step in the auto-reply pipeline to find
// exactly where things are failing.

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { eq, desc, and, sql } from "drizzle-orm";
import {
  locations,
  reviews,
  googleAccounts,
  agentActions,
  businessDna,
} from "../lib/db/schema";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("❌ DATABASE_URL not set. Run: source .env.local");
  process.exit(1);
}

const locationId = process.argv[2];
if (!locationId) {
  console.error(
    "❌ Usage: npx tsx scripts/diagnose-auto-reply.ts <locationId>",
  );
  console.error("   Find locationId from the dashboard URL or database.");
  process.exit(1);
}

const client = postgres(DATABASE_URL);
const db = drizzle(client);

async function diagnose() {
  console.log("\n🔍 NNH AI Studio — Auto-Reply Diagnostic");
  console.log("==========================================");
  console.log(`📍 Location ID: ${locationId}`);
  console.log(`⏰ Time: ${new Date().toISOString()}\n`);

  // ─── CHECK 1: Location exists + autonomous settings ────────────
  console.log("━━━ CHECK 1: Location & Autonomous Settings ━━━");

  const [location] = await db
    .select({
      id: locations.id,
      locationName: locations.locationName,
      accountId: locations.accountId,
      autonomousEnabled: locations.autonomousEnabled,
      autonomousSettings: locations.autonomousSettings,
      lastSyncAt: locations.lastSyncAt,
      lastSyncStatus: locations.lastSyncStatus,
      lastSyncError: locations.lastSyncError,
    })
    .from(locations)
    .where(eq(locations.id, locationId))
    .limit(1);

  if (!location) {
    console.error("❌ FATAL: Location not found!");
    process.exit(1);
  }

  console.log(`   Business: ${location.locationName}`);
  console.log(`   Account ID: ${location.accountId}`);
  console.log(`   Last Sync: ${location.lastSyncAt?.toISOString() ?? "NEVER"}`);
  console.log(`   Sync Status: ${location.lastSyncStatus ?? "unknown"}`);
  if (location.lastSyncError) {
    console.log(`   ⚠️  Sync Error: ${location.lastSyncError}`);
  }

  // Check autonomousEnabled
  if (!location.autonomousEnabled) {
    console.log("\n❌ PROBLEM FOUND: autonomousEnabled = false");
    console.log("   → Auto-reply is DISABLED for this location.");
    console.log("   → Fix: Enable auto-reply from the Reviews dashboard.");
    await cleanup();
    return;
  }
  console.log(`   ✅ autonomousEnabled = true`);

  // Check autonomousSettings
  const settings = location.autonomousSettings;
  if (!settings) {
    console.log("\n❌ PROBLEM FOUND: autonomousSettings = null");
    console.log("   → autonomousEnabled is true BUT settings object is null!");
    console.log("   → The handler will SKIP all reviews because it checks:");
    console.log("      if (!autonomousEnabled || settings === null) → skip");
    console.log("   → Fix: Re-save auto-reply settings from the UI, or run:");
    console.log(
      `      UPDATE locations SET autonomous_settings = '{"autoReplyPositive":true,"autoReplyNegative":true,"monitorRatings":false,"createTickets":false,"notifyOnAnomaly":false,"maxActionsPerDay":50,"requireApprovalFor":["negative_reply"]}' WHERE id = '${locationId}';`,
    );
    await cleanup();
    return;
  }

  console.log(`   autoReplyPositive: ${settings.autoReplyPositive}`);
  console.log(`   autoReplyNegative: ${settings.autoReplyNegative}`);

  if (!settings.autoReplyPositive && !settings.autoReplyNegative) {
    console.log(
      "\n❌ PROBLEM FOUND: Both autoReplyPositive AND autoReplyNegative are false",
    );
    console.log(
      "   → No reviews will get auto-replies regardless of star rating.",
    );
    await cleanup();
    return;
  }
  console.log(`   ✅ Settings OK`);

  // ─── CHECK 2: Google Account status ────────────────────────────
  console.log("\n━━━ CHECK 2: Google Account Status ━━━");

  const [account] = await db
    .select({
      id: googleAccounts.id,
      googleAccountId: googleAccounts.googleAccountId,
      status: googleAccounts.status,
      tokenExpiresAt: googleAccounts.tokenExpiresAt,
      accessToken: googleAccounts.accessToken,
      refreshToken: googleAccounts.refreshToken,
    })
    .from(googleAccounts)
    .where(eq(googleAccounts.id, location.accountId))
    .limit(1);

  if (!account) {
    console.log("❌ PROBLEM FOUND: Google account not found!");
    await cleanup();
    return;
  }

  console.log(`   Status: ${account.status}`);
  console.log(
    `   Token Expires: ${account.tokenExpiresAt?.toISOString() ?? "unknown"}`,
  );
  console.log(`   Has Access Token: ${Boolean(account.accessToken)}`);
  console.log(`   Has Refresh Token: ${Boolean(account.refreshToken)}`);

  if (account.status === "disconnected" || account.status === "expired") {
    console.log(`\n❌ PROBLEM FOUND: Account status is "${account.status}"`);
    console.log("   → The handler cannot post replies to Google.");
    console.log("   → Fix: Reconnect the Google account from the dashboard.");
    await cleanup();
    return;
  }

  if (!account.refreshToken) {
    console.log("\n❌ PROBLEM FOUND: No refresh token!");
    console.log("   → Cannot refresh expired access tokens.");
    console.log("   → Fix: Reconnect the Google account.");
    await cleanup();
    return;
  }
  console.log("   ✅ Account OK");

  // ─── CHECK 3: Business DNA ─────────────────────────────────────
  console.log("\n━━━ CHECK 3: Business DNA ━━━");

  const [dna] = await db
    .select({ id: businessDna.id })
    .from(businessDna)
    .where(eq(businessDna.locationId, locationId))
    .limit(1);

  if (!dna) {
    console.log("   ⚠️  WARNING: No Business DNA found.");
    console.log(
      "   → AI replies will use generic templates (still works, but less personalized).",
    );
  } else {
    console.log("   ✅ Business DNA exists");
  }

  // ─── CHECK 4: Recent reviews ───────────────────────────────────
  console.log("\n━━━ CHECK 4: Recent Reviews (last 24h) ━━━");

  const recentReviews = await db
    .select({
      id: reviews.id,
      reviewerName: reviews.reviewerName,
      starRating: reviews.starRating,
      comment: reviews.comment,
      isReplied: reviews.isReplied,
      reply: reviews.reply,
      reviewDate: reviews.reviewDate,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .where(eq(reviews.locationId, locationId))
    .orderBy(desc(reviews.createdAt))
    .limit(10);

  if (recentReviews.length === 0) {
    console.log("❌ PROBLEM FOUND: No reviews in database for this location!");
    console.log(
      "   → Either reviews haven't been synced, or the sync is failing.",
    );
    console.log(
      "   → Check: Is the cron scheduler running? Check Inngest dashboard.",
    );
    await cleanup();
    return;
  }

  console.log(`   Total recent reviews: ${recentReviews.length}`);
  console.log("   ---");

  for (const review of recentReviews.slice(0, 5)) {
    const rating = review.starRating ?? 0;
    const isPositive = rating >= 4;
    const wouldAutoReply = isPositive
      ? settings.autoReplyPositive
      : settings.autoReplyNegative;

    console.log(
      `   ⭐ ${rating}/5 by "${review.reviewerName}" (${review.reviewDate?.toISOString().split("T")[0] ?? "?"})`,
    );
    console.log(`      DB created: ${review.createdAt?.toISOString() ?? "?"}`);
    console.log(`      isReplied: ${review.isReplied}`);
    console.log(`      Has reply text: ${Boolean(review.reply)}`);
    console.log(
      `      Would auto-reply: ${wouldAutoReply} (${isPositive ? "positive → autoReplyPositive" : "negative → autoReplyNegative"})`,
    );

    if (!review.isReplied && !review.reply && !wouldAutoReply) {
      console.log(
        `      ⚠️  This review won't get auto-reply because ${isPositive ? "autoReplyPositive" : "autoReplyNegative"} = false`,
      );
    }
    if (!review.isReplied && !review.reply && wouldAutoReply) {
      console.log(`      ❌ UNREPLIED — should have been auto-replied!`);
    }
    console.log("   ---");
  }

  // ─── CHECK 5: Agent Actions (auto-reply attempts) ──────────────
  console.log("\n━━━ CHECK 5: Agent Actions (auto-reply attempts) ━━━");

  const recentActions = await db
    .select({
      id: agentActions.id,
      actionType: agentActions.actionType,
      status: agentActions.status,
      reasoning: agentActions.reasoning,
      createdAt: agentActions.createdAt,
      executedAt: agentActions.executedAt,
      actionData: agentActions.actionData,
    })
    .from(agentActions)
    .where(
      and(
        eq(agentActions.locationId, locationId),
        eq(agentActions.actionType, "reply_to_review"),
      ),
    )
    .orderBy(desc(agentActions.createdAt))
    .limit(10);

  if (recentActions.length === 0) {
    console.log("   ❌ ZERO agent actions found for reply_to_review!");
    console.log(
      "   → This means handle-new-review NEVER ran successfully for this location.",
    );
    console.log("   → Possible causes:");
    console.log(
      "      1. sync-reviews never dispatched app/review.created event",
    );
    console.log(
      "      2. The review was already in DB when auto-reply was enabled",
    );
    console.log("      3. Inngest isn't running or webhook isn't connected");
    console.log("      4. The handler errored before creating an agentAction");
  } else {
    console.log(`   Found ${recentActions.length} auto-reply actions:`);
    for (const action of recentActions.slice(0, 5)) {
      console.log(`   ---`);
      console.log(`   Status: ${action.status}`);
      console.log(`   Created: ${action.createdAt?.toISOString() ?? "?"}`);
      console.log(
        `   Executed: ${action.executedAt?.toISOString() ?? "not yet"}`,
      );
      console.log(
        `   Reasoning: ${action.reasoning?.substring(0, 100) ?? "none"}`,
      );
    }
  }

  // ─── CHECK 6: Sync timing ─────────────────────────────────────
  console.log("\n━━━ CHECK 6: Sync Timing Analysis ━━━");

  const now = new Date();
  const lastSync = location.lastSyncAt;

  if (!lastSync) {
    console.log("   ❌ PROBLEM: Location has NEVER been synced!");
    console.log("   → Reviews were never pulled from Google.");
  } else {
    const minutesSinceSync = Math.round(
      (now.getTime() - lastSync.getTime()) / 60000,
    );
    console.log(`   Last sync: ${minutesSinceSync} minutes ago`);

    if (minutesSinceSync > 120) {
      console.log("   ❌ PROBLEM: Last sync was over 2 hours ago!");
      console.log("   → The hourly cron might not be running.");
      console.log("   → Check Inngest dashboard for cron-scheduler function.");
    } else if (minutesSinceSync > 70) {
      console.log(
        "   ⚠️  WARNING: Last sync was over 70 minutes ago (should be ~60 max).",
      );
    } else {
      console.log("   ✅ Sync timing looks normal");
    }
  }

  // Find unreplied reviews that SHOULD have been replied to
  const unrepliedThatShouldBeReplied = recentReviews.filter((r) => {
    if (r.isReplied || r.reply) return false;
    const rating = r.starRating ?? 0;
    const isPositive = rating >= 4;
    return isPositive ? settings.autoReplyPositive : settings.autoReplyNegative;
  });

  // ─── SUMMARY ───────────────────────────────────────────────────
  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("📋 DIAGNOSIS SUMMARY");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

  console.log(`   Location: ${location.locationName}`);
  console.log(
    `   Autonomous: ${location.autonomousEnabled ? "✅ Enabled" : "❌ Disabled"}`,
  );
  console.log(`   Settings: ${settings ? "✅ Present" : "❌ NULL"}`);
  console.log(
    `   Positive Auto-Reply: ${settings?.autoReplyPositive ? "✅" : "❌"}`,
  );
  console.log(
    `   Negative Auto-Reply: ${settings?.autoReplyNegative ? "✅" : "❌"}`,
  );
  console.log(
    `   Google Account: ${account.status === "connected" ? "✅ Connected" : "❌ " + account.status}`,
  );
  console.log(`   Business DNA: ${dna ? "✅ Present" : "⚠️ Missing"}`);
  console.log(
    `   Last Sync: ${lastSync ? `${Math.round((now.getTime() - lastSync.getTime()) / 60000)} min ago` : "❌ NEVER"}`,
  );
  console.log(
    `   Agent Actions: ${recentActions.length > 0 ? `${recentActions.length} found` : "❌ ZERO"}`,
  );
  console.log(
    `   Unreplied (should be replied): ${unrepliedThatShouldBeReplied.length}`,
  );

  if (unrepliedThatShouldBeReplied.length > 0) {
    console.log(
      "\n   ⚠️  UNREPLIED REVIEWS THAT SHOULD HAVE BEEN AUTO-REPLIED:",
    );
    for (const r of unrepliedThatShouldBeReplied) {
      console.log(
        `      - ${r.starRating}★ by "${r.reviewerName}" (${r.createdAt?.toISOString() ?? "?"})`,
      );
    }
  }

  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("🔧 NEXT STEPS");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
  console.log(
    "   1. Check Inngest Dashboard for handle-new-review-auto-reply events",
  );
  console.log("   2. Check Inngest Dashboard for cron-scheduler runs");
  console.log(
    "   3. Share the output of this script and I'll tell you exactly what to fix\n",
  );

  await cleanup();
}

async function cleanup() {
  await client.end();
}

diagnose().catch((err) => {
  console.error("\n❌ Script error:", err);
  client.end();
  process.exit(1);
});
