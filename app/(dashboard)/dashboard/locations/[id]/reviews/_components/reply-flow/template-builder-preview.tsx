"use client";

import React from "react";
import {
  AlertCircle,
  Braces,
  Eye,
  Info,
  RefreshCw,
  Star,
  Variable,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { extractReviewSnippet } from "@/lib/utils/template-resolver";
import { LiveMobilePreview } from "./live-mobile-preview";
import {
  countSpintax,
  countVariables,
  getVariants,
  type TemplateBuilderFormData,
} from "./template-builder-schema";
import type { TemplateContent } from "@/lib/db/schema";
import type { SupportedLanguage } from "@/lib/validations/review-templates";

interface TemplateBuilderPreviewProps {
  previewContent: TemplateContent;
  currentContent: string;
  watchedValues: TemplateBuilderFormData;
  activeLanguage: SupportedLanguage;
  previewBusinessName: string;
  previewReviewerName: string;
  previewReviewText: string;
  previewRefresh: number;
  onRefresh: () => void;
}

export function TemplateBuilderPreview({
  activeLanguage,
  currentContent,
  onRefresh,
  previewBusinessName,
  previewContent,
  previewRefresh,
  previewReviewerName,
  previewReviewText,
  watchedValues,
}: TemplateBuilderPreviewProps): React.JSX.Element {
  const t = useTranslations("review_templates");
  const spintaxCount = countSpintax(currentContent);
  const variableCount = countVariables(currentContent);
  const variantCount = getVariants(currentContent).length;

  return (
        <div className="flex flex-col bg-muted/30">
          <div className="border-b px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-blue-500" />
                <span className="font-medium">{t("live_preview")}</span>
              </div>
              <Button
                className="gap-1.5"
                onClick={onRefresh}
                size="sm"
                type="button"
                variant="ghost"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {t("refresh_preview")}
              </Button>
            </div>
          </div>

          <ScrollArea className="flex-1">
            <div className="space-y-6 p-6">
              <div className="flex flex-wrap gap-2">
                {spintaxCount > 0 && (
                  <Badge className="gap-1" variant="secondary">
                    <Braces className="h-3 w-3" />
                    {t("spintax_detected", { count: spintaxCount })}
                  </Badge>
                )}
                {variableCount > 0 && (
                  <Badge className="gap-1" variant="secondary">
                    <Variable className="h-3 w-3" />
                    {t("variables_detected", { count: variableCount })}
                  </Badge>
                )}
                {variantCount > 1 && (
                  <Badge variant="secondary">
                    {t("variants_detected", { count: variantCount })}
                  </Badge>
                )}
              </div>

              <LiveMobilePreview
                businessName={previewBusinessName}
                content={previewContent}
                emptyState={t("preview_empty_state")}
                headerLabel={t("mobile_preview_heading")}
                language={activeLanguage}
                ownerLabel={t("business_owner_label")}
                ownerReplyLabel={t("owner_reply_label")}
                rating={5}
                refreshToken={previewRefresh}
                replyTimeLabel={t("sample_reply_time")}
                reviewText={previewReviewText}
                reviewTimeLabel={t("sample_review_time")}
                reviewerName={previewReviewerName}
              />

              <div className="flex items-start gap-2 text-xs text-muted-foreground">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <p>{t("preview_note")}</p>
              </div>

              <Card className="bg-muted/50">
                <CardContent className="pt-4">
                  <h4 className="mb-2 text-xs font-medium text-muted-foreground">
                    {t("routing_summary_title")}
                  </h4>

                  <div className="space-y-1.5 text-sm">
                    <div className="flex items-center gap-2">
                      <Star className="h-3.5 w-3.5 text-yellow-500" />
                      <span>
                        {watchedValues.minRating === watchedValues.maxRating
                          ? t("routing_exact_stars", {
                              count: watchedValues.minRating,
                            })
                          : t("routing_range_stars", {
                              min: watchedValues.minRating,
                              max: watchedValues.maxRating,
                            })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          watchedValues.targetSentiment === "positive" &&
                            "text-green-600",
                          watchedValues.targetSentiment === "neutral" &&
                            "text-yellow-600",
                          watchedValues.targetSentiment === "negative" &&
                            "text-red-600",
                          watchedValues.targetSentiment === "all" &&
                            "text-gray-600",
                        )}
                      >
                        {t(
                          `routing_sentiment_${watchedValues.targetSentiment}`,
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Info className="h-3.5 w-3.5" />
                      <span>{extractReviewSnippet(previewReviewText, 50)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </ScrollArea>
        </div>
  );
}
