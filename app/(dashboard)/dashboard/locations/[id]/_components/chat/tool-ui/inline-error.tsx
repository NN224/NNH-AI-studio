"use client";

import { AlertCircle, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface InlineErrorProps {
  message: string;
  onRetry: () => void;
  isRetrying: boolean;
}

/** Error line with a retry button, shown inside an approval card after a failed action. */
export function InlineError({
  message,
  onRetry,
  isRetrying,
}: InlineErrorProps): React.ReactElement {
  const t = useTranslations("agent");

  return (
    <Card
      size="compact"
      role="alert"
      className="flex-row items-center justify-between gap-2 p-2.5 text-xs text-danger"
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <AlertCircle className="size-4 shrink-0" />
        <span className="truncate">{message}</span>
      </div>
      <Button
        variant="outline"
        size="xs"
        onClick={onRetry}
        disabled={isRetrying}
        className="shrink-0"
      >
        <RotateCcw className="size-3" />
        {t("retry")}
      </Button>
    </Card>
  );
}
