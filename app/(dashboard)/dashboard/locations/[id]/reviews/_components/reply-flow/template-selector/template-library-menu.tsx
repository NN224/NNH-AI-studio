"use client";

import type React from "react";
import { FileText, Star, ChevronDown, Settings2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { ReviewTemplate, TemplateContent } from "@/lib/db/schema";
import type {
  SupportedLanguage,
  TargetSentiment,
} from "@/lib/validations/review-templates";
import {
  getContentPreview,
  getSentimentVariant,
  type TemplateRecommendation,
} from "./template-selector-helpers";
import { useTemplateLabels } from "./use-template-labels";

interface TemplateLibraryMenuProps {
  recommendations: TemplateRecommendation[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  disabled: boolean;
  isApplying: boolean;
  language: SupportedLanguage;
  onApplyTemplate: (template: ReviewTemplate) => void;
  onManageTemplates: () => void;
}

export function TemplateLibraryMenu({
  recommendations,
  open,
  onOpenChange,
  disabled,
  isApplying,
  language,
  onApplyTemplate,
  onManageTemplates,
}: TemplateLibraryMenuProps): React.JSX.Element {
  const t = useTranslations("review_templates");
  const { getRatingDisplay, getSentimentLabel } = useTemplateLabels();

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || isApplying}
          className="gap-2 border-border hover:border-border hover:bg-brand-500/10"
        >
          <FileText className="h-3.5 w-3.5" />
          {t("browse_templates")}
          <ChevronDown className="h-3.5 w-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        {recommendations.map((recommendation) => {
          const content = recommendation.template.content as TemplateContent;
          const preview = getContentPreview(content, language);

          return (
            <DropdownMenuItem
              key={recommendation.template.id}
              onClick={() => onApplyTemplate(recommendation.template)}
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
                    className="text-2xs h-4 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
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
                    "rounded-full px-1.5 py-0.5 text-2xs",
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
            onOpenChange(false);
            onManageTemplates();
          }}
          className="gap-2"
        >
          <Settings2 className="h-4 w-4" />
          {t("manage_templates")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
