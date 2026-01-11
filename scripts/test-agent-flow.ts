// scripts/test-agent-flow.ts
import { config } from "dotenv";

// 1. تحميل متغيرات البيئة أولاً وقبل أي شيء
config({ path: ".env.local" });

// تعريف معرف الموقع المستهدف (استبدله بالمعرف الخاص بك)
const TARGET_LOCATION_ID = "b3992fee-b981-4c90-b770-6fc4bdcf1c5b";

async function main() {
  console.log("🚀 Starting Agent Simulation...");

  // 2. استيراد المكتبات ديناميكياً (بعد ضمان تحميل البيئة)
  const { inngest } = await import("@/lib/inngest/client");
  const { db } = await import("@/lib/db");
  const { agentActions, locations } = await import("@/lib/db/schema");
  const { eq } = await import("drizzle-orm");

  // 3. التحقق من وجود الموقع
  const location = await db.query.locations.findFirst({
    where: eq(locations.id, TARGET_LOCATION_ID),
  });

  if (!location) {
    console.error(
      "❌ Location not found. Please replace 'b3992fee-b981-4c90-b770-6fc4bdcf1c5b' with a valid Location ID from your database.",
    );
    process.exit(1);
  }

  console.log(`✅ Simulation targeting: ${location.locationName}`);

  // =================================================================
  // سيناريو 1: مراجعة سلبية (تتطلب موافقة)
  // =================================================================
  console.log("1️⃣ Simulating Negative Review (Requires Approval)...");
  await inngest.send({
    name: "app/review.created",
    data: {
      locationId: TARGET_LOCATION_ID,
      reviewId: `sim_bad_${Date.now()}`,
      reviewerName: "Angry Customer",
      starRating: 2, // 2 نجوم -> تتطلب موافقة
      comment: "Very slow service and the food was cold. Disappointed.",
      createTime: new Date().toISOString(),
    },
  });

  // =================================================================
  // سيناريو 2: اقتراح منشور (Proactive Task)
  // =================================================================
  console.log("2️⃣ Simulating Weekly Post Proposal...");
  // نحقن الاقتراح مباشرة لمحاكاة عمل المجدول
  await db.insert(agentActions).values({
    locationId: TARGET_LOCATION_ID,
    actionType: "create_post",
    status: "pending_approval",
    priority: "medium",
    confidenceScore: 0.92,
    requiresApproval: true,
    reasoning:
      "It's been 5 days since your last post. I suggest a 'Weekend Special' post to boost traffic.",
    actionData: {
      topic: "Weekend Offer",
      generatedContent:
        "🎉 Weekend Special! Join us this Friday for 20% off all main courses. Bring your friends and enjoy the vibes! 🍔✨ #WeekendVibes #Foodie #SpecialOffer",
      imagePrompt:
        "Delicious burger on a wooden table with party lights in background",
    },
  });

  // =================================================================
  // سيناريو 3: رد تلقائي (Auto-Pilot)
  // =================================================================
  console.log("3️⃣ Simulating 5-Star Review (Auto-Pilot test)...");
  await inngest.send({
    name: "app/review.created",
    data: {
      locationId: TARGET_LOCATION_ID,
      reviewId: `sim_good_${Date.now()}`,
      reviewerName: "Happy Fan",
      starRating: 5,
      comment: "Best place ever! Love the atmosphere.",
      createTime: new Date().toISOString(),
    },
  });

  console.log("\n🎉 Simulation events sent!");
  console.log(
    "👉 Go to your dashboard: /dashboard/locations/" +
      TARGET_LOCATION_ID +
      "/agent",
  );
  console.log("   - You should see 'Angry Customer' in Pending Queue.");
  console.log("   - You should see 'Create Post' proposal in Pending Queue.");
  console.log(
    "   - 'Happy Fan' might be in History (Approved) or Pending depending on your settings.",
  );
}

main();
