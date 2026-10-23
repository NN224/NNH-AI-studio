"use client";

import type React from "react";
import { PenLine } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { useTranslations } from "next-intl";

interface ReplyEditorProps {
  replyText: string;
  onReplyTextChange: (value: string) => void;
  hasGenerated: boolean;
  disabled: boolean;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
}

export function ReplyEditor({
  replyText,
  onReplyTextChange,
  hasGenerated,
  disabled,
  textareaRef,
}: ReplyEditorProps): React.JSX.Element {
  const t = useTranslations("review_templates");

  return (
    <div className="space-y-2">
      <div>
        <label htmlFor="reply" className="text-sm font-medium">
          {t("reply_editor_label")}
        </label>
        <p className="text-xs text-muted-foreground">
          {t("reply_editor_desc")}
        </p>
      </div>

      <Textarea
        id="reply"
        value={replyText}
        onChange={(event) => onReplyTextChange(event.target.value)}
        placeholder={t("reply_editor_placeholder")}
        className="min-h-[170px] resize-none bg-ui-2/50 border-border text-ui-12 placeholder:text-ui-6"
        maxLength={4096}
        disabled={disabled}
        ref={textareaRef}
      />

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {t("reply_character_count", { count: replyText.length })}
        </span>
        {hasGenerated && (
          <span className="flex items-center gap-1">
            <PenLine className="h-3 w-3" />
            {t("editable")}
          </span>
        )}
      </div>
    </div>
  );
}
