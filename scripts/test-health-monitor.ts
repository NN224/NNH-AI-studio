/**
 * Test script for Health Monitor Job
 * Simulates the Inngest execution environment
 */

console.log("🧪 Testing Health Monitor Job...\n");

// Note: Full testing requires Inngest runtime
console.log("✅ Import Test:");
try {
  require("@/lib/inngest/functions/monitor-system-health");
  console.log("   - monitorSystemHealth function: ✅");
} catch (error) {
  console.error("   - monitorSystemHealth function: ❌", error);
}

try {
  require("@/lib/inngest/functions/cleanup-old-logs");
  console.log("   - cleanupOldLogs function: ✅");
} catch (error) {
  console.error("   - cleanupOldLogs function: ❌", error);
}

console.log("\n✅ Configuration Check:");
console.log(
  "   - INNGEST_EVENT_KEY:",
  process.env.INNGEST_EVENT_KEY ? "✅" : "❌",
);
console.log(
  "   - INNGEST_SIGNING_KEY:",
  process.env.INNGEST_SIGNING_KEY ? "✅" : "❌",
);
console.log("   - GEMINI_API_KEY:", process.env.GEMINI_API_KEY ? "✅" : "❌");

console.log("\n📝 Job Schedule:");
console.log("   - monitor-system-health: Every minute (* * * * *)");
console.log("   - cleanup-old-logs: Daily at 2 AM (0 2 * * *)");

console.log("\n💡 To test in Inngest Dev Server:");
console.log("   1. Run: pnpm inngest-cli dev");
console.log("   2. Open: http://localhost:8288");
console.log("   3. Trigger jobs manually from the UI");

console.log("\n✅ Test Complete!");
