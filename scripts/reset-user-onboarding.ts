/**
 * Reset User for Onboarding Testing
 *
 * This script safely deletes AI-generated content for a specific user
 * to allow testing the Day 0 Onboarding experience.
 *
 * Usage:
 *   pnpm tsx scripts/reset-user-onboarding.ts wooclubdubai@gmail.com
 */

// Load environment variables
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { db } from "@/lib/db";
import {
  profiles,
  googleAccounts,
  locations,
  reviewDrafts,
  suggestedPosts,
  userPreferences,
  notificationSettings,
  businessDna,
} from "@/lib/db/schema";
import { eq, inArray, sql } from "drizzle-orm";

// ============================================================================
// Main Function
// ============================================================================

async function resetUserOnboarding(email: string) {
  console.log(`\n🔍 Looking for user: ${email}`);

  try {
    // 1. Find user
    const [user] = await db
      .select({ id: profiles.id, email: profiles.email })
      .from(profiles)
      .where(eq(profiles.email, email))
      .limit(1);

    if (!user) {
      console.error(`❌ User not found: ${email}`);
      process.exit(1);
    }

    console.log(`✅ Found user: ${user.id}`);

    // 2. Find user's locations
    const userLocations = await db
      .select({ id: locations.id, name: locations.locationName })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(eq(googleAccounts.profileId, user.id));

    const locationIds = userLocations.map((l) => l.id);

    console.log(`\n📍 Found ${userLocations.length} location(s):`);
    userLocations.forEach((loc) => {
      console.log(`   - ${loc.name} (${loc.id})`);
    });

    // 3. Count records to delete
    console.log(`\n📊 Counting records to delete...`);

    let reviewDraftsCount = 0;
    let suggestedPostsCount = 0;
    let userPreferencesCount = 0;
    let notificationSettingsCount = 0;

    if (locationIds.length > 0) {
      const [drafts] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(reviewDrafts)
        .where(inArray(reviewDrafts.locationId, locationIds));
      reviewDraftsCount = Number(drafts?.count || 0);

      const [posts] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(suggestedPosts)
        .where(inArray(suggestedPosts.locationId, locationIds));
      suggestedPostsCount = Number(posts?.count || 0);
    }

    const [prefs] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(userPreferences)
      .where(eq(userPreferences.userId, user.id));
    userPreferencesCount = Number(prefs?.count || 0);

    const [settings] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(notificationSettings)
      .where(eq(notificationSettings.userId, user.id));
    notificationSettingsCount = Number(settings?.count || 0);

    console.log(`   - Review Drafts: ${reviewDraftsCount}`);
    console.log(`   - Suggested Posts: ${suggestedPostsCount}`);
    console.log(`   - User Preferences: ${userPreferencesCount}`);
    console.log(`   - Notification Settings: ${notificationSettingsCount}`);

    const totalRecords =
      reviewDraftsCount +
      suggestedPostsCount +
      userPreferencesCount +
      notificationSettingsCount;

    if (totalRecords === 0) {
      console.log(
        `\n✨ User is already in clean state (no AI-generated content)`,
      );
      process.exit(0);
    }

    // 4. Confirm deletion
    console.log(`\n⚠️  WARNING: About to delete ${totalRecords} records`);
    console.log(`This will reset the user to Day 0 state for testing.\n`);

    // Auto-proceed (no confirmation needed in script)
    console.log(`🗑️  Deleting AI-generated content...\n`);

    // 5. Delete records
    let deleted = 0;

    if (locationIds.length > 0) {
      // Delete review drafts
      if (reviewDraftsCount > 0) {
        await db
          .delete(reviewDrafts)
          .where(inArray(reviewDrafts.locationId, locationIds));
        deleted += reviewDraftsCount;
        console.log(`   ✅ Deleted ${reviewDraftsCount} review drafts`);
      }

      // Delete suggested posts
      if (suggestedPostsCount > 0) {
        await db
          .delete(suggestedPosts)
          .where(inArray(suggestedPosts.locationId, locationIds));
        deleted += suggestedPostsCount;
        console.log(`   ✅ Deleted ${suggestedPostsCount} suggested posts`);
      }
    }

    // Delete user preferences
    if (userPreferencesCount > 0) {
      await db
        .delete(userPreferences)
        .where(eq(userPreferences.userId, user.id));
      deleted += userPreferencesCount;
      console.log(`   ✅ Deleted ${userPreferencesCount} user preferences`);
    }

    // Delete notification settings
    if (notificationSettingsCount > 0) {
      await db
        .delete(notificationSettings)
        .where(eq(notificationSettings.userId, user.id));
      deleted += notificationSettingsCount;
      console.log(
        `   ✅ Deleted ${notificationSettingsCount} notification settings`,
      );
    }

    console.log(`\n🎉 Successfully deleted ${deleted} records!`);
    console.log(`\n✨ User ${email} is now in Day 0 state`);
    console.log(`🚀 Visit Overview page to see the Onboarding experience!\n`);
  } catch (error) {
    console.error(`\n❌ Error:`, error);
    process.exit(1);
  }
}

// ============================================================================
// CLI Entry Point
// ============================================================================

const email = process.argv[2];

if (!email) {
  console.error(`
❌ Error: Email required

Usage:
  pnpm tsx scripts/reset-user-onboarding.ts <email>

Example:
  pnpm tsx scripts/reset-user-onboarding.ts wooclubdubai@gmail.com
  `);
  process.exit(1);
}

// Validate email format
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
if (!emailRegex.test(email)) {
  console.error(`❌ Invalid email format: ${email}`);
  process.exit(1);
}

resetUserOnboarding(email);
