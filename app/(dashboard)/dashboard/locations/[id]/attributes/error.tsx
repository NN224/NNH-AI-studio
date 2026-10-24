"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, RefreshCw, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { logError } from "@/lib/logger";

interface AttributesErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function AttributesError({
  error,
  reset,
}: AttributesErrorProps): React.JSX.Element {
  const t = useTranslations("common");
  const errorMessage =
    error.message.trim() !== "" ? error.message : t("unexpected_error");

  useEffect(() => {
    logError("[Attributes Page Error]", error, {
      digest: error.digest,
    });
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-center text-center py-8">
          <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-muted">
            <AlertTriangle className="size-8 text-danger" />
          </div>

          <h2 className="mb-2 text-xl font-semibold text-foreground">
            {t("something_went_wrong")}
          </h2>

          <p className="text-sm text-muted-foreground mb-6 max-w-sm">
            {errorMessage}
          </p>

          {typeof error.digest === "string" && error.digest !== "" && (
            <p className="mb-6 font-mono text-xs text-muted-foreground">
              {t("error_id", { id: error.digest })}
            </p>
          )}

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
        </CardContent>
      </Card>
    </div>
  );
}
