"use client";

import React from "react";
import { X, Sparkles } from "lucide-react";
import { useWidget } from "./widget-provider";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export function ChatHeader(): React.JSX.Element {
  const { close } = useWidget();
  const t = useTranslations("chatWidget");

  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-zinc-900/50">
      {/* Logo and Title */}
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-primary" />
        </div>
        <div>
          <h3 className="text-sm font-medium text-white">NNH AI Studio</h3>
          <p className="text-[10px] text-zinc-500">{t("powered_by")}</p>
        </div>
      </div>

      {/* Close Button */}
      <button
        onClick={close}
        className={cn(
          "p-2 rounded-lg transition-colors",
          "text-zinc-400 hover:text-white hover:bg-zinc-800",
        )}
        aria-label={t("close")}
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
