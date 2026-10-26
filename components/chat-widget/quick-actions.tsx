"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

interface QuickActionsProps {
  locale: "en" | "ar";
  onActionClick: (prompt: string) => void | Promise<void>;
}

const actions = [
  {
    key: "features",
    translationKey: "quick_action_features",
    promptKey: "quick_action_features_prompt",
  },
  {
    key: "pricing",
    translationKey: "quick_action_pricing",
    promptKey: "quick_action_pricing_prompt",
  },
  {
    key: "start",
    translationKey: "quick_action_start",
    promptKey: "quick_action_start_prompt",
  },
  {
    key: "help",
    translationKey: "quick_action_help",
    promptKey: "quick_action_help_prompt",
  },
] as const;

export function QuickActions({
  onActionClick,
}: QuickActionsProps): React.JSX.Element {
  const t = useTranslations("chatWidget");

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
        {t("welcome_visitor")}
      </p>

      <ul className="border-t border-border">
        {actions.map((action) => (
          <li key={action.key} className="border-b border-border">
            <Button
              onClick={() => void onActionClick(t(action.promptKey))}
              variant="ghost"
              size="auto"
              className="h-auto w-full justify-between whitespace-normal rounded-none px-0 py-3 text-start text-sm font-medium text-foreground hover:bg-transparent hover:text-primary"
            >
              <span>{t(action.translationKey)}</span>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
