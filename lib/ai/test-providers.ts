// lib/ai/test-providers.ts
// Diagnostic utility to test AI provider connections

import { generateText } from "./adapter";
import { ACTIVE_PROVIDER, openai, gemini, claude } from "./config";

export async function testProviderConnection(provider: "openai" | "gemini" | "claude") {
  console.log(`\n🧪 Testing ${provider.toUpperCase()} connection...`);

  // Check if client is initialized
  const clients = { openai, gemini, claude };
  if (!clients[provider]) {
    console.error(`❌ ${provider} client not initialized. Check your API key in .env`);
    return false;
  }

  console.log(`✅ ${provider} client initialized`);

  // Test a simple generation
  const testMessages = [
    {
      role: "system" as const,
      content: "You are a helpful assistant. Respond briefly.",
    },
    {
      role: "user" as const,
      content: "Say 'Hello' in one word.",
    },
  ];

  try {
    console.log(`📡 Sending test request to ${provider}...`);
    const result = await generateText(testMessages, {
      provider,
      maxTokens: 50,
      temperature: 0.7,
    });

    if (result.success && result.text) {
      console.log(`✅ ${provider} responded: "${result.text}"`);
      return true;
    } else {
      console.error(`❌ ${provider} failed: ${result.error}`);
      console.error(`   Error code: ${result.errorCode}`);
      return false;
    }
  } catch (error) {
    console.error(`❌ ${provider} error:`, error);
    return false;
  }
}

export async function testAllProviders() {
  console.log("\n" + "=".repeat(60));
  console.log("🔍 AI PROVIDER DIAGNOSTIC TEST");
  console.log("=".repeat(60));

  console.log(`\n📌 Active Provider: ${ACTIVE_PROVIDER.toUpperCase()}`);

  const results = {
    openai: false,
    gemini: false,
    claude: false,
  };

  if (openai) {
    results.openai = await testProviderConnection("openai");
  } else {
    console.log("\n⏭️  Skipping OpenAI (no API key)");
  }

  if (gemini) {
    results.gemini = await testProviderConnection("gemini");
  } else {
    console.log("\n⏭️  Skipping Gemini (no API key)");
  }

  if (claude) {
    results.claude = await testProviderConnection("claude");
  } else {
    console.log("\n⏭️  Skipping Claude (no API key)");
  }

  console.log("\n" + "=".repeat(60));
  console.log("📊 RESULTS SUMMARY");
  console.log("=".repeat(60));
  console.log(`OpenAI:  ${results.openai ? "✅ Working" : "❌ Failed"}`);
  console.log(`Gemini:  ${results.gemini ? "✅ Working" : "❌ Failed"}`);
  console.log(`Claude:  ${results.claude ? "✅ Working" : "❌ Failed"}`);
  console.log("=".repeat(60) + "\n");

  return results;
}

// Run tests if this file is executed directly
if (require.main === module) {
  testAllProviders()
    .then(() => {
      console.log("✅ Diagnostic complete");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Diagnostic failed:", error);
      process.exit(1);
    });
}
