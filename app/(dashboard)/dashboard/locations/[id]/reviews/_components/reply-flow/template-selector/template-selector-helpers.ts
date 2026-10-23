import type { ReviewTemplate, TemplateContent } from "@/lib/db/schema";
import type {
  SupportedLanguage,
  TargetSentiment,
} from "@/lib/validations/review-templates";

export type RecommendationConfidence = "high" | "medium" | "baseline";

export interface TemplateRecommendation {
  template: ReviewTemplate;
  confidence: RecommendationConfidence;
  isLocationSpecific: boolean;
  lastUsedLabel: string | null;
  primaryReason: string;
  reasons: string[];
  score: number;
}

export function getContentPreview(
  content: TemplateContent,
  language: SupportedLanguage,
): string {
  if (content[language] !== undefined && content[language].length > 0) {
    const firstVariant = content[language][0];
    return firstVariant.length > 120
      ? `${firstVariant.slice(0, 120)}...`
      : firstVariant;
  }

  if (content.en !== undefined && content.en.length > 0) {
    const firstVariant = content.en[0];
    return firstVariant.length > 120
      ? `${firstVariant.slice(0, 120)}...`
      : firstVariant;
  }

  if (content.ar !== undefined && content.ar.length > 0) {
    const firstVariant = content.ar[0];
    return firstVariant.length > 120
      ? `${firstVariant.slice(0, 120)}...`
      : firstVariant;
  }

  if (content.ru !== undefined && content.ru.length > 0) {
    const firstVariant = content.ru[0];
    return firstVariant.length > 120
      ? `${firstVariant.slice(0, 120)}...`
      : firstVariant;
  }

  return "";
}

export function getSentimentVariant(sentiment: TargetSentiment): string {
  switch (sentiment) {
    case "positive":
      return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "neutral":
      return "bg-amber-500/10 text-amber-700 dark:text-amber-300";
    case "negative":
      return "bg-rose-500/10 text-rose-700 dark:text-rose-300";
    default:
      return "bg-ui-6/10 text-ui-4 dark:text-ui-8";
  }
}

function parseTemplateDate(
  value: Date | string | null | undefined,
): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === "string" && value.length > 0) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  return null;
}

export function getRelativeTimeLabel(
  value: Date | string | null | undefined,
  locale: string,
): string | null {
  const date = parseTemplateDate(value);

  if (date === null) {
    return null;
  }

  const diffMs = date.getTime() - Date.now();
  const absMs = Math.abs(diffMs);
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const month = 30 * day;
  const year = 365 * day;

  const rtf = new Intl.RelativeTimeFormat(locale, {
    numeric: "auto",
  });

  if (absMs < hour) {
    return rtf.format(Math.round(diffMs / minute), "minute");
  }

  if (absMs < day) {
    return rtf.format(Math.round(diffMs / hour), "hour");
  }

  if (absMs < month) {
    return rtf.format(Math.round(diffMs / day), "day");
  }

  if (absMs < year) {
    return rtf.format(Math.round(diffMs / month), "month");
  }

  return rtf.format(Math.round(diffMs / year), "year");
}

export function getConfidenceClass(
  confidence: RecommendationConfidence,
): string {
  if (confidence === "high") {
    return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
  }

  if (confidence === "medium") {
    return "bg-amber-500/15 text-amber-700 dark:text-amber-300";
  }

  return "bg-ui-6/10 text-ui-4 dark:text-ui-8";
}
