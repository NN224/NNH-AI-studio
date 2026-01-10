import { config } from "dotenv";
config({ path: ".env.local" });

/**
 * ⚠️ NOTE: Server Actions require Next.js request context (cookies/headers)
 *
 * This test file demonstrates the API structure but cannot run directly
 * because Server Actions need to be called within a Next.js request context.
 *
 * To test these actions:
 * 1. Create an admin page at: app/(admin)/admin/test/page.tsx
 * 2. Call the actions from a client component with "use server" directive
 * 3. Test in browser at: /admin/test
 *
 * OR use the health-checks endpoint:
 * - POST /api/admin/health-check
 */

import { checkSystemHealth } from "@/app/actions/admin/health-checks";
import { createAlert, resolveAlert } from "@/app/actions/admin/alerts";

async function testAdminActions() {
  console.log("🧪 Testing Admin Actions Structure...\n");
  console.log("✅ Import test successful:");
  console.log("   - checkSystemHealth");
  console.log("   - createAlert");
  console.log("   - resolveAlert");
  console.log("\n⚠️  Server Actions require Next.js request context");
  console.log("   Test these actions through API routes or browser");
  console.log("\n📝 Example test structure:");

  console.log("\n1. Health Check:");
  console.log(`   const result = await checkSystemHealth({
     checkTypes: ["database", "ai"]
   });`);

  console.log("\n2. Create Alert:");
  console.log(`   const alert = await createAlert({
     severity: "warning",
     component: "test",
     message: "Test alert"
   });`);

  console.log("\n✅ All imports verified!");
}

testAdminActions();
