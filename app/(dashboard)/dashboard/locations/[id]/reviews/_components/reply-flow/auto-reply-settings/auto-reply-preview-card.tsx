"use client";

import type { JSX } from "react";
import { Eye, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";

export function AutoReplyPreviewCard(): JSX.Element {
  const t = useTranslations("auto_reply_settings");

  return (
    <div className="space-y-1.5">
      <Label className="text-caption text-ui-8 flex items-center gap-1.5">
        <Eye className="w-3 h-3" />
        {t("preview_label")}
      </Label>
      <Card size="compact" className="p-2.5">
        <div className="flex items-center gap-1.5 mb-1.5">
          <Star className="w-3 h-3 fill-warning-bg text-warning" />
          <Star className="w-3 h-3 fill-warning-bg text-warning" />
          <Star className="w-3 h-3 fill-warning-bg text-warning" />
          <Star className="w-3 h-3 fill-warning-bg text-warning" />
          <Star className="w-3 h-3 fill-warning-bg text-warning" />
          <span className="text-ui-6 text-2xs ms-1">{t("sample_review")}</span>
        </div>
        <p className="text-ui-6 text-2xs italic mb-2">
          &quot;{t("sample_review_text")}&quot;
        </p>
        <div className="border-s-2 border-success-border/50 ps-2">
          <p className="text-ui-7 text-2xs leading-relaxed">
            {t("sample_reply_text")}
          </p>
        </div>
        <p className="text-muted-foreground text-3xs mt-1.5">
          {t("preview_note")}
        </p>
      </Card>
    </div>
  );
}
