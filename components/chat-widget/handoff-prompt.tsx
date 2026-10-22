"use client";

import React, { useState } from "react";
import { X, Mail, Send, Loader2, CheckCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { HandoffData } from "@/hooks/use-widget-chat";

interface HandoffPromptProps {
  locale: "en" | "ar";
  onClose: () => void;
  onSubmit: (
    data: HandoffData,
  ) => Promise<{ success: boolean; error?: string }>;
}

export function HandoffPrompt({
  locale,
  onClose,
  onSubmit,
}: HandoffPromptProps): React.JSX.Element {
  const t = useTranslations("chatWidget");
  const isRTL = locale === "ar";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!email.trim() || !message.trim()) return;

    setIsSubmitting(true);
    setError(null);

    const result = await onSubmit({
      email: email.trim(),
      name: name.trim() || undefined,
      message: message.trim(),
    });

    setIsSubmitting(false);

    if (result.success) {
      setSuccess(true);
      setTimeout(onClose, 2000);
    } else {
      setError(
        result.error === "RATE_LIMITED"
          ? t("handoff_rate_limited")
          : (result.error ?? t("handoff_failed")),
      );
    }
  };

  return (
    <div className="absolute inset-0 bg-zinc-950/95 flex flex-col animate-in fade-in-0 duration-200">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
        <h3 className="text-sm font-medium text-white">{t("handoff_title")}</h3>
        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4" dir={isRTL ? "rtl" : "ltr"}>
        {success ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <CheckCircle className="w-12 h-12 text-green-500 mb-3" />
            <p className="text-sm text-zinc-300">{t("handoff_success")}</p>
          </div>
        ) : (
          <>
            {/* Info */}
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-2">
                <Mail className="w-4 h-4 text-primary" />
                <span className="text-sm text-zinc-300">
                  {t("handoff_email")}
                </span>
              </div>
              <p className="text-xs text-zinc-500">support@nnh.ae</p>
            </div>

            <div className="text-xs text-zinc-500 mb-4">
              {t("handoff_response_time")}
            </div>

            {/* Form */}
            <form
              onSubmit={(e) => {
                void handleSubmit(e);
              }}
              className="space-y-3"
            >
              <div>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("handoff_form_name")}
                  className={cn(
                    "w-full px-3 py-2 rounded-lg text-sm",
                    "bg-zinc-800 border border-zinc-700",
                    "text-white placeholder:text-zinc-500",
                    "focus:outline-none focus:border-primary",
                  )}
                  dir={isRTL ? "rtl" : "ltr"}
                />
              </div>

              <div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                  }}
                  placeholder={t("handoff_form_email")}
                  required
                  className={cn(
                    "w-full px-3 py-2 rounded-lg text-sm",
                    "bg-zinc-800 border border-zinc-700",
                    "text-white placeholder:text-zinc-500",
                    "focus:outline-none focus:border-primary",
                  )}
                  dir="ltr"
                />
              </div>

              <div>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t("handoff_form_message")}
                  required
                  rows={3}
                  className={cn(
                    "w-full px-3 py-2 rounded-lg text-sm resize-none",
                    "bg-zinc-800 border border-zinc-700",
                    "text-white placeholder:text-zinc-500",
                    "focus:outline-none focus:border-primary",
                  )}
                  dir={isRTL ? "rtl" : "ltr"}
                />
              </div>

              {error !== null && error !== "" && (
                <p className="text-xs text-red-400">{error}</p>
              )}

              <button
                type="submit"
                disabled={!email.trim() || !message.trim() || isSubmitting}
                className={cn(
                  "w-full py-2 rounded-lg text-sm font-medium",
                  "flex items-center justify-center gap-2",
                  "bg-primary text-primary-foreground hover:bg-primary/90",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  "transition-colors",
                )}
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    {t("handoff_form_submit")}
                  </>
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
