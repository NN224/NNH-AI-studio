// lib/assistant/reports/action-plan-model.ts
// The one model call of the "90-day action plan" report, on the app's Claude -> Gemini path.
import "server-only";
import {
  generateStructuredAI,
  type StructuredGeneration,
} from "@/lib/ai/adapter";
import { AI_CONFIG } from "@/lib/ai/config";
import type { Locale } from "@/lib/i18n/locale";
import {
  actionPlanModelSchema,
  type ActionPlanModelOutput,
  type ActionPlanSource,
} from "./action-plan";
import {
  actionPlanSystemPrompt,
  actionPlanUserPrompt,
} from "./action-plan-prompt";

/** Throws when the model fails or answers out of shape; usage is the caller's to log. */
export function runActionPlanModel(
  businessType: string | null,
  sources: readonly ActionPlanSource[],
  locale: Locale,
): Promise<StructuredGeneration<ActionPlanModelOutput>> {
  return generateStructuredAI({
    system: actionPlanSystemPrompt(locale),
    prompt: actionPlanUserPrompt(businessType, sources),
    schema: actionPlanModelSchema,
    maxOutputTokens: AI_CONFIG.maxOutputTokens.report,
    timeoutMs: AI_CONFIG.reportTimeoutMs,
  });
}
