// scripts/list-locations.ts
// Helper script to list available locations for testing
// Usage: pnpm tsx scripts/list-locations.ts

import { config } from "dotenv";
config({ path: ".env.local" });

import { db } from "@/lib/db";
import { locations, googleAccounts } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

/**
 * List all available locations with their IDs and autonomous settings
 * Useful for finding a location ID to use with test-agent-flow.ts
 */
async function main() {
  console.log("📋 Listing Available Locations...\n");

  try {
    // Get all locations with their settings
    const allLocations = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
        autonomousEnabled: locations.autonomousEnabled,
        accountId: locations.accountId,
        profileId: googleAccounts.profileId,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .orderBy(desc(locations.createdAt))
      .limit(20); // Limit to 20 most recent locations

    if (allLocations.length === 0) {
      console.log("❌ No locations found in the database");
      console.log("   Create a location first by connecting a Google account");
      process.exit(0);
    }

    console.log(`✅ Found ${allLocations.length} location(s):\n`);

    // Group by autonomous status
    const enabled = allLocations.filter((loc) => loc.autonomousEnabled);
    const disabled = allLocations.filter((loc) => !loc.autonomousEnabled);

    if (enabled.length > 0) {
      console.log("🤖 Autonomous Mode ENABLED:");
      console.log("─".repeat(80));
      enabled.forEach((location, index) => {
        console.log(
          `\n${index + 1}. ${location.locationName || "Unnamed Location"}`,
        );
        console.log(`   ID: ${location.id}`);
        console.log(`   Status: ✅ Autonomous Enabled`);
        console.log(`   Test Command:`);
        console.log(
          `   pnpm tsx scripts/test-agent-flow.ts ${location.id} 3 "Test Reviewer" "Test review comment"`,
        );
      });
      console.log("");
    }

    if (disabled.length > 0) {
      console.log("⏸️  Autonomous Mode DISABLED:");
      console.log("─".repeat(80));
      disabled.forEach((location, index) => {
        console.log(
          `\n${index + 1}. ${location.locationName || "Unnamed Location"}`,
        );
        console.log(`   ID: ${location.id}`);
        console.log(
          `   Status: ⚠️  Autonomous Disabled (will skip processing)`,
        );
        console.log(`   Test Command:`);
        console.log(
          `   pnpm tsx scripts/test-agent-flow.ts ${location.id} 3 "Test Reviewer" "Test review comment"`,
        );
      });
      console.log("");
    }

    // Summary
    console.log("📊 Summary:");
    console.log(`   Total Locations: ${allLocations.length}`);
    console.log(`   Autonomous Enabled: ${enabled.length}`);
    console.log(`   Autonomous Disabled: ${disabled.length}`);

    // Quick copy command
    if (enabled.length > 0) {
      const firstEnabled = enabled[0];
      console.log(`\n💡 Quick Test (copy & paste):`);
      console.log(
        `   pnpm tsx scripts/test-agent-flow.ts ${firstEnabled.id} 3 "Test Reviewer" "Test review for autonomous agent"`,
      );
    } else if (disabled.length > 0) {
      const firstDisabled = disabled[0];
      console.log(
        `\n💡 Quick Test (copy & paste - note: autonomous is disabled):`,
      );
      console.log(
        `   pnpm tsx scripts/test-agent-flow.ts ${firstDisabled.id} 3 "Test Reviewer" "Test review comment"`,
      );
      console.log(`\n⚠️  Remember to enable autonomous mode first:`);
      console.log(`   /dashboard/locations/${firstDisabled.id}/settings`);
    }

    console.log("\n✨ Listing completed!\n");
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

// Run the script
main();
