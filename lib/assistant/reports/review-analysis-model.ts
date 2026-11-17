// lib/assistant/reports/review-analysis-model.ts
// The one model call of the "Review analysis" report, on the app's Claude -> Gemini path.
import "server-only";
import {
  generateStructuredAI,
  type StructuredGeneration,
} from "@/lib/ai/adapter";
import { AI_CONFIG } from "@/lib/ai/config";
import type { Locale } from "@/lib/i18n/locale";
import {
  reviewAnalysisModelSchema,
  toPromptReviews,
  type ReviewAnalysisModelOutput,
  type ReviewRow,
} from "./review-analysis";
import {
  reviewAnalysisSystemPrompt,
  reviewAnalysisUserPrompt,
} from "./review-analysis-prompt";

/** Throws when the model fails or answers out of shape; usage is the caller's to log. */
export function runReviewAnalysisModel(
  rows: readonly ReviewRow[],
  locale: Locale,
): Promise<StructuredGeneration<ReviewAnalysisModelOutput>> {
  return generateStructuredAI({
    system: reviewAnalysisSystemPrompt(locale),
    prompt: reviewAnalysisUserPrompt(toPromptReviews(rows)),
    schema: reviewAnalysisModelSchema,
    maxOutputTokens: AI_CONFIG.maxOutputTokens.report,
    timeoutMs: AI_CONFIG.reportTimeoutMs,
  });
}
