"use client";

import type React from "react";
import { Phone } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslations } from "next-intl";
import { CTA_LABEL_KEYS, POST_CTA_TYPES } from "@/lib/posts/post-cta";

interface CtaFieldsProps {
  ctaType: string;
  onCtaTypeChange: (val: string) => void;
  ctaUrl: string;
  onCtaUrlChange: (val: string) => void;
  needsUrl: boolean;
  showUrlError: boolean;
}

export function CtaFields({
  ctaType,
  onCtaTypeChange,
  ctaUrl,
  onCtaUrlChange,
  needsUrl,
  showUrlError,
}: CtaFieldsProps): React.JSX.Element {
  const t = useTranslations("posts_tab");

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor="cta-type" className="text-sm font-medium">
          {t("button_type_label")}
        </Label>
        <Select value={ctaType} onValueChange={onCtaTypeChange}>
          <SelectTrigger id="cta-type" className="w-full">
            <SelectValue placeholder={t("button_type_none")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="NONE">{t("button_type_none")}</SelectItem>
            {POST_CTA_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {t(CTA_LABEL_KEYS[type])}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {needsUrl && (
        <div className="space-y-1.5">
          <Label htmlFor="cta-url" className="text-sm font-medium">
            {t("button_url_label")}
          </Label>
          <Input
            id="cta-url"
            type="url"
            value={ctaUrl}
            onChange={(e) => onCtaUrlChange(e.target.value)}
            placeholder={t("button_url_placeholder")}
            aria-invalid={showUrlError}
            aria-describedby={showUrlError ? "cta-url-error" : undefined}
            dir="ltr"
            className="w-full"
          />
          {showUrlError && (
            <p id="cta-url-error" className="text-xs text-destructive">
              {t("button_url_invalid")}
            </p>
          )}
        </div>
      )}

      {ctaType === "CALL" && (
        <div className="flex items-center gap-2 rounded-lg border border-border/40 bg-muted/30 px-3 py-2 text-xs text-muted-foreground sm:col-span-1">
          <Phone className="h-4 w-4 shrink-0" />
          <span>{t("button_url_call_note")}</span>
        </div>
      )}
    </div>
  );
}
