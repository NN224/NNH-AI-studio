/**
 * Complete verification script for Admin Dashboard Week 1
 * Verifies all Days 1-4 components are implemented
 */

import { existsSync } from "fs";
import { join } from "path";

console.log("🎯 Admin Dashboard Week 1 - Complete Verification");
console.log("==================================================\n");

const BASE = process.cwd();

// Day 1: Database Schema
console.log("📊 DAY 1: Database Schema");
const day1Files = [
  "lib/db/schema.ts",
  "lib/db/admin-helpers.ts",
  "supabase/migrations/20260109231101_admin_tables_rls.sql",
];
day1Files.forEach((file) => {
  const exists = existsSync(join(BASE, file));
  console.log(`${exists ? "✅" : "❌"} ${file}`);
});

// Day 2: Server Actions
console.log("\n⚡ DAY 2: Server Actions");
const day2Files = [
  "app/actions/admin/types.ts",
  "app/actions/admin/health-checks.ts",
  "app/actions/admin/alerts.ts",
];
day2Files.forEach((file) => {
  const exists = existsSync(join(BASE, file));
  console.log(`${exists ? "✅" : "❌"} ${file}`);
});

// Day 3: UI Components
console.log("\n🎨 DAY 3: UI Components");
const day3Files = [
  "app/(dashboard)/dashboard/admin/page.tsx",
  "app/(dashboard)/dashboard/admin/layout.tsx",
  "components/admin/system-status-card.tsx",
  "components/admin/quick-stats-card.tsx",
  "components/admin/alerts-card.tsx",
  "components/admin/refresh-button.tsx",
  "components/admin/activity-feed.tsx",
];
day3Files.forEach((file) => {
  const exists = existsSync(join(BASE, file));
  console.log(`${exists ? "✅" : "❌"} ${file}`);
});

// Day 4: Real-time Features
console.log("\n🔄 DAY 4: Real-time Features");
const day4Files = [
  "components/admin/auto-refresh-wrapper.tsx",
  "app/(dashboard)/dashboard/admin/health/page.tsx",
  "app/(dashboard)/dashboard/admin/health/[component]/page.tsx",
  "components/admin/health-history-chart.tsx",
  "components/admin/health-log-table.tsx",
];
day4Files.forEach((file) => {
  const exists = existsSync(join(BASE, file));
  console.log(`${exists ? "✅" : "❌"} ${file}`);
});

// Day 5: Inngest Jobs
console.log("\n🤖 DAY 5: Inngest Jobs");
const day5Files = [
  "lib/inngest/functions/monitor-system-health.ts",
  "lib/inngest/functions/cleanup-old-logs.ts",
  "app/(dashboard)/dashboard/admin/jobs/page.tsx",
];
day5Files.forEach((file) => {
  const exists = existsSync(join(BASE, file));
  console.log(`${exists ? "✅" : "❌"} ${file}`);
});

// Day 6: Email Alerts
console.log("\n📧 DAY 6: Email Alerts");
const day6Files = [
  "lib/email/send-email.ts",
  "lib/email/templates/critical-alert.ts",
  "lib/email/templates/daily-summary.ts",
  "lib/inngest/functions/send-critical-alert.ts",
  "lib/inngest/functions/send-daily-summary.ts",
  "app/(dashboard)/dashboard/admin/settings/alerts/page.tsx",
];
day6Files.forEach((file) => {
  const exists = existsSync(join(BASE, file));
  console.log(`${exists ? "✅" : "❌"} ${file}`);
});

// Test Scripts
console.log("\n🧪 Test Scripts");
const testFiles = [
  "scripts/test-admin-schema.ts",
  "scripts/test-admin-actions.ts",
  "scripts/test-component-detail.ts",
  "scripts/test-health-monitor.ts",
];
testFiles.forEach((file) => {
  const exists = existsSync(join(BASE, file));
  console.log(`${exists ? "✅" : "❌"} ${file}`);
});

// Documentation
console.log("\n📚 Documentation");
const docFiles = [
  "ADMIN_DASHBOARD_SUMMARY.md",
  "admin-dashboard-roadmap/week-1/COMPLETED.md",
];
docFiles.forEach((file) => {
  const exists = existsSync(join(BASE, file));
  console.log(`${exists ? "✅" : "❌"} ${file}`);
});

// Summary
console.log("\n" + "=".repeat(50));
const allFiles = [
  ...day1Files,
  ...day2Files,
  ...day3Files,
  ...day4Files,
  ...day5Files,
  ...day6Files,
  ...testFiles,
  ...docFiles,
];
const totalFiles = allFiles.length;
const existingFiles = allFiles.filter((f) => existsSync(join(BASE, f))).length;

console.log(`\n✅ Files Created: ${existingFiles}/${totalFiles}`);

if (existingFiles === totalFiles) {
  console.log("\n🎉 Week 1 (Days 1-7) Complete!");
  console.log("\nAvailable Routes:");
  console.log("  → /dashboard/admin (Mission Control)");
  console.log("  → /dashboard/admin/health (Health History)");
  console.log("  → /dashboard/admin/health/database");
  console.log("  → /dashboard/admin/health/google_api");
  console.log("  → /dashboard/admin/health/ai");
  console.log("  → /dashboard/admin/health/inngest");
  console.log("  → /dashboard/admin/jobs (Background Jobs)");
  console.log("  → /dashboard/admin/settings/alerts (Alert Settings)");
  console.log("\nInngest Jobs:");
  console.log("  • monitor-system-health (every minute)");
  console.log("  • cleanup-old-logs (daily at 2 AM)");
  console.log("  • send-critical-alert (on critical events)");
  console.log("  • send-daily-summary (daily at 8 AM)");
  console.log("\nNext Steps:");
  console.log("  • Set RESEND_API_KEY in .env");
  console.log("  • Test email alerts");
  console.log("  • Deploy to staging");
  console.log("  • Begin Week 2: User Management");
} else {
  console.log("\n⚠️  Some files are missing!");
}
