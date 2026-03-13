"use client";

import React, { useState, useEffect, useCallback } from "react";
import { FileText, Star, ChevronDown, Settings2 } from "lucide-react";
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
import { useServerAction } from "@/hooks/use-server-action";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { ReviewTemplate } from "@/lib/db/schema";

interface TemplateSelectorProps {
  locationId?: string;
  rating?: number;
  reviewerName?: string;
  businessName?: string;
  onSelectTemplate: (content: string) => void;
  onManageTemplates: () => void;
  disabled?: boolean;
  className?: string;
}

export function TemplateSelector({
  locationId,
  rating,
  reviewerName,
  businessName,
  onSelectTemplate,
  onManageTemplates,
  disabled = false,
  className,
}: TemplateSelectorProps): React.JSX.Element {
  const t = useTranslations("review_templates");

  const [templates, setTemplates] = useState<ReviewTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Server action for using template
  const { execute: executeUseTemplate, isPending: isApplying } =
    useServerAction(useReviewTemplateAction, {
      showSuccessToast: false,
      showErrorToast: true,
      onSuccess: (data) => {
        if (
          data !== undefined &&
          data !== null &&
          data.content !== undefined &&
          data.content.length > 0
        ) {
          onSelectTemplate(data.content);
          setIsOpen(false);
        }
      },
    });

  // Load templates when dropdown opens
  const loadTemplates = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    const result = await getReviewTemplatesAction({
      locationId,
      rating,
      activeOnly: true,
    });
    if (result.success && result.data) {
      setTemplates(result.data.templates);
    }
    setIsLoading(false);
  }, [locationId, rating]);

  useEffect(() => {
    if (isOpen) {
      void loadTemplates();
    }
  }, [isOpen, loadTemplates]);

  const handleSelectTemplate = async (
    template: ReviewTemplate,
  ): Promise<void> => {
    await executeUseTemplate({
      templateId: template.id,
      reviewerName,
      businessName,
      rating,
    });
  };

  const getRatingDisplay = (min: number, max: number): string => {
    if (min === 1 && max === 5) return t("all_ratings");
    if (min === max) return `${"⭐".repeat(min)}`;
    return `${"⭐".repeat(min)} - ${"⭐".repeat(max)}`;
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || isApplying}
          className={cn("gap-2", className)}
        >
          <FileText className="h-3.5 w-3.5" />
          {t("use_template")}
          <ChevronDown className="h-3.5 w-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        {isLoading ? (
          <div className="flex items-center justify-center py-4">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary" />
          </div>
        ) : templates.length === 0 ? (
          <div className="px-3 py-4 text-center">
            <FileText className="h-8 w-8 mx-auto mb-2 text-muted-foreground opacity-50" />
            <p className="text-sm text-muted-foreground">{t("no_templates")}</p>
            <Button
              variant="link"
              size="sm"
              onClick={() => {
                setIsOpen(false);
                onManageTemplates();
              }}
              className="mt-1"
            >
              {t("create_first")}
            </Button>
          </div>
        ) : (
          <>
            {templates.map((template) => (
              <DropdownMenuItem
                key={template.id}
                onClick={() => void handleSelectTemplate(template)}
                disabled={isApplying}
                className="flex flex-col items-start gap-1 py-2 cursor-pointer"
              >
                <div className="flex items-center gap-2 w-full">
                  <span className="font-medium truncate flex-1">
                    {template.name}
                  </span>
                  {template.isDefault && (
                    <Badge
                      variant="secondary"
                      className="text-[10px] h-4 bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                    >
                      {t("default")}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-0.5">
                    <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                    {getRatingDisplay(template.ratingMin, template.ratingMax)}
                  </span>
                  <span className="truncate max-w-[180px]">
                    {template.content.slice(0, 50)}
                    {template.content.length > 50 ? "..." : ""}
                  </span>
                </div>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                setIsOpen(false);
                onManageTemplates();
              }}
              className="gap-2"
            >
              <Settings2 className="h-4 w-4" />
              {t("manage_templates")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
