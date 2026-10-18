#!/usr/bin/env tsx
/**
 * Verify AI keys: makes one tiny live call per AI path the app uses.
 * Checks: Claude text (primary), Gemini text (fallback), Gemini embeddings (768 dims).
 * Prints latency, token usage and cost for each call (a few millionths of a dollar).
 * Run: npx tsx scripts/verify-ai-keys.ts   (reads keys from .env.local)
 * Exit 1 if Claude fails, or embeddings fail while a Google key is set; else exit 0.
 */

import { config } from "dotenv";
config({ path: ".env.local" });

import { APICallError, embed, generateText } from "ai";
import type { EmbeddingModel, LanguageModel } from "ai";

type Status = "PASS" | "FAIL" | "SKIP";

interface CheckResult {
  check: string;
  status: Status;
  latencyMs: number | null;
  costUsd: string;
}

interface ErrorInfo {
  statusCode: number | null;
  message: string;
}

const INPUT_USD_PER_MILLION = 0.1;
const OUTPUT_USD_PER_MILLION = 0.5;
const EMBEDDING_DIMENSIONS = 768;
const TEST_PROMPT = "Reply with the single word OK.";

function maskKey(name: string): string {
  const value = process.env[name]?.trim();
  return value ? `${value.slice(0, 6)}... (set)` : "missing";
}

function formatCost(inputTokens: number, outputTokens: number): string {
  const cost =
    (inputTokens * INPUT_USD_PER_MILLION +
      outputTokens * OUTPUT_USD_PER_MILLION) /
    1_000_000;
  return `$${cost.toFixed(8)}`;
}

function describeError(error: unknown): ErrorInfo {
  if (APICallError.isInstance(error)) {
    return { statusCode: error.statusCode ?? null, message: error.message };
  }
  const message = error instanceof Error ? error.message : String(error);
  return { statusCode: null, message };
}

function printFailure(info: ErrorInfo): void {
  console.error(`   FAIL status: ${info.statusCode ?? "unknown"}`);
  console.error(`   FAIL message: ${info.message}`);
}

function skipped(check: string, reason: string): CheckResult {
  console.log(`   SKIP ${reason}`);
  return { check, status: "SKIP", latencyMs: null, costUsd: "-" };
}

async function checkText(
  check: string,
  modelId: string,
  model: LanguageModel,
  providerOptions?: Parameters<typeof generateText>[0]["providerOptions"],
): Promise<CheckResult> {
  const started = Date.now();
  try {
    const result = await generateText({
      model,
      prompt: TEST_PROMPT,
      maxOutputTokens: 20,
      ...(providerOptions ? { providerOptions } : {}),
    });
    const latencyMs = Date.now() - started;
    const inputTokens = result.usage.inputTokens ?? 0;
    const outputTokens = result.usage.outputTokens ?? 0;
    const costUsd = formatCost(inputTokens, outputTokens);
    console.log(`   PASS model: ${modelId}`);
    console.log(`   reply: ${result.text.trim()}`);
    console.log(`   latency: ${latencyMs} ms`);
    console.log(`   tokens: ${inputTokens} in / ${outputTokens} out`);
    console.log(`   cost: ${costUsd} (at $0.10 / $0.50 per million tokens)`);
    return { check, status: "PASS", latencyMs, costUsd };
  } catch (error: unknown) {
    printFailure(describeError(error));
    return {
      check,
      status: "FAIL",
      latencyMs: Date.now() - started,
      costUsd: "-",
    };
  }
}

function printEmbeddingHint(info: ErrorInfo): void {
  if (
    info.statusCode !== 403 ||
    !info.message.toLowerCase().includes("denied")
  ) {
    return;
  }
  console.error("   HINT: the Google key was denied. Create a fresh key at");
  console.error(
    "         https://aistudio.google.com/apikey and update .env.local and Railway.",
  );
  console.error(
    "         Embeddings have no Anthropic equivalent, so a Google key is required.",
  );
}

