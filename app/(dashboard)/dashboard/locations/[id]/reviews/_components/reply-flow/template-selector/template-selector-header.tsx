"use client";

import type React from "react";
import { Settings2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTranslations } from "next-intl";
import type { ReviewTemplate } from "@/lib/db/schema";
import type { SupportedLanguage } from "@/lib/validations/review-templates";
import type { TemplateRecommendation } from "./template-selector-helpers";
import { TemplateLibraryMenu } from "./template-library-menu";

interface TemplateSelectorHeaderProps {
  rating?: number;
  recommendations: TemplateRecommendation[];
  isLibraryOpen: boolean;
  onLibraryOpenChange: (open: boolean) => void;
  disabled: boolean;
  isApplying: boolean;
  language: SupportedLanguage;
  onApplyTemplate: (template: ReviewTemplate) => void;
  onManageTemplates: () => void;
}

export function TemplateSelectorHeader({
  rating,
  recommendations,
  isLibraryOpen,
  onLibraryOpenChange,
  disabled,
  isApplying,
  language,
  onApplyTemplate,
  onManageTemplates,
}: TemplateSelectorHeaderProps): React.JSX.Element {
  const t = useTranslations("review_templates");

  return (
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
          <TemplateLibraryMenu
            recommendations={recommendations}
            open={isLibraryOpen}
            onOpenChange={onLibraryOpenChange}
            disabled={disabled}
            isApplying={isApplying}
            language={language}
            onApplyTemplate={onApplyTemplate}
            onManageTemplates={() => {
              onLibraryOpenChange(false);
              onManageTemplates();
            }}
          />
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onManageTemplates}
          className="gap-2 border-border hover:border-border hover:bg-brand-500/10"
        >
          <Settings2 className="h-3.5 w-3.5" />
          {t("manage_templates")}
        </Button>
      </div>
    </div>
  );
}
