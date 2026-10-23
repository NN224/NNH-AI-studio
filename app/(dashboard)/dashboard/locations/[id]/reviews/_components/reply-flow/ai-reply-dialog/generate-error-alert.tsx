"use client";

import type React from "react";
import { RefreshCw } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface GenerateErrorAlertProps {
  error: string;
  onRetry: () => void;
  isGenerating: boolean;
}

export function GenerateErrorAlert({
  error,
  onRetry,
  isGenerating,
}: GenerateErrorAlertProps): React.JSX.Element {
  const t = useTranslations("review_templates");

  return (
    <Alert variant="destructive">
      <AlertDescription className="flex items-center justify-between gap-3">
        <span>{error}</span>
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={isGenerating}
          className="border-red-300 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950"
        >
          <RefreshCw
            className={cn(
              "me-1 h-3 w-3",
              isGenerating && "animate-spin",
            )}
          />
          {t("retry")}
        </Button>
      </AlertDescription>
    </Alert>
  );
}
