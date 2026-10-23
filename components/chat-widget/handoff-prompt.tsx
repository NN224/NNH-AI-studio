"use client";

import React, { useState } from "react";
import { X, Mail, Send, Loader2, CheckCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
    <div className="absolute inset-0 bg-ui-1/95 flex flex-col animate-in fade-in-0 duration-200">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-ui-3">
        <h3 className="text-sm font-medium text-ui-12">{t("handoff_title")}</h3>
        <Button onClick={onClose} variant="ghost" size="icon-xs">
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4" dir={isRTL ? "rtl" : "ltr"}>
        {success ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <CheckCircle className="w-12 h-12 text-green-500 mb-3" />
            <p className="text-sm text-ui-8">{t("handoff_success")}</p>
          </div>
        ) : (
          <>
            {/* Info */}
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-2">
                <Mail className="w-4 h-4 text-primary" />
                <span className="text-sm text-ui-8">{t("handoff_email")}</span>
              </div>
              <p className="text-xs text-ui-6">support@nnh.ae</p>
            </div>

            <div className="text-xs text-ui-6 mb-4">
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
                <Input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("handoff_form_name")}
                  className="w-full text-ui-12"
                  dir={isRTL ? "rtl" : "ltr"}
                />
              </div>

              <div>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                  }}
                  placeholder={t("handoff_form_email")}
                  required
                  className="w-full text-ui-12"
                  dir="ltr"
                />
              </div>

              <div>
                <Textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t("handoff_form_message")}
                  required
                  rows={3}
                  className="w-full resize-none text-ui-12"
                  dir={isRTL ? "rtl" : "ltr"}
                />
              </div>

              {error !== null && error !== "" && (
                <p className="text-xs text-red-400">{error}</p>
              )}

              <Button
                type="submit"
                disabled={!email.trim() || !message.trim() || isSubmitting}
                variant="default"
                className="w-full disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    {t("handoff_form_submit")}
                  </>
                )}
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
