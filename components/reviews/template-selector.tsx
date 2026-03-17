"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  FileText,
  Star,
  ChevronDown,
  Settings2,
  Sparkles,
  MapPin,
  Clock3,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import {
  getReviewTemplatesAction,
  useReviewTemplateAction,
} from "@/app/actions/review-templates";
import { getSentimentFromRating } from "@/lib/validations/review-templates";
import { useServerAction } from "@/hooks/use-server-action";
import { cn } from "@/lib/utils";
import { useTranslations, useLocale } from "next-intl";
import type { ReviewTemplate, TemplateContent } from "@/lib/db/schema";
import type {
  SupportedLanguage,
  TargetSentiment,
} from "@/lib/validations/review-templates";

export interface TemplateSelectionResult {
  template: ReviewTemplate;
  content: string;
}

type RecommendationConfidence = "high" | "medium" | "baseline";

interface TemplateRecommendation {
  template: ReviewTemplate;
  confidence: RecommendationConfidence;
  isLocationSpecific: boolean;
  lastUsedLabel: string | null;
  primaryReason: string;
  reasons: string[];
  score: number;
}

interface TemplateSelectorProps {
  locationId?: string;
  rating?: number;
  reviewerName?: string;
  businessName?: string;
  reviewSnippet?: string;
  onSelectTemplate: (selection: TemplateSelectionResult) => void;
  onManageTemplates: () => void;
  disabled?: boolean;
  enabled?: boolean;
  selectedTemplateId?: string | null;
  className?: string;
}

