"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { logError } from "@/lib/logger";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function LocationOverviewError({
  error,
  reset,
}: ErrorProps): React.JSX.Element {
  const t = useTranslations("common");
  const hasDigest = typeof error.digest === "string" && error.digest !== "";
  const errorMessage =
    error.message.trim() !== "" ? error.message : t("unexpected_error");

  useEffect(() => {
    // Log error for debugging (will be captured by error tracking in production)
    logError("[LocationOverview] Error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <Card className="max-w-md w-full border-danger-border/20 bg-danger-bg/10">
        <CardContent className="flex flex-col items-center text-center py-8">
          {/* Icon */}
          <div className="size-16 rounded-full bg-danger-bg/10 flex items-center justify-center mb-4">
            <AlertTriangle className="size-8 text-danger" />
          </div>

          {/* Title */}
          <h2 className="text-xl font-semibold mb-2">
            {t("something_went_wrong")}
          </h2>

          {/* Message */}
          <p className="text-sm text-muted-foreground mb-6 max-w-sm">
            {errorMessage}
          </p>

          {/* Actions */}
          <div className="flex gap-3">
            <Button onClick={reset} className="gap-2">
              <RefreshCw className="size-4" />
              {t("try_again")}
            </Button>
            <Button variant="outline" className="gap-2" asChild>
              <Link href="/dashboard/locations">
                <ArrowLeft className="size-4 rtl:rotate-180" />
                {t("back")}
              </Link>
            </Button>
          </div>

          {/* Error ID for support */}
          {hasDigest && (
            <p className="mt-4 text-xs text-muted-foreground">
              {t("error_id", { id: error.digest ?? "unknown" })}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
