#!/usr/bin/env tsx

/**
 * Delete Test Data
 *
 * Removes all test/fake data from the database
 */

import * as dotenv from "dotenv";
import { resolve } from "path";

// Load environment variables
dotenv.config({ path: resolve(process.cwd(), ".env.local") });
dotenv.config({ path: resolve(process.cwd(), ".env") });

import { db } from "@/lib/db";
import {
  profiles,
  googleAccounts,
  locations,
  businessDna,
  reviewDrafts,
  suggestedPosts,
} from "@/lib/db/schema";
import { eq, like } from "drizzle-orm";

async function deleteTestData() {
  try {
    console.log("🧹 Cleaning up test data from database...\n");

    // 1. Find test users (emails starting with "test-")
    const testUsers = await db
      .select()
      .from(profiles)
      .where(like(profiles.email, "test-%"));

    if (testUsers.length === 0) {
      console.log("✅ No test users found. Database is clean!");
      return;
    }

    console.log(`📋 Found ${testUsers.length} test user(s):`);
    testUsers.forEach((user, i) => {
      console.log(`   ${i + 1}. ${user.email} (${user.id})`);
    });
    console.log();

    // 2. For each test user, find related data
    for (const user of testUsers) {
      console.log(`🗑️  Deleting data for: ${user.email}`);

      // Find Google Accounts
      const accounts = await db
        .select()
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id));

      console.log(`   - Found ${accounts.length} Google account(s)`);

      // For each account, find locations
      for (const account of accounts) {
        const locs = await db
          .select()
          .from(locations)
          .where(eq(locations.accountId, account.id));

        console.log(`   - Found ${locs.length} location(s)`);

        // Delete location-related data
        for (const loc of locs) {
          // Delete review drafts
          const deletedDrafts = await db
            .delete(reviewDrafts)
            .where(eq(reviewDrafts.locationId, loc.id))
            .returning();
          console.log(`     - Deleted ${deletedDrafts.length} review drafts`);

          // Delete suggested posts
          const deletedPosts = await db
            .delete(suggestedPosts)
            .where(eq(suggestedPosts.locationId, loc.id))
            .returning();
          console.log(`     - Deleted ${deletedPosts.length} suggested posts`);

          // Delete business DNA
          const deletedDna = await db
            .delete(businessDna)
            .where(eq(businessDna.locationId, loc.id))
            .returning();
          console.log(
            `     - Deleted ${deletedDna.length} business DNA record(s)`,
          );

          // Delete location
          await db.delete(locations).where(eq(locations.id, loc.id));
          console.log(`     - Deleted location: ${loc.locationName}`);
        }

        // Delete Google Account
        await db
          .delete(googleAccounts)
          .where(eq(googleAccounts.id, account.id));
        console.log(`   - Deleted Google account: ${account.googleEmail}`);
      }

      // Delete Profile
      await db.delete(profiles).where(eq(profiles.id, user.id));
      console.log(`   - Deleted profile: ${user.email}\n`);
    }

    console.log("=".repeat(60));
    console.log("✅ Test data cleaned successfully!");
    console.log("=".repeat(60));
    console.log(`\n📊 Summary:`);
    console.log(`   - Deleted ${testUsers.length} test user(s)`);
    console.log(`   - Database is now clean`);
  } catch (error) {
    console.error("\n❌ Error:", error);
  } finally {
    process.exit(0);
  }
}

deleteTestData();
