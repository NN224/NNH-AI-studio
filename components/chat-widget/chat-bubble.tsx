"use client";

import React from "react";
import { MessageCircle, X } from "lucide-react";
import { useWidget } from "./widget-provider";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

export function ChatBubble(): React.JSX.Element {
  const { isOpen, toggle } = useWidget();
  const t = useTranslations("chatWidget");

  return (
    <Button
      onClick={toggle}
      variant="secondary"
      size="auto"
      className="fixed bottom-6 right-6 z-50 w-12 h-12 sm:w-14 sm:h-14 rounded-full ring-1 ring-ui-12/10 shadow-lg bg-ui-3 text-ui-12 hover:bg-ui-4"
      aria-label={isOpen ? t("close") : t("bubble_tooltip")}
      title={isOpen ? t("close") : t("bubble_tooltip")}
    >
      {isOpen ? (
        <X className="size-6" />
      ) : (
        <MessageCircle className="size-6" />
      )}

    </Button>
  );
}
