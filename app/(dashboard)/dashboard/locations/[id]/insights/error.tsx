"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/error.tsx
// Error Boundary for Insights page - catches and displays errors gracefully

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import * as Sentry from "@sentry/nextjs";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { logError } from "@/lib/logger/newrelic";

interface InsightsErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function InsightsError({
  error,
  reset,
}: InsightsErrorProps): React.JSX.Element {
  const t = useTranslations("insights");
  const router = useRouter();
  const hasDigest = typeof error.digest === "string" && error.digest !== "";

  useEffect(() => {
    const isDev = process.env.NODE_ENV !== "production";

    if (isDev) {
      logError("[Insights Page Error]", {
        message: error.message,
        digest: error.digest,
        stack: error.stack,
      });
    } else if (hasDigest) {
      // Log minimal info in production
      logError("[Insights Page Error]", { digest: error.digest });
    }

    // Report to Sentry for production monitoring
    Sentry.captureException(error, {
      tags: {
        page: "insights",
        component: "InsightsError",
      },
      extra: {
        digest: error.digest,
      },
    });
  }, [error, hasDigest]);

  return (
    <div className="flex flex-col h-full items-center justify-center p-8">
      <Card className="max-w-md w-full">
        <CardContent className="pt-8 pb-8 text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-6">
            <AlertTriangle className="h-8 w-8 text-red-500" />
          </div>

          <h2 className="text-xl font-semibold mb-2">{t("error.title")}</h2>

          <p className="text-muted-foreground mb-6 text-sm">
            {t("error.description")}
          </p>

          {hasDigest && (
            <p className="text-xs text-muted-foreground/60 mb-6 font-mono">
              {t("error.error_id", { id: error.digest ?? "unknown" })}
            </p>
          )}

          <div className="flex gap-3 justify-center">
            <Button onClick={reset} className="gap-2">
              <RefreshCw className="h-4 w-4" />
              {t("error.try_again")}
            </Button>
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => router.push("/dashboard")}
            >
              <Home className="h-4 w-4" />
              {t("error.go_to_dashboard")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
