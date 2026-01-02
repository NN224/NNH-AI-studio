// lib/ai/prompts/debug.ts

/**
 * Debug utilities for prompt analysis
 * Use these in development to understand prompt sizes
 */

/**
 * Rough token estimation (4 chars ≈ 1 token for English)
 * This is a rough estimate - actual tokenization varies by model
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Log prompt breakdown for debugging
 */
export function logPromptBreakdown(
  sections: { name: string; content: string }[]
): void {
  /* eslint-disable no-console */
  console.log("\n========== PROMPT BREAKDOWN ==========");

  let totalChars = 0;
  let totalTokens = 0;

  for (const section of sections) {
    const chars = section.content.length;
    const tokens = estimateTokens(section.content);
    totalChars += chars;
    totalTokens += tokens;

    console.log(`${section.name}:`);
    console.log(`  - Characters: ${chars.toLocaleString()}`);
    console.log(`  - Est. Tokens: ~${tokens.toLocaleString()}`);
  }

  console.log("\n----- TOTAL -----");
  console.log(`Total Characters: ${totalChars.toLocaleString()}`);
  console.log(`Est. Total Tokens: ~${totalTokens.toLocaleString()}`);
  console.log("=====================================\n");
  /* eslint-enable no-console */
}

/**
 * Compare old vs new prompt sizes
 */
export function logPromptComparison(
  oldPrompt: string,
  newPrompt: string
): void {
  const oldTokens = estimateTokens(oldPrompt);
  const newTokens = estimateTokens(newPrompt);
  const savings = oldTokens - newTokens;
  const savingsPercent = Math.round((savings / oldTokens) * 100);

  /* eslint-disable no-console */
  console.log("\n========== PROMPT COMPARISON ==========");
  console.log(`Old Prompt: ~${oldTokens.toLocaleString()} tokens`);
  console.log(`New Prompt: ~${newTokens.toLocaleString()} tokens`);
  console.log(`Savings: ~${savings.toLocaleString()} tokens (${savingsPercent}%)`);
  console.log("========================================\n");
  /* eslint-enable no-console */
}
