"use client";

import type React from "react";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

interface SyncProgressBarProps {
  isSyncing: boolean;
}

export function SyncProgressBar({
  isSyncing,
}: SyncProgressBarProps): React.ReactElement | null {
  const t = useTranslations("locations");

  if (!isSyncing) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/10 p-4 text-sm text-foreground"
    >
      <Loader2 className="h-5 w-5 animate-spin text-primary shrink-0" />
      <span>{t("sync_in_progress_banner")}</span>
    </div>
  );
}
