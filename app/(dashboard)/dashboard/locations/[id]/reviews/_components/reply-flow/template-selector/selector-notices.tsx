"use client";

import type React from "react";
import { AlertCircle, FileText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

export function SelectorLoadingNotice(): React.JSX.Element {
  return (
    <div className="flex items-center justify-center rounded-xl border border-dashed border-border py-8">
      <div className="h-6 w-6 animate-spin rounded-full border-b-2 border-primary" />
    </div>
  );
}

interface SelectorErrorNoticeProps {
  onRetry: () => void;
  disabled: boolean;
}

export function SelectorErrorNotice({
  onRetry,
  disabled,
}: SelectorErrorNoticeProps): React.JSX.Element {
  const t = useTranslations("review_templates");

  return (
    <Card size="compact" className="border-dashed p-5 text-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 text-amber-500" />
            <span>{t("load_templates_failed")}</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {t("load_templates_failed_desc")}
          </p>
        </div>
        <Button
          type="button"
          onClick={onRetry}
          disabled={disabled}
          variant="outline"
          className="gap-2 self-start"
        >
          {t("retry")}
        </Button>
      </div>
    </Card>
  );
}

interface SelectorEmptyNoticeProps {
  hasLoaded: boolean;
  onCreate: () => void;
  disabled: boolean;
}

export function SelectorEmptyNotice({
  hasLoaded,
  onCreate,
  disabled,
}: SelectorEmptyNoticeProps): React.JSX.Element {
  const t = useTranslations("review_templates");

  return (
    <Card size="compact" className="border-dashed p-5 text-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <p className="font-medium">{t("no_templates")}</p>
          <p className="text-xs text-muted-foreground">
            {hasLoaded === true
              ? t("no_matching_templates")
              : t("no_templates_hint")}
          </p>
        </div>
        <Button
          type="button"
          onClick={onCreate}
          disabled={disabled}
          className="gap-2 self-start"
        >
          <FileText className="h-4 w-4" />
          {t("create_template")}
        </Button>
      </div>
    </Card>
  );
}
