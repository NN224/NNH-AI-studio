"use client";

import type { JSX } from "react";
import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

interface PosterDownloadActionsProps {
  isDownloading: boolean;
  onDownload: () => void;
  onPrint: () => void;
}

export function PosterDownloadActions({
  isDownloading,
  onDownload,
  onPrint,
}: PosterDownloadActionsProps): JSX.Element {
  const t = useTranslations("reviewLink");

  return (
    <div className="space-y-2">
      <Button
        onClick={onDownload}
        disabled={isDownloading}
        className="w-full bg-brand-500 hover:bg-brand-600 h-12 text-base font-semibold"
      >
        <Download className="w-5 h-5 me-2" />
        {isDownloading ? t("generating") : t("download_png")}
      </Button>
      <Button onClick={onPrint} variant="outline" className="w-full h-11">
        <Printer className="w-4 h-4 me-2" />
        {t("print_poster")}
      </Button>
    </div>
  );
}
