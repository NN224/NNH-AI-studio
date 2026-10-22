"use client";

import React, { useRef, useEffect } from "react";
import { Send, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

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
  locale,
}: ChatInputProps): React.JSX.Element {
  const t = useTranslations("chatWidget");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isRTL = locale === "ar";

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
      className="p-3 border-t border-zinc-800 bg-zinc-900/50"
    >
      <div
        className={cn(
          "flex items-end gap-2",
          "bg-zinc-800 rounded-xl px-3 py-2",
        )}
        dir={isRTL ? "rtl" : "ltr"}
      >
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t("placeholder")}
          disabled={isLoading}
          rows={1}
          className={cn(
            "flex-1 bg-transparent text-sm text-white resize-none",
            "placeholder:text-zinc-500",
            "focus:outline-none",
            "disabled:opacity-50",
            "min-h-[24px] max-h-[100px]",
          )}
          dir={isRTL ? "rtl" : "ltr"}
        />

        <button
          type="submit"
          disabled={!value.trim() || isLoading}
          className={cn(
            "p-2 rounded-lg transition-colors shrink-0",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            value.trim() && !isLoading
              ? "bg-primary text-primary-foreground hover:bg-primary/90"
              : "bg-zinc-700 text-zinc-400",
          )}
          aria-label={t("send")}
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </div>
    </form>
  );
}
