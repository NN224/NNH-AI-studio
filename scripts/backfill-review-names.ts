#!/usr/bin/env tsx
/**
 * Backfill google_review_name for existing reviews
 * Run: npx tsx scripts/backfill-review-names.ts
 */

import { db } from "@/lib/db";
import { reviews, locations, googleAccounts } from "@/lib/db/schema";
import { eq, isNull, or } from "drizzle-orm";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

async function backfillReviewNames() {
  console.log("🔄 Starting backfill of google_review_name...\n");

  // Get all reviews without google_review_name
  const reviewsToUpdate = await db
    .select({
      id: reviews.id,
      googleReviewId: reviews.googleReviewId,
      locationId: reviews.locationId,
    })
    .from(reviews)
    .where(
      or(isNull(reviews.googleReviewName), eq(reviews.googleReviewName, "")),
    );

  console.log(`📊 Found ${reviewsToUpdate.length} reviews to update\n`);

  if (reviewsToUpdate.length === 0) {
    console.log("✅ All reviews already have google_review_name");
    process.exit(0);
  }

  let updated = 0;
  let failed = 0;

  for (const review of reviewsToUpdate) {
    try {
      // Get location
      const location = await db
        .select({
          googleLocationId: locations.googleLocationId,
          accountId: locations.accountId,
        })
        .from(locations)
        .where(eq(locations.id, review.locationId))
        .limit(1);

      if (location.length === 0) {
        console.log(`  ⚠️  Location not found for review ${review.id}`);
        failed++;
        continue;
      }

      // Get account
      const account = await db
        .select({
          googleAccountId: googleAccounts.googleAccountId,
        })
        .from(googleAccounts)
        .where(eq(googleAccounts.id, location[0].accountId))
        .limit(1);

      if (account.length === 0) {
        console.log(`  ⚠️  Account not found for review ${review.id}`);
        failed++;
        continue;
      }

      // Build full review name
      const accountId = account[0].googleAccountId.replace(/^accounts\//, "");
      const locationId = location[0].googleLocationId.replace(
        /^locations\//,
        "",
      );
      const googleReviewName = `accounts/${accountId}/locations/${locationId}/reviews/${review.googleReviewId}`;

      // Update review
      await db
        .update(reviews)
        .set({ googleReviewName })
        .where(eq(reviews.id, review.id));

      updated++;

      if (updated % 10 === 0) {
        console.log(
          `  ✓ Updated ${updated}/${reviewsToUpdate.length} reviews...`,
        );
      }
    } catch (error) {
      // Use separate arguments to avoid format string injection
      console.error("  ❌ Error updating review:", review.id, error);
      failed++;
    }
  }

  console.log(`\n✅ Backfill complete!`);
  console.log(`   Updated: ${updated}`);
  console.log(`   Failed: ${failed}`);
  console.log(`   Total: ${reviewsToUpdate.length}\n`);

  process.exit(0);
}

backfillReviewNames().catch((error) => {
  console.error("❌ Fatal error:", error);
  process.exit(1);
});
