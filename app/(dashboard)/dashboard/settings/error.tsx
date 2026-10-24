"use client";

import { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { logError } from "@/lib/logger";

export default function SettingsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.ReactElement {
  const t = useTranslations("settings");

  useEffect((): void => {
    logError("[Settings Error]", error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col bg-ui-1">
      <header className="h-14 border-b border-ui-12/5 flex items-center px-6 bg-ui-1/50 shrink-0 sticky top-0 z-10">
        <span className="text-ui-12 font-semibold">{t("settings_title")}</span>
      </header>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="text-center space-y-4 max-w-md">
          <div className="w-16 h-16 mx-auto rounded-full bg-danger-bg/10 flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-danger" />
          </div>
          <h2 className="text-xl font-semibold text-ui-12">
            {t("error_title")}
          </h2>
          <p className="text-ui-7 text-sm">{t("error_description")}</p>
          <Button onClick={reset} className="gap-2">
            <RefreshCw className="w-4 h-4" />
            {t("try_again")}
          </Button>
        </div>
      </div>
    </div>
  );
}