function getContentPreview(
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

function getSentimentVariant(sentiment: TargetSentiment): string {
  switch (sentiment) {
    case "positive":
      return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "neutral":
      return "bg-amber-500/10 text-amber-700 dark:text-amber-300";
    case "negative":
      return "bg-rose-500/10 text-rose-700 dark:text-rose-300";
    default:
      return "bg-zinc-500/10 text-zinc-700 dark:text-zinc-300";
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

function getRelativeTimeLabel(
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

export function TemplateSelector({
  locationId,
  rating,
  reviewerName,
  businessName,
  reviewSnippet,
  onSelectTemplate,
  onManageTemplates,
  disabled = false,
  enabled = true,
  selectedTemplateId,
  className,
}: TemplateSelectorProps): React.JSX.Element {
  const t = useTranslations("review_templates");
  const locale = useLocale();
  const language: SupportedLanguage = locale === "ar" ? "ar" : "en";
  const sentiment =
    typeof rating === "number" ? getSentimentFromRating(rating) : undefined;

  const [templates, setTemplates] = useState<ReviewTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const { execute: executeUseTemplate, isPending: isApplying } =
    useServerAction(useReviewTemplateAction, {
      showSuccessToast: false,
      showErrorToast: true,
    });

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

  const handleApplyTemplate = useCallback(
    async (template: ReviewTemplate): Promise<void> => {
      const result = await executeUseTemplate({
        templateId: template.id,
        language,
        reviewerName,
        businessName,
        rating,
        reviewSnippet,
      });

      if (
        result !== undefined &&
        result !== null &&
        result.data !== undefined &&
        result.data !== null &&
        result.data.content !== undefined &&
        result.data.content.length > 0
      ) {
        onSelectTemplate({
          template,
          content: result.data.content,
        });
        setIsLibraryOpen(false);
      }
    },
    [
      businessName,
      executeUseTemplate,
      language,
      onSelectTemplate,
      rating,
      reviewSnippet,
      reviewerName,
    ],
  );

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

  const getConfidenceClass = (confidence: RecommendationConfidence): string => {
    if (confidence === "high") {
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
    }

    if (confidence === "medium") {
      return "bg-amber-500/15 text-amber-700 dark:text-amber-300";
    }

    return "bg-zinc-500/10 text-zinc-700 dark:text-zinc-300";
  };

  return (
    <div
      className={cn(
        "rounded-2xl border border-orange-500 bg-gradient-to-br from-orange-500/10 via-background to-blue-500/5 p-4 shadow-[0_0_0_1px_rgba(255,107,0,0.08)]",
        className,
      )}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge className="bg-amber-500/15 text-amber-700 hover:bg-amber-500/15 dark:text-amber-300">
                <Sparkles className="h-3 w-3" />
                {t("suggested_templates")}
              </Badge>
              {typeof rating === "number" && (
                <span className="text-xs text-muted-foreground">
                  {t("recommended_for_rating", { rating })}
                </span>
              )}
            </div>
            <div>
              <h3 className="text-sm font-semibold">
                {t("template_workflow_title")}
              </h3>
              <p className="text-xs text-muted-foreground">
                {t("template_workflow_desc")}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {recommendations.length > 0 && (
              <DropdownMenu
                open={isLibraryOpen}
                onOpenChange={setIsLibraryOpen}
              >
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={disabled || isApplying}
                    className="gap-2 border-orange-500/60 hover:border-orange-500 hover:bg-orange-500/10"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    {t("browse_templates")}
                    <ChevronDown className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80">
                  {recommendations.map((recommendation) => {
                    const content = recommendation.template
                      .content as TemplateContent;
                    const preview = getContentPreview(content, language);

                    return (
                      <DropdownMenuItem
                        key={recommendation.template.id}
                        onClick={() =>
                          void handleApplyTemplate(recommendation.template)
                        }
                        disabled={isApplying}
                        className="flex flex-col items-start gap-1 py-2"
                      >
                        <div className="flex w-full items-center gap-2">
                          <span className="flex-1 truncate font-medium">
                            {recommendation.template.name}
                          </span>
                          {recommendation.template.isDefault === true && (
                            <Badge
                              variant="secondary"
                              className="text-[10px] h-4 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            >
                              {t("default")}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                            {getRatingDisplay(
                              recommendation.template.minRating,
                              recommendation.template.maxRating,
                            )}
                          </span>
                          <span
                            className={cn(
                              "rounded-full px-1.5 py-0.5 text-[10px]",
                              getSentimentVariant(
                                recommendation.template
                                  .targetSentiment as TargetSentiment,
                              ),
                            )}
                          >
                            {getSentimentLabel(recommendation.template)}
                          </span>
                        </div>
                        <p className="line-clamp-2 text-xs text-muted-foreground">
                          {preview}
                        </p>
                      </DropdownMenuItem>
                    );
                  })}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => {
                      setIsLibraryOpen(false);
                      onManageTemplates();
                    }}
                    className="gap-2"
                  >
                    <Settings2 className="h-4 w-4" />
                    {t("manage_templates")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onManageTemplates}
              className="gap-2 border-orange-500/60 hover:border-orange-500 hover:bg-orange-500/10"
            >
              <Settings2 className="h-3.5 w-3.5" />
              {t("manage_templates")}
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center rounded-xl border border-dashed border-orange-500/60 py-8">
            <div className="h-6 w-6 animate-spin rounded-full border-b-2 border-primary" />
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-dashed border-orange-500/60 bg-zinc-900/50 p-5 text-sm">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-medium">
                  <AlertCircle className="h-4 w-4 text-amber-500" />
                  <span>{t("load_templates_failed")}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("load_templates_failed_desc")}
                </p>
              </div>
              <Button
                type="button"
                onClick={() => void loadTemplates()}
                disabled={disabled}
                variant="outline"
                className="gap-2 self-start"
              >
                {t("retry")}
              </Button>
            </div>
          </div>
        ) : suggestedTemplates.length === 0 ? (
          <div className="rounded-xl border border-dashed border-orange-500/60 bg-zinc-900/50 p-5 text-sm">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <p className="font-medium">{t("no_templates")}</p>
                <p className="text-xs text-muted-foreground">
                  {hasLoaded === true
                    ? t("no_matching_templates")
                    : t("no_templates_hint")}
                </p>
              </div>
              <Button
                type="button"
                onClick={onManageTemplates}
                disabled={disabled}
                className="gap-2 self-start"
              >
                <FileText className="h-4 w-4" />
                {t("create_template")}
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            {recommendedTemplate !== undefined && (
              <div
                className={cn(
                  "rounded-2xl border border-orange-500/60 bg-zinc-900/80 p-4 shadow-sm",
                  selectedTemplateId === recommendedTemplate.template.id &&
                    "border-orange-500 ring-1 ring-orange-500/40",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-amber-500/15 text-amber-700 hover:bg-amber-500/15 dark:text-amber-300">
                        {t("recommended")}
                      </Badge>
                      <Badge
                        className={getConfidenceClass(
                          recommendedTemplate.confidence,
                        )}
                      >
                        {getConfidenceLabel(recommendedTemplate.confidence)}
                      </Badge>
                      {recommendedTemplate.template.isDefault === true && (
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
                        {recommendedTemplate.template.name}
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        {t("recommended_template_banner", {
                          rating:
                            rating ?? recommendedTemplate.template.maxRating,
                        })}
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    onClick={() =>
                      void handleApplyTemplate(recommendedTemplate.template)
                    }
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
                      recommendedTemplate.template.minRating,
                      recommendedTemplate.template.maxRating,
                    )}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={cn(
                      "border-transparent",
                      getSentimentVariant(
                        recommendedTemplate.template
                          .targetSentiment as TargetSentiment,
                      ),
                    )}
                  >
                    {getSentimentLabel(recommendedTemplate.template)}
                  </Badge>
                  <Badge variant="outline">
                    {t("used_times", {
                      count: recommendedTemplate.template.usageCount,
                    })}
                  </Badge>
                  <Badge variant="outline" className="gap-1">
                    <MapPin className="h-3 w-3" />
                    {recommendedTemplate.isLocationSpecific
                      ? t("scope_location")
                      : t("scope_global")}
                  </Badge>
                  {recommendedTemplate.lastUsedLabel !== null && (
                    <Badge variant="outline" className="gap-1">
                      <Clock3 className="h-3 w-3" />
                      {t("last_used", {
                        time: recommendedTemplate.lastUsedLabel,
                      })}
                    </Badge>
                  )}
                  {selectedTemplateId === recommendedTemplate.template.id && (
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
                    {recommendedTemplate.reasons.map((reason) => (
                      <Badge
                        key={`${recommendedTemplate.template.id}-${reason}`}
                        variant="outline"
                        className="border-orange-500/40 bg-orange-500/5 text-[11px]"
                      >
                        {reason}
                      </Badge>
                    ))}
                  </div>
                </div>

                {typeof recommendedTemplate.template.description === "string" &&
                  recommendedTemplate.template.description.length > 0 && (
                    <p className="mt-4 text-sm text-muted-foreground">
                      {recommendedTemplate.template.description}
                    </p>
                  )}

                <div className="mt-4 rounded-xl border border-orange-500/30 bg-muted/50 p-3 text-sm text-muted-foreground">
                  {getContentPreview(
                    recommendedTemplate.template.content as TemplateContent,
                    language,
                  )}
                </div>
              </div>
            )}

            <div className="space-y-3">
              {suggestedTemplates.slice(1).map((recommendation) => {
                const preview = getContentPreview(
                  recommendation.template.content as TemplateContent,
                  language,
                );

                return (
                  <div
                    key={recommendation.template.id}
                    className={cn(
                      "rounded-2xl border border-orange-500/50 bg-zinc-900/70 p-4",
                      selectedTemplateId === recommendation.template.id &&
                        "border-orange-500 ring-1 ring-orange-500/30",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="truncate font-medium">
                            {recommendation.template.name}
                          </h4>
                          <Badge
                            className={getConfidenceClass(
                              recommendation.confidence,
                            )}
                          >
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
                          <Badge variant="outline" className="text-[11px]">
                            {getRatingDisplay(
                              recommendation.template.minRating,
                              recommendation.template.maxRating,
                            )}
                          </Badge>
                          <Badge
                            variant="outline"
                            className={cn(
                              "border-transparent text-[11px]",
                              getSentimentVariant(
                                recommendation.template
                                  .targetSentiment as TargetSentiment,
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
                          <p className="text-[11px] text-muted-foreground">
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
                        onClick={() =>
                          void handleApplyTemplate(recommendation.template)
                        }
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
                    {selectedTemplateId === recommendation.template.id && (
                      <div className="mt-3">
                        <Badge className="bg-blue-500/15 text-blue-700 hover:bg-blue-500/15 dark:text-blue-300">
                          <CheckCircle2 className="h-3 w-3" />
                          {t("active_in_editor")}
                        </Badge>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
