"use client";

import type React from "react";
import {
  Pencil,
  Trash2,
  Star,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { ReviewTemplate, TemplateContent } from "@/lib/db/schema";
import type { TargetSentiment } from "@/lib/validations/review-templates";
import { getContentPreview, countSpintax } from "./template-row-helpers";

interface TemplateRowProps {
  template: ReviewTemplate;
  expanded: boolean;
  onToggleExpand: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function TemplateRow({
  template,
  expanded,
  onToggleExpand,
  onEdit,
  onDelete,
}: TemplateRowProps): React.JSX.Element {
  const t = useTranslations("review_templates");

  const content = template.content as TemplateContent;
  const preview = getContentPreview(content);
  const spintaxCount = countSpintax(content);

  const getRatingBadge = (min: number, max: number): React.JSX.Element => {
    if (min === 1 && max === 5) {
      return (
        <Badge variant="outline" className="text-xs">
          {t("all_ratings")}
        </Badge>
      );
    }
    if (min === max) {
      return (
        <Badge variant="outline" className="text-xs gap-1">
          <Star className="h-3 w-3 fill-warning-bg text-warning" />
          {min}
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="text-xs gap-1">
        <Star className="h-3 w-3 fill-warning-bg text-warning" />
        {min}-{max}
      </Badge>
    );
  };

  const getSentimentBadge = (
    sentiment: TargetSentiment,
  ): React.JSX.Element | null => {
    if (sentiment === "all") return null;

    const colorMap: Record<string, string> = {
      positive:
        "bg-success-bg/10 text-success dark:bg-success-bg/10 dark:text-success",
      neutral:
        "bg-warning-bg/10 text-warning dark:bg-warning-bg/10 dark:text-warning",
      negative:
        "bg-danger-bg/10 text-danger dark:bg-danger-bg/10 dark:text-danger",
    };

    return (
      <Badge variant="outline" className={cn("text-xs", colorMap[sentiment])}>
        {t(`sentiment_${sentiment}`)}
      </Badge>
    );
  };

  return (
    <Card
      size="compact"
      className={cn("p-3", template.isActive !== true && "opacity-50")}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 cursor-pointer" onClick={onToggleExpand}>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium">{template.name}</span>
            {template.isDefault === true && (
              <Badge
                variant="secondary"
                className="text-xs bg-success-bg/10 text-success dark:bg-success-bg/10 dark:text-success"
              >
                {t("default")}
              </Badge>
            )}
            {template.isActive !== true && (
              <Badge variant="outline" className="text-xs">
                {t("inactive")}
              </Badge>
            )}
            {spintaxCount > 0 && (
              <Badge variant="secondary" className="text-xs gap-1">
                <Sparkles className="h-3 w-3" />
                {spintaxCount}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            {getRatingBadge(template.minRating, template.maxRating)}
            {getSentimentBadge(template.targetSentiment as TargetSentiment)}
            <span className="text-xs text-muted-foreground">
              {t("used_times", {
                count: template.usageCount,
              })}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("edit_template")}
            onClick={onEdit}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("delete")}
            className="text-destructive hover:text-destructive"
            onClick={onDelete}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={template.name}
            aria-expanded={expanded}
            onClick={onToggleExpand}
          >
            {expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {expanded && (
        <>
          <Separator className="my-3" />
          <div className="space-y-2">
            {template.description !== null &&
              template.description.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {template.description}
                </p>
              )}
            <div className="rounded-lg border border-border bg-muted/50 p-3 text-sm whitespace-pre-wrap">
              {preview.length > 200 ? `${preview.slice(0, 200)}...` : preview}
            </div>
            {((content.en?.length ?? 0) > 1 ||
              (content.ar?.length ?? 0) > 1 ||
              (content.ru?.length ?? 0) > 1) && (
              <p className="text-xs text-muted-foreground">
                {t("variants_count", {
                  en: content.en?.length ?? 0,
                  ar: content.ar?.length ?? 0,
                })}
              </p>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
