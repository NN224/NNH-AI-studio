"use client";

import type { JSX } from "react";
import { Star, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { AutoReplyScope } from "./auto-reply-settings-helpers";

interface AutoReplyScopeSelectorProps {
  scope: AutoReplyScope;
  disabled: boolean;
  onScopeChange: (scope: AutoReplyScope) => void;
}

export function AutoReplyScopeSelector({
  scope,
  disabled,
  onScopeChange,
}: AutoReplyScopeSelectorProps): JSX.Element {
  const t = useTranslations("auto_reply_settings");

  return (
    <div>
      <Label className="text-caption text-ui-8 mb-1.5 block">
        {t("scope_label")}
      </Label>
      <RadioGroup
        value={scope}
        onValueChange={(v) => onScopeChange(v as AutoReplyScope)}
        className="space-y-1.5"
        disabled={disabled}
      >
        {/* All Reviews */}
        <label
          htmlFor="scope-all"
          className={cn(
            "flex items-start gap-2 p-2 rounded-lg border cursor-pointer transition-colors",
            scope === "all"
              ? "border-emerald-500/40 bg-emerald-500/10"
              : "border-ui-12/10 hover:border-ui-12/20 bg-ui-2/30",
          )}
        >
          <RadioGroupItem value="all" id="scope-all" className="mt-0.5" />
          <div className="flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-ui-12">
                {t("scope_all_title")}
              </span>
              <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className="w-3 h-3 fill-amber-400 text-amber-400"
                  />
                ))}
              </div>
            </div>
            <p className="text-xs text-ui-7 mt-0.5">{t("scope_all_desc")}</p>
            <div className="flex items-center gap-1 mt-1.5">
              <ShieldCheck className="w-3 h-3 text-amber-400" />
              <span className="text-2xs text-amber-400">
                {t("negative_approval_note")}
              </span>
            </div>
          </div>
        </label>

        {/* Positive Only */}
        <label
          htmlFor="scope-positive"
          className={cn(
            "flex items-start gap-2 p-2 rounded-lg border cursor-pointer transition-colors",
            scope === "positive_only"
              ? "border-emerald-500/40 bg-emerald-500/10"
              : "border-ui-12/10 hover:border-ui-12/20 bg-ui-2/30",
          )}
        >
          <RadioGroupItem
            value="positive_only"
            id="scope-positive"
            className="mt-0.5"
          />
          <div className="flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-ui-12">
                {t("scope_positive_title")}
              </span>
              <div className="flex gap-0.5">
                {[4, 5].map((s) => (
                  <Star
                    key={s}
                    className="w-3 h-3 fill-emerald-400 text-emerald-400"
                  />
                ))}
              </div>
            </div>
            <p className="text-xs text-ui-7 mt-0.5">
              {t("scope_positive_desc")}
            </p>
          </div>
        </label>

        {/* Negative Only (Manual Approval) */}
        <label
          htmlFor="scope-negative"
          className={cn(
            "flex items-start gap-2 p-2 rounded-lg border cursor-pointer transition-colors",
            scope === "negative_only"
              ? "border-emerald-500/40 bg-emerald-500/10"
              : "border-ui-12/10 hover:border-ui-12/20 bg-ui-2/30",
          )}
        >
          <RadioGroupItem
            value="negative_only"
            id="scope-negative"
            className="mt-0.5"
          />
          <div className="flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-ui-12">
                {t("scope_negative_title")}
              </span>
              <div className="flex gap-0.5">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className="w-3 h-3 fill-red-400 text-red-400"
                  />
                ))}
              </div>
            </div>
            <p className="text-xs text-ui-7 mt-0.5">
              {t("scope_negative_desc")}
            </p>
            <div className="flex items-center gap-1 mt-1.5">
              <ShieldCheck className="w-3 h-3 text-amber-400" />
              <span className="text-2xs text-amber-400">
                {t("always_requires_approval")}
              </span>
            </div>
          </div>
        </label>
      </RadioGroup>
    </div>
  );
}
