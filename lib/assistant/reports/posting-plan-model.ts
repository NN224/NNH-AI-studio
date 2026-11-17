// lib/assistant/reports/posting-plan-model.ts
// The one model call of the "4-week posting plan" report, on the app's Claude -> Gemini path.
import "server-only";
import {
  generateStructuredAI,
  type StructuredGeneration,
} from "@/lib/ai/adapter";
import { AI_CONFIG } from "@/lib/ai/config";
import type { Locale } from "@/lib/i18n/locale";
import {
  postingPlanModelSchema,
  type PlanPromptInput,
  type PostingPlanModelOutput,
} from "./posting-plan";
import {
  postingPlanSystemPrompt,
  postingPlanUserPrompt,
} from "./posting-plan-prompt";

/** Throws when the model fails or answers out of shape; usage is the caller's to log. */
export function runPostingPlanModel(
  input: PlanPromptInput,
  dates: readonly string[],
  locale: Locale,
): Promise<StructuredGeneration<PostingPlanModelOutput>> {
  return generateStructuredAI({
    system: postingPlanSystemPrompt(locale, input.allowEmojis),
    prompt: postingPlanUserPrompt(input, dates),
    schema: postingPlanModelSchema,
    maxOutputTokens: AI_CONFIG.maxOutputTokens.report,
    timeoutMs: AI_CONFIG.reportTimeoutMs,
  });
}
