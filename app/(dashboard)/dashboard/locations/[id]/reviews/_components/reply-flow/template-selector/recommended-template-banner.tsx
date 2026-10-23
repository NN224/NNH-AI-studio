"use client";

import type React from "react";
import {
  FileText,
  Star,
  MapPin,
  Clock3,
  CheckCircle2,
} from "lucide-react";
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

interface RecommendedTemplateBannerProps {
  recommendation: TemplateRecommendation;
  rating?: number;
  language: SupportedLanguage;
  selected: boolean;
  disabled: boolean;
  isApplying: boolean;
  onApply: () => void;
}

export function RecommendedTemplateBanner({
  recommendation,
  rating,
  language,
  selected,
  disabled,
  isApplying,
  onApply,
}: RecommendedTemplateBannerProps): React.JSX.Element {
  const t = useTranslations("review_templates");
  const { getRatingDisplay, getSentimentLabel, getConfidenceLabel } =
    useTemplateLabels();

  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-ui-2/80 p-4 shadow-sm",
        selected && "border-border ring-1 ring-brand-500/40",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-amber-500/15 text-amber-700 hover:bg-amber-500/15 dark:text-amber-300">
              {t("recommended")}
            </Badge>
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
          <div>
            <h4 className="text-base font-semibold">
              {recommendation.template.name}
            </h4>
            <p className="text-xs text-muted-foreground">
              {t("recommended_template_banner", {
                rating: rating ?? recommendation.template.maxRating,
              })}
            </p>
          </div>
        </div>

        <Button
          type="button"
          onClick={onApply}
          disabled={disabled || isApplying}
          isLoading={isApplying}
          loadingText={t("applying_template")}
          className="gap-2"
        >
          <FileText className="h-4 w-4" />
          {t("apply_template")}
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge variant="outline">
          <Star className="mr-1 h-3 w-3 fill-yellow-400 text-yellow-400" />
          {getRatingDisplay(
            recommendation.template.minRating,
            recommendation.template.maxRating,
          )}
        </Badge>
        <Badge
          variant="outline"
          className={cn(
            "border-transparent",
            getSentimentVariant(
              recommendation.template.targetSentiment as TargetSentiment,
            ),
          )}
        >
          {getSentimentLabel(recommendation.template)}
        </Badge>
        <Badge variant="outline">
          {t("used_times", {
            count: recommendation.template.usageCount,
          })}
        </Badge>
        <Badge variant="outline" className="gap-1">
          <MapPin className="h-3 w-3" />
          {recommendation.isLocationSpecific
            ? t("scope_location")
            : t("scope_global")}
        </Badge>
        {recommendation.lastUsedLabel !== null && (
          <Badge variant="outline" className="gap-1">
            <Clock3 className="h-3 w-3" />
            {t("last_used", {
              time: recommendation.lastUsedLabel,
            })}
          </Badge>
        )}
        {selected && (
          <Badge className="bg-blue-500/15 text-blue-700 hover:bg-blue-500/15 dark:text-blue-300">
            <CheckCircle2 className="h-3 w-3" />
            {t("active_in_editor")}
          </Badge>
        )}
      </div>

      <div className="mt-4 space-y-2">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          {t("why_recommended")}
        </p>
        <div className="flex flex-wrap gap-2">
          {recommendation.reasons.map((reason) => (
            <Badge
              key={`${recommendation.template.id}-${reason}`}
              variant="outline"
              className="border-border bg-brand-500/5 text-caption"
            >
              {reason}
            </Badge>
          ))}
        </div>
      </div>

      {typeof recommendation.template.description === "string" &&
        recommendation.template.description.length > 0 && (
          <p className="mt-4 text-sm text-muted-foreground">
            {recommendation.template.description}
          </p>
        )}

      <div className="mt-4 rounded-xl border border-border bg-muted/50 p-3 text-sm text-muted-foreground">
        {getContentPreview(
          recommendation.template.content as TemplateContent,
          language,
        )}
      </div>
    </div>
  );
}
