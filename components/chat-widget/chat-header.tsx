"use client";

import React from "react";
import { X } from "lucide-react";
import { useWidget } from "./widget-provider";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

export function ChatHeader(): React.JSX.Element {
  const { close } = useWidget();
  const t = useTranslations("chatWidget");

  return (
    <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
      <div className="min-w-0">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-primary"
          />
          NNH AI Studio
        </h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {t("powered_by")}
        </p>
      </div>

      <Button
        onClick={close}
        variant="ghost"
        size="icon-sm"
        aria-label={t("close")}
      >
        <X className="size-4" />
      </Button>
    </div>
  );
}
