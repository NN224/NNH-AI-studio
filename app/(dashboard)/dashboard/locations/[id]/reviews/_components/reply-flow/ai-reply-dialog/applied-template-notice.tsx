"use client";

import type React from "react";
import { Sparkles, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface AppliedTemplateNoticeProps {
  hasGenerated: boolean;
  usedTemplate: boolean;
  appliedTemplateName: string | null;
}

export function AppliedTemplateNotice({
  hasGenerated,
  usedTemplate,
  appliedTemplateName,
}: AppliedTemplateNoticeProps): React.JSX.Element | null {
  const t = useTranslations("review_templates");

  if (!(hasGenerated || usedTemplate)) {
    return null;
  }

  return (
    <div className="flex items-center gap-2">
      <Badge
        variant="secondary"
        className={cn(
          hasGenerated
            ? "bg-blue-500/15 text-blue-700 dark:text-blue-300"
            : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
        )}
      >
        {hasGenerated ? (
          <>
            <Sparkles className="me-1 h-3 w-3" />
            {t("ai_draft_ready")}
          </>
        ) : (
          <>
            <FileText className="me-1 h-3 w-3" />
            {t("template_applied_badge")}
          </>
        )}
      </Badge>
      <span className="text-xs text-muted-foreground">
        {usedTemplate && appliedTemplateName !== null
          ? t("template_applied_from", {
              name: appliedTemplateName,
            })
          : t("reply_edit_hint")}
      </span>
    </div>
  );
}
