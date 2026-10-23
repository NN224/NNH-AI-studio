"use client";

import type React from "react";
import { FileText, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { TemplateContent } from "@/lib/db/schema";
import type { SupportedLanguage, TargetSentiment } from "@/lib/validations/review-templates";
import {
  getContentPreview,
  getSentimentVariant,
  getConfidenceClass,
  type TemplateRecommendation,
} from "./template-selector-helpers";
import { useTemplateLabels } from "./use-template-labels";

interface SuggestedTemplateCardProps {
  recommendation: TemplateRecommendation;
  language: SupportedLanguage;
  selected: boolean;
  disabled: boolean;
  isApplying: boolean;
  onApply: () => void;
}

export function SuggestedTemplateCard({
  recommendation,
  language,
  selected,
  disabled,
  isApplying,
  onApply,
}: SuggestedTemplateCardProps): React.JSX.Element {
  const t = useTranslations("review_templates");
  const { getRatingDisplay, getSentimentLabel, getConfidenceLabel } =
    useTemplateLabels();

  const preview = getContentPreview(
    recommendation.template.content as TemplateContent,
    language,
  );

  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-ui-2/70 p-4",
        selected && "border-border ring-1 ring-brand-500/30",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="truncate font-medium">
              {recommendation.template.name}
            </h4>
            <Badge className={getConfidenceClass(recommendation.confidence)}>
              {getConfidenceLabel(recommendation.confidence)}
            </Badge>
            {recommendation.template.isDefault === true && (
              <Badge
                variant="secondary"
                className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              >
                {t("default")}
              </Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="text-caption">
              {getRatingDisplay(
                recommendation.template.minRating,
                recommendation.template.maxRating,
              )}
            </Badge>
            <Badge
              variant="outline"
              className={cn(
                "border-transparent text-caption",
                getSentimentVariant(
                  recommendation.template.targetSentiment as TargetSentiment,
                ),
              )}
            >
              {getSentimentLabel(recommendation.template)}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {recommendation.primaryReason}
          </p>
          {recommendation.lastUsedLabel !== null && (
            <p className="text-caption text-muted-foreground">
              {t("last_used", {
                time: recommendation.lastUsedLabel,
              })}
            </p>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onApply}
          disabled={disabled || isApplying}
          className="gap-2"
        >
          <FileText className="h-3.5 w-3.5" />
          {t("apply")}
        </Button>
      </div>

      <p className="mt-3 line-clamp-3 text-xs text-muted-foreground">
        {preview}
      </p>
      {selected && (
        <div className="mt-3">
          <Badge className="bg-blue-500/15 text-blue-700 hover:bg-blue-500/15 dark:text-blue-300">
            <CheckCircle2 className="h-3 w-3" />
            {t("active_in_editor")}
          </Badge>
        </div>
      )}
    </div>
  );
}
