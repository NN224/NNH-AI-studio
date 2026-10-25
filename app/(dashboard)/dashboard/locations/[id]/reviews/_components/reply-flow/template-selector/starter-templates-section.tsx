"use client";

import type React from "react";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { FileText } from "lucide-react";
import { createReviewTemplateAction } from "@/app/actions/review-templates";
import { useServerAction } from "@/hooks/use-server-action";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  STARTER_TEMPLATES,
  fillStarterTemplate,
  reviewerFirstName,
  pickStarterTemplates,
  type StarterTemplate,
} from "@/lib/reviews/starter-templates";
import { getSentimentFromRating } from "@/lib/validations/review-templates";

interface StarterTemplatesSectionProps {
  locationId?: string;
  rating?: number;
  reviewerName?: string;
  businessName?: string;
  hasComment: boolean;
  language: "ar" | "en";
  selectedTemplateId?: string | null;
  disabled: boolean;
  /** Shown when the user has no templates of their own. */
  showCreateLink: boolean;
  onApply: (starter: StarterTemplate, content: string) => void;
  onCreate: () => void;
  onSaved: () => void;
}

export function StarterTemplatesSection({
  locationId,
  rating,
  reviewerName,
  businessName,
  hasComment,
  language,
  selectedTemplateId,
  disabled,
  showCreateLink,
  onApply,
  onCreate,
  onSaved,
}: StarterTemplatesSectionProps): React.JSX.Element {
  const t = useTranslations("review_templates");
  const { execute: save, isPending: isSaving } = useServerAction(
    createReviewTemplateAction,
    { showSuccessToast: false, showErrorToast: true },
  );

  const starters = useMemo(
    () =>
      typeof rating === "number"
        ? pickStarterTemplates(rating, hasComment)
        : [...STARTER_TEMPLATES],
    [rating, hasComment],
  );
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? starters : starters.slice(0, 2);
  const firstName = reviewerFirstName(reviewerName);

  const saveAsMine = async (starter: StarterTemplate): Promise<void> => {
    const number = starter.id.replace("starter-t", "");
    const result = await save({
      locationId,
      name: t("starter_saved_name", { number }),
      minRating: starter.minRating,
      maxRating: starter.maxRating,
      targetSentiment: getSentimentFromRating(starter.maxRating),
      content: { ar: [starter.content.ar], en: [starter.content.en] },
      isDefault: false,
    });
    if (result?.data !== undefined && result.data !== null) {
      toast.success(t("starter_saved"));
      onSaved();
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-medium">{t("starter_title")}</h4>
          <Badge variant="outline" className="text-caption">
            {t("starter_built_in")}
          </Badge>
        </div>
        {showCreateLink && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCreate}
            disabled={disabled}
            className="gap-2"
          >
            <FileText className="h-3.5 w-3.5" />
            {t("create_template")}
          </Button>
        )}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {visible.map((starter) => (
          <Card
            key={starter.id}
            size="compact"
            className={cn(
              "gap-3",
              selectedTemplateId === starter.id && "ring-1 ring-ring",
            )}
          >
            <p
              dir="auto"
              className="line-clamp-4 text-xs text-muted-foreground"
            >
              {fillStarterTemplate(starter.content[language], {
                firstName,
                businessName,
              })}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  onApply(
                    starter,
                    fillStarterTemplate(starter.content[language], {
                      firstName,
                      businessName,
                    }),
                  )
                }
              >
                {t("starter_use")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled || isSaving}
                onClick={() => void saveAsMine(starter)}
              >
                {t("starter_save")}
              </Button>
            </div>
          </Card>
        ))}
      </div>
      {starters.length > 2 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? t("starter_less") : t("starter_more")}
        </Button>
      )}
    </div>
  );
}
