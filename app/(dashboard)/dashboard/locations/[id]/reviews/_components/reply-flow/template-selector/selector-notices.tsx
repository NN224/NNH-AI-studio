"use client";

import type React from "react";
import { AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

export function SelectorLoadingNotice(): React.JSX.Element {
  return (
    <Card size="compact" className="items-center justify-center py-8">
      <div className="h-6 w-6 animate-spin rounded-full border-b-2 border-muted-foreground" />
    </Card>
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
            <AlertCircle className="h-4 w-4 text-warning" />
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
