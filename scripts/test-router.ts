/**
 * Test script for Semantic Router
 * Run with: npx tsx scripts/test-router.ts
 */

// MUST load dotenv FIRST before any other imports
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

// Verify env loaded
console.log("ENV Check - GEMINI_API_KEY:", process.env.GEMINI_API_KEY ? "✅ Loaded" : "❌ Missing");

async function testRouter() {
  // Dynamic import AFTER dotenv loads
  const {
    smartRoute,
    initializeIntentEmbeddings,
    getCacheStats,
  } = await import("../lib/ai/semantic-router");

  console.log("🚀 Initializing Semantic Router...\n");

  const startInit = Date.now();
  await initializeIntentEmbeddings();
  const initTime = Date.now() - startInit;

  console.log(`⏱️  Initialization time: ${initTime}ms`);
  console.log("📊 Cache stats:", getCacheStats());
  console.log("\n" + "=".repeat(60) + "\n");

  const testCases = [
    // Reviews
    { msg: "show me negative reviews", expected: "reviews" },
    { msg: "رد على الريفيو", expected: "reviews" },
    { msg: "what are customers saying", expected: "reviews" },

    // Posts
    { msg: "create a new post", expected: "posts" },
    { msg: "اعملي بوست جديد", expected: "posts" },

    // Insights
    { msg: "how is my business doing", expected: "insights" },
    { msg: "show me analytics", expected: "insights" },

    // Profile
    { msg: "update my business hours", expected: "profile" },

    // Knowledge Base
    { msg: "what is our refund policy", expected: "knowledge-base" },

    // Overview (greetings)
    { msg: "hello", expected: "overview" },
    { msg: "مرحبا", expected: "overview" },
    { msg: "what's new", expected: "overview" },

    // Ambiguous
    { msg: "help me improve", expected: "?" },
  ];

  console.log("🧪 Testing routing...\n");

  let passed = 0;
  let failed = 0;

  for (const test of testCases) {
    const start = Date.now();
    const result = await smartRoute(test.msg);
    const time = Date.now() - start;

    const isPass = test.expected === "?" || result.agent === test.expected;
    const icon = isPass ? "✅" : "❌";

    if (isPass) passed++;
    else failed++;

    console.log(`${icon} "${test.msg}"`);
    console.log(
      `   → ${result.agent} (${(result.confidence * 100).toFixed(1)}%) in ${time}ms`
    );
    if (result.clarification?.needsClarification) {
      console.log(`   ⚠️  Needs clarification`);
    }
    console.log();
  }

  console.log("=".repeat(60));
  console.log(`\n📈 Results: ${passed} passed, ${failed} failed`);
}

testRouter().catch(console.error);
