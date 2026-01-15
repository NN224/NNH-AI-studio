/**
 * Check Reviews for User
 */

// Load environment variables
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { db } from "@/lib/db";
import { profiles, googleAccounts, locations, reviews } from "@/lib/db/schema";
import { eq, sql, and, desc, inArray } from "drizzle-orm";

async function checkUserReviews(email: string) {
  console.log(`\n🔍 Checking reviews for: ${email}`);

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

    if (locationIds.length === 0) {
      console.log(`\n❌ No locations found for this user`);
      process.exit(0);
    }

    // 3. Count total reviews
    const [totalReviewsData] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(reviews)
      .where(inArray(reviews.locationId, locationIds));

    const totalReviews = Number(totalReviewsData?.count || 0);

    // 4. Count unreplied reviews
    const [unrepliedData] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(reviews)
      .where(
        and(
          inArray(reviews.locationId, locationIds),
          eq(reviews.isReplied, false),
        ),
      );

    const unrepliedReviews = Number(unrepliedData?.count || 0);

    console.log(`\n📊 Review Statistics:`);
    console.log(`   - Total Reviews: ${totalReviews}`);
    console.log(`   - Unreplied Reviews: ${unrepliedReviews}`);
    console.log(`   - Replied Reviews: ${totalReviews - unrepliedReviews}`);

    // 5. Show last 5 reviews
    if (totalReviews > 0) {
      const lastReviews = await db
        .select({
          id: reviews.id,
          reviewerName: reviews.reviewerName,
          starRating: reviews.starRating,
          comment: reviews.comment,
          isReplied: reviews.isReplied,
          reviewDate: reviews.reviewDate,
        })
        .from(reviews)
        .where(inArray(reviews.locationId, locationIds))
        .orderBy(desc(reviews.reviewDate))
        .limit(5);

      console.log(`\n📝 Last 5 Reviews:`);
      lastReviews.forEach((review, i) => {
        const stars = "⭐".repeat(review.starRating || 0);
        const status = review.isReplied ? "✅ Replied" : "❌ Unreplied";
        console.log(`\n   ${i + 1}. ${review.reviewerName}`);
        console.log(`      Rating: ${stars} (${review.starRating}/5)`);
        console.log(`      Status: ${status}`);
        console.log(
          `      Date: ${review.reviewDate?.toISOString().split("T")[0]}`,
        );
        if (review.comment) {
          const preview = review.comment.substring(0, 100);
          console.log(
            `      Comment: ${preview}${review.comment.length > 100 ? "..." : ""}`,
          );
        }
      });
    }

    // 6. Recommendation
    console.log(`\n\n💡 Recommendation:`);
    if (totalReviews === 0) {
      console.log(`   ⚠️  No reviews found in database`);
      console.log(`   → You need to sync reviews first using the Reviews tab`);
      console.log(`   → Or add test reviews to the database`);
    } else if (unrepliedReviews === 0) {
      console.log(`   ⚠️  All reviews are already replied`);
      console.log(
        `   → The Onboarding will not generate drafts (no work to do)`,
      );
      console.log(`   → You can mark some reviews as unreplied to test`);
    } else {
      console.log(`   ✅ Ready for Onboarding!`);
      console.log(`   → ${unrepliedReviews} unreplied review(s) available`);
      console.log(`   → Visit Overview page to trigger onboarding`);
      console.log(`   → AI will generate drafts for up to 5 unreplied reviews`);
    }

    console.log(`\n`);
  } catch (error) {
    console.error(`\n❌ Error:`, error);
    process.exit(1);
  }
}

// CLI Entry Point
const email = process.argv[2] || "wooclubdubai@gmail.com";
checkUserReviews(email);
