import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

console.log("✅ Minimal imports successful");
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
    console.log("\n✅ Minimal test works!");
    process.exit(0);
  })
  .catch((err) => {
    console.error("\n❌ Error:", err.message);
    process.exit(1);
  });
