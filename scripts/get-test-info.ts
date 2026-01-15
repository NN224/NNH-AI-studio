#!/usr/bin/env tsx

/**
 * Get Test User Information
 *
 * Retrieves test user credentials and location IDs for testing
 */

import * as dotenv from "dotenv";
import { resolve } from "path";

// Load environment variables
dotenv.config({ path: resolve(process.cwd(), ".env.local") });
dotenv.config({ path: resolve(process.cwd(), ".env") });

import { db } from "@/lib/db";
import { profiles, googleAccounts, locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

async function getTestInfo() {
  try {
    console.log("🔍 Searching for test user: nn7@tuta.io\n");

    // 1. Find user profile
    const [user] = await db
      .select({
        id: profiles.id,
        email: profiles.email,
        fullName: profiles.fullName,
        subscriptionTier: profiles.subscriptionTier,
      })
      .from(profiles)
      .where(eq(profiles.email, "nn7@tuta.io"))
      .limit(1);

    if (!user) {
      console.error("❌ User not found: nn7@tuta.io");
      console.log("\n💡 Available users:");

      const allUsers = await db
        .select({
          id: profiles.id,
          email: profiles.email,
          fullName: profiles.fullName,
        })
        .from(profiles)
        .limit(10);

      console.table(allUsers);
      return;
    }

    console.log("✅ User found:");
    console.log(`   ID: ${user.id}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Name: ${user.fullName}`);
    console.log(`   Tier: ${user.subscriptionTier}`);

    // 2. Find Google Accounts
    const accounts = await db
      .select()
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id));

    console.log(`\n📧 Google Accounts (${accounts.length}):`);
    accounts.forEach((acc, i) => {
      console.log(
        `   ${i + 1}. ${acc.googleEmail} (${acc.accountName || "N/A"})`,
      );
      console.log(`      ID: ${acc.id}`);
    });

    // 3. Find Locations
    if (accounts.length > 0) {
      const locs = await db
        .select()
        .from(locations)
        .where(eq(locations.accountId, accounts[0].id));

      console.log(`\n📍 Locations (${locs.length}):`);
      locs.forEach((loc, i) => {
        console.log(`   ${i + 1}. ${loc.locationName}`);
        console.log(`      ID: ${loc.id}`);
        console.log(`      Google ID: ${loc.googleLocationId}`);
      });

      // 4. Print .env format
      console.log("\n" + "=".repeat(60));
      console.log("📋 TEST CREDENTIALS (.env format):");
      console.log("=".repeat(60));
      console.log(`\nTEST_USER_EMAIL="${user.email}"`);
      console.log(
        `TEST_USER_PASSWORD="[Password not stored in DB - check Supabase Auth]"`,
      );

      if (locs.length > 0) {
        console.log(`TEST_LOCATION_ID="${locs[0].id}"`);
        console.log(`TEST_LOCATION_NAME="${locs[0].locationName}"`);
      }

      console.log("\n" + "=".repeat(60));
    } else {
      console.log("\n⚠️ No Google Accounts found for this user");
    }
  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    process.exit(0);
  }
}

getTestInfo();
