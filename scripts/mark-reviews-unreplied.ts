/**
 * Mark Reviews as Unreplied
 *
 * This script marks all (or some) reviews as unreplied for testing purposes.
 * This allows testing the Onboarding flow which generates AI drafts.
 */

// Load environment variables
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { db } from "@/lib/db";
import { profiles, googleAccounts, locations, reviews } from "@/lib/db/schema";
import { eq, inArray, sql } from "drizzle-orm";

async function markReviewsUnreplied(email: string, count: number = 5) {
  console.log(`\n🔄 Marking reviews as unreplied for: ${email}`);
  console.log(`   Target: ${count} review(s)\n`);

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
      console.log(`   - ${loc.name}`);
    });

    if (locationIds.length === 0) {
      console.log(`\n❌ No locations found for this user`);
      process.exit(1);
    }

    // 3. Get reviews (most recent first)
    const allReviews = await db
      .select({
        id: reviews.id,
        reviewerName: reviews.reviewerName,
        starRating: reviews.starRating,
        isReplied: reviews.isReplied,
      })
      .from(reviews)
      .where(inArray(reviews.locationId, locationIds))
      .orderBy(sql`${reviews.reviewDate} DESC`)
      .limit(count);

    if (allReviews.length === 0) {
      console.log(`\n❌ No reviews found`);
      process.exit(0);
    }

    console.log(`\n📝 Found ${allReviews.length} review(s)`);
    console.log(`\n🔄 Marking as unreplied...\n`);

    // 4. Mark reviews as unreplied
    const reviewIds = allReviews.map((r) => r.id);

    await db
      .update(reviews)
      .set({
        isReplied: false,
        replyText: null,
        replyUpdateTime: null,
        updatedAt: new Date(),
      })
      .where(inArray(reviews.id, reviewIds));

    // 5. Show results
    console.log(
      `✅ Successfully marked ${allReviews.length} review(s) as unreplied:\n`,
    );

    allReviews.forEach((review, i) => {
      const stars = "⭐".repeat(review.starRating || 0);
      const wasReplied = review.isReplied
        ? "(was replied)"
        : "(was already unreplied)";
      console.log(`   ${i + 1}. ${review.reviewerName} ${stars} ${wasReplied}`);
    });

    console.log(`\n🎉 Done!`);
    console.log(`\n💡 Next Steps:`);
    console.log(`   1. Visit the Overview page`);
    console.log(`   2. You should see the Onboarding screen`);
    console.log(`   3. Click "⚡ Start AI Analysis"`);
    console.log(
      `   4. AI will generate up to ${Math.min(count, 5)} reply drafts`,
    );
    console.log(`\n`);
  } catch (error) {
    console.error(`\n❌ Error:`, error);
    process.exit(1);
  }
}

// CLI Entry Point
const email = process.argv[2] || "wooclubdubai@gmail.com";
const count = parseInt(process.argv[3] || "5", 10);

if (count < 1 || count > 20) {
  console.error(`\n❌ Count must be between 1 and 20\n`);
  process.exit(1);
}

markReviewsUnreplied(email, count);
