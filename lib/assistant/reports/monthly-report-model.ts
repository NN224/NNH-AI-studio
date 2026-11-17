// lib/assistant/reports/monthly-report-model.ts
// The one model call of the "Monthly report", on the app's Claude -> Gemini path.
import "server-only";
import {
  generateStructuredAI,
  type StructuredGeneration,
} from "@/lib/ai/adapter";
import { AI_CONFIG } from "@/lib/ai/config";
import type { Locale } from "@/lib/i18n/locale";
import {
  monthlySummaryModelSchema,
  type MonthlySummaryOutput,
} from "./monthly-report-summary";
import {
  monthlySummarySystemPrompt,
  monthlySummaryUserPrompt,
} from "./monthly-report-prompt";

// A few hundred tokens in and out; the report saves without the summary when this runs out.
const SUMMARY_TIMEOUT_MS = 30_000;

/** Throws when the model fails or answers out of shape; usage is the caller's to log. */
export function runMonthlySummaryModel(
  facts: string,
  locale: Locale,
): Promise<StructuredGeneration<MonthlySummaryOutput>> {
  return generateStructuredAI({
    system: monthlySummarySystemPrompt(locale),
    prompt: monthlySummaryUserPrompt(facts),
    schema: monthlySummaryModelSchema,
    maxOutputTokens: AI_CONFIG.maxOutputTokens.chat,
    timeoutMs: SUMMARY_TIMEOUT_MS,
  });
}
