"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getReviewTemplatesAction } from "@/app/actions/review-templates";
import type { ReviewTemplate } from "@/lib/db/schema";
import type { TargetSentiment } from "@/lib/validations/review-templates";
import {
  getRelativeTimeLabel,
  type RecommendationConfidence,
  type TemplateRecommendation,
} from "./template-selector-helpers";

interface UseTemplateRecommendationsArgs {
  enabled: boolean;
  locationId?: string;
  rating?: number;
  sentiment?: TargetSentiment;
}

export function useTemplateRecommendations({
  enabled,
  locationId,
  rating,
  sentiment,
}: UseTemplateRecommendationsArgs): {
  isLoading: boolean;
  hasLoaded: boolean;
  loadError: boolean;
  loadTemplates: () => Promise<void>;
  recommendations: TemplateRecommendation[];
  suggestedTemplates: TemplateRecommendation[];
  recommendedTemplate: TemplateRecommendation | undefined;
} {
  const t = useTranslations("review_templates");
  const locale = useLocale();

  const [templates, setTemplates] = useState<ReviewTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const loadTemplates = useCallback(async (): Promise<void> => {
    if (enabled !== true) {
      return;
    }

    setIsLoading(true);
    setLoadError(false);

    try {
      const result = await getReviewTemplatesAction({
        locationId,
        rating,
        sentiment,
        activeOnly: true,
      });

      if (result.success === true && result.data !== undefined) {
        setTemplates(result.data.templates);
        setLoadError(false);
      } else {
        setTemplates([]);
        setLoadError(true);
      }
    } catch {
      setTemplates([]);
      setLoadError(true);
    }

    setHasLoaded(true);
    setIsLoading(false);
  }, [enabled, locationId, rating, sentiment]);

  useEffect(() => {
    if (enabled !== true) {
      return;
    }

    void loadTemplates();
  }, [enabled, loadTemplates]);

  const buildRecommendation = useCallback(
    (template: ReviewTemplate): TemplateRecommendation => {
      let score = 0;
      const reasons: string[] = [];

      const isLocationSpecific =
        locationId !== undefined &&
        locationId.length > 0 &&
        template.locationId === locationId;

      if (isLocationSpecific) {
        score += 32;
        reasons.push(t("reason_location_specific"));
      } else {
        score += 10;
        reasons.push(t("reason_global_template"));
      }

      if (typeof rating === "number") {
        if (template.minRating === rating && template.maxRating === rating) {
          score += 34;
          reasons.push(t("reason_exact_rating", { rating }));
        } else if (
          template.minRating <= rating &&
          template.maxRating >= rating
        ) {
          if (template.maxRating - template.minRating <= 1) {
            score += 26;
            reasons.push(
              t("reason_tight_rating_range", {
                min: template.minRating,
                max: template.maxRating,
              }),
            );
          } else {
            score += 18;
            reasons.push(
              t("reason_rating_range", {
                min: template.minRating,
                max: template.maxRating,
              }),
            );
          }
        }
      }

      if (sentiment !== undefined) {
        if (template.targetSentiment === sentiment) {
          score += 22;
          reasons.push(
            t("reason_sentiment_match", {
              sentiment: t(`sentiment_${sentiment}`),
            }),
          );
        } else if (template.targetSentiment === "all") {
          score += 10;
          reasons.push(t("reason_sentiment_fallback"));
        }
      }

      if (template.isDefault === true) {
        score += 20;
        reasons.push(t("reason_default_template"));
      }

      if (template.usageCount > 0) {
        score += Math.min(template.usageCount, 12);
        reasons.push(t("reason_proven_usage", { count: template.usageCount }));
      }

      const lastUsedLabel = getRelativeTimeLabel(template.lastUsedAt, locale);

      if (lastUsedLabel !== null) {
        score += 4;
        reasons.push(t("reason_recently_used"));
      }

      const uniqueReasons = [...new Set(reasons)];
      const confidence: RecommendationConfidence =
        score >= 90 ? "high" : score >= 65 ? "medium" : "baseline";

      return {
        template,
        confidence,
        isLocationSpecific,
        lastUsedLabel,
        primaryReason:
          uniqueReasons[0] !== undefined
            ? uniqueReasons[0]
            : t("reason_general_match"),
        reasons: uniqueReasons.slice(0, 4),
        score,
      };
    },
    [locale, locationId, rating, sentiment, t],
  );

  const recommendations = useMemo(() => {
    return [...templates].map(buildRecommendation).sort((left, right) => {
      if (left.score !== right.score) {
        return right.score - left.score;
      }

      if (left.template.usageCount !== right.template.usageCount) {
        return right.template.usageCount - left.template.usageCount;
      }

      return left.template.name.localeCompare(right.template.name);
    });
  }, [buildRecommendation, templates]);

  const suggestedTemplates = useMemo(
    () => recommendations.slice(0, 3),
    [recommendations],
  );

  const recommendedTemplate =
    suggestedTemplates.length > 0 ? suggestedTemplates[0] : undefined;

  return {
    isLoading,
    hasLoaded,
    loadError,
    loadTemplates,
    recommendations,
    suggestedTemplates,
    recommendedTemplate,
  };
}