async function checkEmbedding(
  check: string,
  modelId: string,
  model: EmbeddingModel,
): Promise<CheckResult> {
  const started = Date.now();
  try {
    const result = await embed({
      model,
      value: "test",
      providerOptions: {
        google: { outputDimensionality: EMBEDDING_DIMENSIONS },
      },
    });
    const latencyMs = Date.now() - started;
    const length = result.embedding.length;
    const status: Status = length === EMBEDDING_DIMENSIONS ? "PASS" : "FAIL";
    console.log(`   ${status} model: ${modelId}`);
    console.log(
      `   vector length: ${length} (expected ${EMBEDDING_DIMENSIONS})`,
    );
    console.log(`   latency: ${latencyMs} ms`);
    console.log(`   tokens: ${result.usage.tokens}`);
    return { check, status, latencyMs, costUsd: "-" };
  } catch (error: unknown) {
    const info = describeError(error);
    printFailure(info);
    printEmbeddingHint(info);
    return {
      check,
      status: "FAIL",
      latencyMs: Date.now() - started,
      costUsd: "-",
    };
  }
}

function printSummary(results: CheckResult[]): void {
  console.log("\nSummary:");
  console.table(
    results.map((r) => ({
      check: r.check,
      status: r.status,
      latency: r.latencyMs === null ? "-" : `${r.latencyMs} ms`,
      cost: r.costUsd,
    })),
  );
  console.log("Note: the app needs Claude for all text generation.");
  console.log(
    "      Gemini is required only for embeddings (text fallback is optional).",
  );
}

async function main(): Promise<void> {
  const ai = await import("@/lib/ai/config");
  const hasGoogle = ai.hasGoogleKey();

  console.log("Verifying AI configuration...\n");
  console.log("Environment variables:");
  console.log(`   ANTHROPIC_API_KEY: ${maskKey("ANTHROPIC_API_KEY")}`);
  console.log(
    `   ANTHROPIC_WORKSPACE_ID: ${process.env.ANTHROPIC_WORKSPACE_ID?.trim() ? "set" : "not set (only needed for organization-level keys)"}`,
  );
  console.log(
    `   GOOGLE_GENERATIVE_AI_API_KEY: ${maskKey("GOOGLE_GENERATIVE_AI_API_KEY")}`,
  );

  console.log("\nCheck 1: Claude text (primary)");
  const claude = ai.hasAnthropicKey()
    ? await checkText(
        "Claude text",
        ai.CLAUDE_MODEL_ID,
        ai.AI_CONFIG.chatModel,
        ai.AI_CONFIG.providerOptions,
      )
    : skipped(
        "Claude text",
        "ANTHROPIC_API_KEY is missing. Add it to .env.local and to Railway.",
      );

  console.log("\nCheck 2: Gemini text (fallback)");
  const geminiText = hasGoogle
    ? await checkText(
        "Gemini text (fallback)",
        ai.GEMINI_MODEL_ID,
        ai.AI_CONFIG.fallbackModel,
      )
    : skipped(
        "Gemini text (fallback)",
        "GOOGLE_GENERATIVE_AI_API_KEY is missing.",
      );

  console.log("\nCheck 3: Gemini embeddings");
  const embeddings = hasGoogle
    ? await checkEmbedding(
        "Gemini embeddings",
        ai.EMBEDDING_MODEL_ID,
        ai.AI_CONFIG.embeddingModel,
      )
    : skipped("Gemini embeddings", "GOOGLE_GENERATIVE_AI_API_KEY is missing.");

  printSummary([claude, geminiText, embeddings]);

  const failed =
    claude.status === "FAIL" || (hasGoogle && embeddings.status === "FAIL");
  process.exit(failed ? 1 : 0);
}

main().catch((error: unknown) => {
  console.error(
    "Unexpected error:",
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
});
