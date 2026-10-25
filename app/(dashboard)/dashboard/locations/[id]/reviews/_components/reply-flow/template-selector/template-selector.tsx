"use client";

import type React from "react";
import { useCallback, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useReviewTemplateAction } from "@/app/actions/review-templates";
import { getSentimentFromRating } from "@/lib/validations/review-templates";
import { useServerAction } from "@/hooks/use-server-action";
import { Card } from "@/components/ui/card";
import type { ReviewTemplate } from "@/lib/db/schema";
import { useTemplateRecommendations } from "./use-template-recommendations";
import { TemplateSelectorHeader } from "./template-selector-header";
import { SelectorLoadingNotice, SelectorErrorNotice } from "./selector-notices";
import { RecommendedTemplateBanner } from "./recommended-template-banner";
import { SuggestedTemplateCard } from "./suggested-template-card";
import { StarterTemplatesSection } from "./starter-templates-section";

export interface TemplateSelectionResult {
  template: Pick<ReviewTemplate, "id" | "name">;
  content: string;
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
  const locale = useLocale();
  const t = useTranslations("review_templates");
  const language: "ar" | "en" = locale === "ar" ? "ar" : "en";
  const sentiment =
    typeof rating === "number" ? getSentimentFromRating(rating) : undefined;

  const [isLibraryOpen, setIsLibraryOpen] = useState(false);

  const {
    isLoading,
    loadError,
    loadTemplates,
    recommendations,
    suggestedTemplates,
    recommendedTemplate,
  } = useTemplateRecommendations({ enabled, locationId, rating, sentiment });

  const { execute: executeUseTemplate, isPending: isApplying } =
    useServerAction(useReviewTemplateAction, {
      showSuccessToast: false,
      showErrorToast: true,
    });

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

  return (
    <Card size="compact" className={className}>
      <div className="flex flex-col gap-4">
        <TemplateSelectorHeader
          rating={rating}
          recommendations={recommendations}
          isLibraryOpen={isLibraryOpen}
          onLibraryOpenChange={setIsLibraryOpen}
          disabled={disabled}
          isApplying={isApplying}
          language={language}
          onApplyTemplate={(template) => void handleApplyTemplate(template)}
          onManageTemplates={onManageTemplates}
        />

        {isLoading ? (
          <SelectorLoadingNotice />
        ) : loadError ? (
          <SelectorErrorNotice
            onRetry={() => void loadTemplates()}
            disabled={disabled}
          />
        ) : suggestedTemplates.length === 0 ? null : (
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            {recommendedTemplate !== undefined && (
              <RecommendedTemplateBanner
                recommendation={recommendedTemplate}
                rating={rating}
                language={language}
                selected={
                  selectedTemplateId === recommendedTemplate.template.id
                }
                disabled={disabled}
                isApplying={isApplying}
                onApply={() =>
                  void handleApplyTemplate(recommendedTemplate.template)
                }
              />
            )}

            <div className="space-y-3">
              {suggestedTemplates.slice(1).map((recommendation) => (
                <SuggestedTemplateCard
                  key={recommendation.template.id}
                  recommendation={recommendation}
                  language={language}
                  selected={selectedTemplateId === recommendation.template.id}
                  disabled={disabled}
                  isApplying={isApplying}
                  onApply={() =>
                    void handleApplyTemplate(recommendation.template)
                  }
                />
              ))}
            </div>
          </div>
        )}

        {!isLoading && (
          <StarterTemplatesSection
            locationId={locationId}
            rating={rating}
            reviewerName={reviewerName}
            businessName={businessName}
            hasComment={(reviewSnippet ?? "").trim() !== ""}
            language={language}
            selectedTemplateId={selectedTemplateId}
            disabled={disabled}
            showCreateLink={suggestedTemplates.length === 0}
            onApply={(starter, content) => {
              onSelectTemplate({
                template: { id: starter.id, name: t("starter_title") },
                content,
              });
              setIsLibraryOpen(false);
            }}
            onCreate={onManageTemplates}
            onSaved={() => void loadTemplates()}
          />
        )}
      </div>
    </Card>
  );
}
