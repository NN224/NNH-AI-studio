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
      variant="default"
      size="auto"
      className="fixed bottom-6 end-6 z-50 size-12 sm:size-14 rounded-full shadow-md"
      aria-label={isOpen ? t("close") : t("bubble_tooltip")}
      title={isOpen ? t("close") : t("bubble_tooltip")}
    >
      {isOpen ? <X className="size-6" /> : <MessageCircle className="size-6" />}
    </Button>
  );
}
