"use client";

import type React from "react";
import { FileText, Sparkles, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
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

  const workflowCardClass =
    "flex h-full flex-col items-start justify-start gap-2 whitespace-normal p-4 text-start font-normal";

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold">{t("reply_paths_title")}</h3>
        <p className="text-xs text-muted-foreground">{t("reply_paths_desc")}</p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Button
          variant="outline"
          size="auto"
          type="button"
          onClick={onTemplate}
          aria-pressed={composerMode === "template"}
          className={workflowCardClass}
        >
          <FileText className="h-4 w-4 text-muted-foreground" />
          <div>
            <p className="text-sm font-medium">{t("start_with_template")}</p>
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
          aria-pressed={composerMode === "ai"}
          className={workflowCardClass}
        >
          <Sparkles className="h-4 w-4 text-muted-foreground" />
          <div>
            <p className="text-sm font-medium">
              {hasGenerated ? t("regenerate_ai_draft") : t("use_ai_draft")}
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
          aria-pressed={composerMode === "manual"}
          className={workflowCardClass}
        >
          <PenLine className="h-4 w-4 text-muted-foreground" />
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
