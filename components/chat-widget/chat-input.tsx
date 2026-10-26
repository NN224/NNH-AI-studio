"use client";

import React, { useRef, useEffect } from "react";
import { Send, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void | Promise<void>;
  isLoading: boolean;
  locale: "en" | "ar";
}

export function ChatInput({
  value,
  onChange,
  onSend,
  isLoading,
}: ChatInputProps): React.JSX.Element {
  const t = useTranslations("chatWidget");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 100)}px`;
    }
  }, [value]);

  // Handle submit
  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    if (value.trim() && !isLoading) {
      void onSend();
    }
  };

  // Handle key press
  const handleKeyDown = (e: React.KeyboardEvent): void => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-border bg-ui-1 p-3"
    >
      <div
        className={cn(
          "flex items-end gap-2",
          "rounded-md border border-border bg-ui-1 py-1.5 ps-3 pe-1.5",
          "focus-within:border-ring",
        )}
      >
        <Textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t("placeholder")}
          disabled={isLoading}
          rows={1}
          className={cn(
            // The outer well provides padding/background; drop the field chrome.
            "flex-1 resize-none border-0 shadow-none rounded-none px-0 py-0",
            "focus-visible:ring-0 focus-visible:border-0",
            "text-ui-12",
            "min-h-[24px] max-h-[100px]",
          )}
          dir="auto"
        />

        <Button
          type="submit"
          disabled={!value.trim() || isLoading}
          variant={value.trim() && !isLoading ? "default" : "ghost"}
          size="icon-sm"
          className="shrink-0 disabled:cursor-not-allowed"
          aria-label={t("send")}
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </Button>
      </div>
    </form>
  );
}
