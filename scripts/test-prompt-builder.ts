// scripts/test-prompt-builder.ts
// Manual test file - run with: npx tsx scripts/test-prompt-builder.ts

import { buildSystemPrompt } from "../lib/ai/prompts/index";
import type { LocationContext } from "../lib/ai/prompts/context-builder";
import { estimateTokens } from "../lib/ai/prompts/debug";

// Test 1: Build prompt without location context
function testBasicPrompt() {
  console.log("\n🧪 Test 1: Basic prompt without location");
  
  const prompt = buildSystemPrompt({
    mode: "owner-assistant",
  });

  console.log(`✅ Prompt generated`);
  console.log(`   Length: ${prompt.length} chars`);
  console.log(`   Est. tokens: ~${estimateTokens(prompt)}`);
  console.log(`   Contains core identity: ${prompt.includes("<core_identity>")}`);
  console.log(`   Contains owner mode: ${prompt.includes("<mode>")}`);
  console.log(`   Contains tools guide: ${prompt.includes("<available_tools>")}`);
}

// Test 2: Build prompt with full location context
function testFullPrompt() {
  console.log("\n🧪 Test 2: Full prompt with location & DNA");
  
  const mockLocation: LocationContext = {
    id: "test-uuid-123",
    name: "Test Restaurant",
    category: "Restaurant",
    description: "A cozy restaurant in downtown",
    phone: "+971501234567",
    websiteUrl: "https://test-restaurant.com",
    dna: {
      voiceTone: "friendly",
      languageStyle: "modern",
      useEmojis: true,
      signature: "Best regards, Test Team",
      businessType: "restaurant",
      keyServices: ["Dine-in", "Takeout", "Catering"],
      keywords: ["restaurant", "food", "dubai"],
      contactPhone: "+971501234567",
      contactEmail: "info@test.com",
      refundPolicy: "Full refund within 24 hours",
      bookingPolicy: "Reservations recommended",
      neverMention: ["competitor", "price drop"],
      allowDiscountOffers: true,
      knowledgeBase: "Additional business info here",
      faq: [
        { question: "What are your hours?", answer: "10am - 10pm daily", category: "hours" },
        { question: "Do you deliver?", answer: "Yes, via Talabat", category: "delivery" },
      ],
    },
  };

  const prompt = buildSystemPrompt({
    mode: "owner-assistant",
    locationContext: mockLocation,
    includeToolsGuide: true,
  });

  console.log(`✅ Prompt generated`);
  console.log(`   Length: ${prompt.length} chars`);
  console.log(`   Est. tokens: ~${estimateTokens(prompt)}`);
  console.log(`   Contains location ID: ${prompt.includes("test-uuid-123")}`);
  console.log(`   Contains business name: ${prompt.includes("Test Restaurant")}`);
  console.log(`   Contains DNA voice: ${prompt.includes("friendly")}`);
  console.log(`   Contains FAQ: ${prompt.includes("What are your hours?")}`);
  console.log(`   Contains never mention: ${prompt.includes("competitor")}`);
}

// Test 3: Compare with expected old prompt size
function testTokenSavings() {
  console.log("\n🧪 Test 3: Token savings estimation");
  
  // Old prompt was approximately 8000 tokens
  const OLD_ESTIMATED_TOKENS = 8000;
  
  const newPrompt = buildSystemPrompt({
    mode: "owner-assistant",
    includeToolsGuide: true,
  });
  
  const newTokens = estimateTokens(newPrompt);
  const savings = OLD_ESTIMATED_TOKENS - newTokens;
  const savingsPercent = Math.round((savings / OLD_ESTIMATED_TOKENS) * 100);
  
  console.log(`   Old estimated tokens: ~${OLD_ESTIMATED_TOKENS}`);
  console.log(`   New tokens: ~${newTokens}`);
  console.log(`   Savings: ~${savings} tokens (${savingsPercent}%)`);
  console.log(savingsPercent > 30 ? "   ✅ Significant savings achieved!" : "   ⚠️ Less savings than expected");
}

// Test 4: Learned patterns injection
function testLearnedPatterns() {
  console.log("\n🧪 Test 4: Learned patterns injection");
  
  const learnedPatternsContext = `
<learned_patterns>
1. Q: "كيف الحال؟" → get_activity_summary
2. Q: "شو الشكاوي؟" → analyze_review_patterns
</learned_patterns>`;

  const prompt = buildSystemPrompt({
    mode: "owner-assistant",
    learnedPatternsContext,
  });

  console.log(`✅ Prompt with learned patterns generated`);
  console.log(`   Contains learned patterns: ${prompt.includes("<learned_patterns>")}`);
  console.log(`   Est. tokens: ~${estimateTokens(prompt)}`);
}

// Run all tests
console.log("🚀 Running Prompt Builder Tests...\n");
console.log("=".repeat(50));

testBasicPrompt();
testFullPrompt();
testTokenSavings();
testLearnedPatterns();

console.log("\n" + "=".repeat(50));
console.log("✅ All tests completed!\n");
