import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { db } from "@/lib/db";
import {
  profiles,
  googleAccounts,
  locations,
  reviews,
  reviewDrafts,
  suggestedPosts,
  userPreferences,
  notificationSettings,
  businessDna,
} from "@/lib/db/schema";
import { eq } from "drizzle-orm";

console.log("✅ All imports successful");
console.log("Testing query...");

async function test() {
  const [user] = await db
    .select({
      id: profiles.id,
      email: profiles.email,
      planId: profiles.planId,
    })
    .from(profiles)
    .where(eq(profiles.isDeleted, false))
    .limit(1);

  console.log("✅ Query successful:", user);
}

test()
  .then(() => {
    console.log("\n✅ All imports and queries work!");
    process.exit(0);
  })
  .catch((err) => {
    console.error("\n❌ Error:", err);
    console.error("Stack:", err.stack);
    process.exit(1);
  });
