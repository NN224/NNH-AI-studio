"use client";

import { useTranslations } from "next-intl";
import type { ReviewTemplate } from "@/lib/db/schema";
import type { RecommendationConfidence } from "./template-selector-helpers";

export function useTemplateLabels(): {
  getRatingDisplay: (min: number, max: number) => string;
  getSentimentLabel: (template: ReviewTemplate) => string;
  getConfidenceLabel: (confidence: RecommendationConfidence) => string;
} {
  const t = useTranslations("review_templates");

  const getRatingDisplay = (min: number, max: number): string => {
    if (min === 1 && max === 5) return t("all_ratings");
    if (min === max) return `${min}★`;
    return `${min}★-${max}★`;
  };

  const getSentimentLabel = (template: ReviewTemplate): string => {
    return t(`sentiment_${template.targetSentiment}`);
  };

  const getConfidenceLabel = (confidence: RecommendationConfidence): string => {
    if (confidence === "high") return t("confidence_high");
    if (confidence === "medium") return t("confidence_medium");
    return t("confidence_baseline");
  };

  return { getRatingDisplay, getSentimentLabel, getConfidenceLabel };
}
