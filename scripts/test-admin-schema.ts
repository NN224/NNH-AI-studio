import { config } from "dotenv";
config({ path: ".env.local" });

import { db } from "@/lib/db";
import { systemHealthLogs, systemAlerts } from "@/lib/db/schema";
import {
  logHealthCheck,
  createAlert,
  getRecentHealthLogs,
} from "@/lib/db/admin-helpers";

async function testAdminSchema() {
  console.log("🧪 Testing Admin Schema...\n");

  // Test 1: Insert health log
  console.log("1. Testing health log insertion...");
  await logHealthCheck({
    checkType: "database",
    status: "healthy",
    responseTime: 45,
    details: { connection: "ok" },
  });
  console.log("✅ Health log inserted\n");

  // Test 2: Create alert
  console.log("2. Testing alert creation...");
  const alert = await createAlert({
    severity: "warning",
    component: "google_api",
    message: "API quota at 80%",
    details: { quota: 800, limit: 1000 },
  });
  console.log("✅ Alert created:", alert?.id, "\n");

  // Test 3: Fetch recent logs
  console.log("3. Fetching recent logs...");
  const logs = await getRecentHealthLogs(5);
  console.log(`✅ Found ${logs.length} logs\n`);

  console.log("✅ All tests passed!");
}

testAdminSchema();
