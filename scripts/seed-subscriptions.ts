/**
 * Seed script to create test subscription data for Revenue Dashboard
 * Run with: npx tsx scripts/seed-subscriptions.ts
 */

import { db } from "../lib/db";
import { profiles, subscriptions } from "../lib/db/schema";
import { eq } from "drizzle-orm";

async function seedSubscriptions() {
  console.log("🌱 Seeding subscription data...");

  try {
    // Get first 5 profiles to add subscriptions
    const testProfiles = await db.select().from(profiles).limit(5);

    if (testProfiles.length === 0) {
      console.log("❌ No profiles found. Please create some users first.");
      return;
    }

    console.log(`Found ${testProfiles.length} profiles to seed`);

    // Subscription tiers with amounts (monthly)
    const tiers = [
      { tier: "starter" as const, amount: 29 },
      { tier: "pro" as const, amount: 99 },
      { tier: "agency" as const, amount: 299 },
    ];

    // Create subscriptions for each profile
    for (let i = 0; i < testProfiles.length; i++) {
      const profile = testProfiles[i];
      const tierData = tiers[i % tiers.length];

      // Check if subscription already exists
      const existing = await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.profileId, profile.id))
        .limit(1);

      if (existing.length > 0) {
        console.log(`⏭️  Subscription already exists for ${profile.email}`);
        continue;
      }

      const now = new Date();
      const nextMonth = new Date(now);
      nextMonth.setMonth(nextMonth.getMonth() + 1);

      await db.insert(subscriptions).values({
        profileId: profile.id,
        stripeSubscriptionId: `sub_test_${Date.now()}_${i}`,
        stripeCustomerId: `cus_test_${Date.now()}_${i}`,
        stripePriceId: `price_${tierData.tier}`,
        status: i === testProfiles.length - 1 ? "canceled" : "active",
        tier: tierData.tier,
        amount: tierData.amount,
        currentPeriodStart: now,
        currentPeriodEnd: nextMonth,
        cancelAtPeriodEnd: false,
        createdAt: now,
        updatedAt: now,
      });

      console.log(
        `✅ Created ${tierData.tier} subscription for ${profile.email} ($${tierData.amount}/mo)`,
      );
    }

    console.log("✨ Subscription seeding complete!");

    // Summary
    const totalSubs = await db.select().from(subscriptions);
    const activeSubs = totalSubs.filter((s) => s.status === "active");
    const totalMRR = activeSubs.reduce((sum, s) => sum + (s.amount || 0), 0);

    console.log("\n📊 Summary:");
    console.log(`Total Subscriptions: ${totalSubs.length}`);
    console.log(`Active Subscriptions: ${activeSubs.length}`);
    console.log(`MRR: $${totalMRR}`);
    console.log(`ARR: $${totalMRR * 12}`);
  } catch (error) {
    console.error("❌ Error seeding subscriptions:", error);
    throw error;
  }
}

// Run the seed function
seedSubscriptions()
  .then(() => {
    console.log("\n✅ Done!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Seed failed:", error);
    process.exit(1);
  });
