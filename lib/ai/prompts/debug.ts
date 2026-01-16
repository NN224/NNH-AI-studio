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
  sections: { name: string; content: string }[],
): void {
  console.warn("\n========== PROMPT BREAKDOWN ==========");

  let totalChars = 0;
  let totalTokens = 0;

  for (const section of sections) {
    const chars = section.content.length;
    const tokens = estimateTokens(section.content);
    totalChars += chars;
    totalTokens += tokens;

    console.warn(`${section.name}:`);
    console.warn(`  - Characters: ${chars.toLocaleString()}`);
    console.warn(`  - Est. Tokens: ~${tokens.toLocaleString()}`);
  }

  console.warn("\n----- TOTAL -----");
  console.warn(`Total Characters: ${totalChars.toLocaleString()}`);
  console.warn(`Est. Total Tokens: ~${totalTokens.toLocaleString()}`);
  console.warn("=====================================\n");
}

/**
 * Compare old vs new prompt sizes
 */
export function logPromptComparison(
  oldPrompt: string,
  newPrompt: string,
): void {
  const oldTokens = estimateTokens(oldPrompt);
  const newTokens = estimateTokens(newPrompt);
  const savings = oldTokens - newTokens;
  const savingsPercent = Math.round((savings / oldTokens) * 100);

  console.warn("\n========== PROMPT COMPARISON ==========");
  console.warn(`Old Prompt: ~${oldTokens.toLocaleString()} tokens`);
  console.warn(`New Prompt: ~${newTokens.toLocaleString()} tokens`);
  console.warn(
    `Savings: ~${savings.toLocaleString()} tokens (${savingsPercent}%)`,
  );
  console.warn("========================================\n");
}
