import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

async function checkUsers() {
  const users = await db
    .select({ id: profiles.id, email: profiles.email, planId: profiles.planId })
    .from(profiles)
    .where(eq(profiles.isDeleted, false))
    .limit(5);

  console.log(`\nFound ${users.length} users in database:`);
  console.table(users);
  process.exit(0);
}

checkUsers();
