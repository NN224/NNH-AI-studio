"use client";

import type { JSX } from "react";
import { Star, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { AutoReplyScope } from "./auto-reply-settings-helpers";

interface AutoReplyScopeSelectorProps {
  scope: AutoReplyScope;
  disabled: boolean;
  onScopeChange: (scope: AutoReplyScope) => void;
}

interface ScopeOption {
  value: AutoReplyScope;
  id: string;
  titleKey: string;
  descKey: string;
  stars: number[];
  starClass: string;
  noteKey?: string;
}

const OPTIONS: ScopeOption[] = [
  {
    value: "all",
    id: "scope-all",
    titleKey: "scope_all_title",
    descKey: "scope_all_desc",
    stars: [1, 2, 3, 4, 5],
    starClass: "fill-warning-bg text-warning",
    noteKey: "negative_approval_note",
  },
  {
    value: "positive_only",
    id: "scope-positive",
    titleKey: "scope_positive_title",
    descKey: "scope_positive_desc",
    stars: [4, 5],
    starClass: "fill-success-bg text-success",
  },
  {
    value: "negative_only",
    id: "scope-negative",
    titleKey: "scope_negative_title",
    descKey: "scope_negative_desc",
    stars: [1, 2, 3],
    starClass: "fill-danger-bg text-danger",
    noteKey: "always_requires_approval",
  },
];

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
        {OPTIONS.map((option) => (
          <Card
            key={option.value}
            size="compact"
            className={cn("p-0", scope === option.value && "ring-1 ring-ring")}
          >
            <label
              htmlFor={option.id}
              className="flex items-start gap-2 p-2 cursor-pointer"
            >
              <RadioGroupItem
                value={option.value}
                id={option.id}
                className="mt-0.5"
              />
              <div className="flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-ui-12">
                    {t(option.titleKey)}
                  </span>
                  <div className="flex gap-0.5">
                    {option.stars.map((s) => (
                      <Star
                        key={s}
                        className={cn("w-3 h-3", option.starClass)}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-ui-7 mt-0.5">{t(option.descKey)}</p>
                {option.noteKey !== undefined && (
                  <div className="flex items-center gap-1 mt-1.5">
                    <ShieldCheck className="w-3 h-3 text-warning" />
                    <span className="text-2xs text-warning">
                      {t(option.noteKey)}
                    </span>
                  </div>
                )}
              </div>
            </label>
          </Card>
        ))}
      </RadioGroup>
    </div>
  );
}
