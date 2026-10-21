"use client";

import React from "react";
import { Sparkles, DollarSign, Rocket, HelpCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface QuickActionsProps {
  locale: "en" | "ar";
  onActionClick: (prompt: string) => void | Promise<void>;
}

const actions = [
  {
    key: "features",
    icon: Sparkles,
    translationKey: "quick_action_features",
    promptKey: "quick_action_features_prompt",
  },
  {
    key: "pricing",
    icon: DollarSign,
    translationKey: "quick_action_pricing",
    promptKey: "quick_action_pricing_prompt",
  },
  {
    key: "start",
    icon: Rocket,
    translationKey: "quick_action_start",
    promptKey: "quick_action_start_prompt",
  },
  {
    key: "help",
    icon: HelpCircle,
    translationKey: "quick_action_help",
    promptKey: "quick_action_help_prompt",
  },
];

export function QuickActions({
  locale,
  onActionClick,
}: QuickActionsProps): React.JSX.Element {
  const t = useTranslations("chatWidget");
  const isRTL = locale === "ar";
  const welcomeMessage = t("welcome_visitor");

  return (
    <div
      className="flex-1 flex flex-col justify-center p-4"
      dir={isRTL ? "rtl" : "ltr"}
    >
      {/* Welcome Message */}
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-3">
          <Sparkles className="w-6 h-6 text-primary" />
        </div>
        <p className="text-sm text-zinc-300">{welcomeMessage}</p>
      </div>

      {/* Quick Action Buttons */}
      <div className="grid grid-cols-2 gap-2">
        {actions.map((action) => (
          <button
            key={action.key}
            onClick={() => void onActionClick(t(action.promptKey as never))}
            className={cn(
              "flex items-center gap-2 p-3 rounded-xl",
              "bg-zinc-800/50 hover:bg-zinc-800 border border-border hover:border-primary/40",
              "transition-colors text-left",
              isRTL && "text-right",
            )}
          >
            <action.icon className="w-4 h-4 text-primary shrink-0" />
            <span className="text-xs text-zinc-300 line-clamp-2">
              {t(action.translationKey)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
