"use client";

import type React from "react";
import { FileText, Sparkles, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { ComposerMode } from "./use-reply-composer";

interface ReplyPathCardsProps {
  composerMode: ComposerMode;
  hasGenerated: boolean;
  isGenerating: boolean;
  isSubmitting: boolean;
  onTemplate: () => void;
  onAI: () => void;
  onManual: () => void;
}

export function ReplyPathCards({
  composerMode,
  hasGenerated,
  isGenerating,
  isSubmitting,
  onTemplate,
  onAI,
  onManual,
}: ReplyPathCardsProps): React.JSX.Element {
  const t = useTranslations("review_templates");

  const workflowCardClass = (mode: ComposerMode): string =>
    cn(
      "flex h-full flex-col items-start justify-start gap-2 whitespace-normal rounded-2xl border p-4 text-start font-normal",
      composerMode === mode
        ? "border-border bg-brand-500/10 shadow-sm shadow-brand-500/10"
        : "border-border bg-ui-2/60 hover:border-border hover:bg-brand-500/5",
    );

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold">
          {t("reply_paths_title")}
        </h3>
        <p className="text-xs text-muted-foreground">
          {t("reply_paths_desc")}
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Button
          variant="outline"
          size="auto"
          type="button"
          onClick={onTemplate}
          className={workflowCardClass("template")}
        >
          <FileText className="h-4 w-4 text-amber-500" />
          <div>
            <p className="text-sm font-medium">
              {t("start_with_template")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("start_with_template_desc")}
            </p>
          </div>
        </Button>

        <Button
          variant="outline"
          size="auto"
          type="button"
          onClick={onAI}
          disabled={isGenerating || isSubmitting}
          className={workflowCardClass("ai")}
        >
          <Sparkles className="h-4 w-4 text-blue-500" />
          <div>
            <p className="text-sm font-medium">
              {hasGenerated
                ? t("regenerate_ai_draft")
                : t("use_ai_draft")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("use_ai_draft_desc")}
            </p>
          </div>
        </Button>

        <Button
          variant="outline"
          size="auto"
          type="button"
          onClick={onManual}
          className={workflowCardClass("manual")}
        >
          <PenLine className="h-4 w-4 text-emerald-500" />
          <div>
            <p className="text-sm font-medium">{t("write_manually")}</p>
            <p className="text-xs text-muted-foreground">
              {t("write_manually_desc")}
            </p>
          </div>
        </Button>
      </div>
    </div>
  );
}
