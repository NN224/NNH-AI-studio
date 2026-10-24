"use client";

import type React from "react";
import { AlertCircle, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useTranslations } from "next-intl";
import type { ReviewTemplate } from "@/lib/db/schema";
import { TemplateRow } from "./template-row";

interface TemplateListProps {
  templates: ReviewTemplate[];
  isLoading: boolean;
  loadError: boolean;
  expandedId: string | null;
  onToggleExpand: (id: string) => void;
  onEdit: (template: ReviewTemplate) => void;
  onDelete: (templateId: string) => void;
  onRetry: () => void;
}

export function TemplateList({
  templates,
  isLoading,
  loadError,
  expandedId,
  onToggleExpand,
  onEdit,
  onDelete,
  onRetry,
}: TemplateListProps): React.JSX.Element {
  const t = useTranslations("review_templates");

  return (
    <ScrollArea className="flex-1">
      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-muted-foreground" />
        </div>
      ) : loadError ? (
        <div className="text-center py-8 text-muted-foreground">
          <AlertCircle className="h-12 w-12 mx-auto mb-3 text-warning" />
          <p>{t("load_templates_failed")}</p>
          <p className="text-sm">{t("load_templates_failed_desc")}</p>
          <Button
            type="button"
            variant="outline"
            className="mt-4"
            onClick={onRetry}
          >
            {t("retry")}
          </Button>
        </div>
      ) : templates.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
          <p>{t("no_templates")}</p>
          <p className="text-sm">{t("no_templates_hint")}</p>
        </div>
      ) : (
        <div className="space-y-2 pe-4">
          {templates.map((template) => (
            <TemplateRow
              key={template.id}
              template={template}
              expanded={expandedId === template.id}
              onToggleExpand={() => onToggleExpand(template.id)}
              onEdit={() => onEdit(template)}
              onDelete={() => onDelete(template.id)}
            />
          ))}
        </div>
      )}
    </ScrollArea>
  );
}
