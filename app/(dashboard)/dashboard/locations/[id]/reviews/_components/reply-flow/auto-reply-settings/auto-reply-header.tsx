"use client";

import type { JSX } from "react";
import { Zap, ZapOff, ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { scopeDescription, type AutoReplyScope } from "./auto-reply-settings-helpers";

interface AutoReplyHeaderProps {
  enabled: boolean;
  scope: AutoReplyScope;
  isExpanded: boolean;
  isSaving: boolean;
  hasAutoReplyFeature: boolean;
  onToggle: (enabled: boolean) => void;
  onToggleExpanded: () => void;
}

export function AutoReplyHeader({
  enabled,
  scope,
  isExpanded,
  isSaving,
  hasAutoReplyFeature,
  onToggle,
  onToggleExpanded,
}: AutoReplyHeaderProps): JSX.Element {
  const t = useTranslations("auto_reply_settings");

  return (
    <div className="px-3 py-2.5 flex items-center justify-between">
      <Button
        variant="ghost"
        size="auto"
        type="button"
        className="w-full whitespace-normal rounded-lg text-start font-normal flex-1 min-w-0 justify-start gap-2 hover:bg-transparent"
        onClick={onToggleExpanded}
      >
        <div
          className={cn(
            "w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0",
            enabled ? "bg-emerald-500/20 text-emerald-400" : "bg-ui-3 text-ui-7",
          )}
        >
          {enabled ? (
            <Zap className="w-3.5 h-3.5" />
          ) : (
            <ZapOff className="w-3.5 h-3.5" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-ui-12">{t("title")}</span>
            {enabled && (
              <Badge
                variant="outline"
                className="text-2xs border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
              >
                {t("active")}
              </Badge>
            )}
          </div>
          <p className="text-2xs text-ui-7 mt-0.5 leading-tight">
            {enabled ? scopeDescription(scope, t) : t("subtitle_off")}
          </p>
        </div>

        <ChevronDown
          className={cn(
            "w-4 h-4 text-ui-6 transition-transform flex-shrink-0",
            isExpanded && "rotate-180",
          )}
        />
      </Button>

      <Switch
        checked={enabled}
        onCheckedChange={onToggle}
        disabled={isSaving || !hasAutoReplyFeature}
        aria-label={t("toggle_label")}
        className="ms-2"
      />
    </div>
  );
}
