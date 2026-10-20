"use client";

import { useTranslations } from "next-intl";
import { ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  isFiltered: boolean;
  onUploadClick?: () => void;
  onClearFilter?: () => void;
  canUpload?: boolean;
}

export function EmptyState({
  isFiltered,
  onUploadClick,
  onClearFilter,
  canUpload = true,
}: EmptyStateProps): React.JSX.Element {
  const t = useTranslations("media_tab");

  return (
    <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/40 min-h-[320px]">
      <div className="p-4 rounded-full bg-zinc-900 border border-zinc-800 mb-4 text-zinc-400">
        <ImageIcon className="h-8 w-8" />
      </div>

      <h3 className="text-lg font-semibold text-white mb-1">
        {t("empty_title")}
      </h3>

      <p className="text-sm text-zinc-400 max-w-md mb-6">
        {isFiltered ? t("empty_category_desc") : t("empty_all_desc")}
      </p>

      <div className="flex items-center gap-3">
        {isFiltered && onClearFilter && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClearFilter}
            className="border-zinc-800 text-zinc-300 hover:text-white"
          >
            {t("category_all")}
          </Button>
        )}

        {onUploadClick && (
          <Button
            type="button"
            size="sm"
            onClick={onUploadClick}
            disabled={!canUpload}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
          >
            {t("upload_photos")}
          </Button>
        )}
      </div>
    </div>
  );
}
