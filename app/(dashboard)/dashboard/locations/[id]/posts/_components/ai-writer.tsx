"use client";

import { useState } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useLocale, useTranslations } from "next-intl";
import { Sparkles, Loader2, Wand2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { IconChip } from "@/components/ui/icon-chip";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { generatePostDraft, improvePostDraft } from "@/app/actions/posts";
import type { PostAiTopic } from "@/lib/posts/post-ai-helpers";
import type { TopicType } from "./post-type-fields";

interface AiWriterProps {
  locationId: string;
  summary: string;
  /** The post type picked below; an offer post is always written as an offer. */
  topicType: TopicType;
  onApplyText: (text: string) => void;
  aiWritesRemaining: number;
  aiWritesLimit: number;
  onTopicApplied?: (topic: PostAiTopic) => void;
  onLanguageChange?: (language: "en" | "ar") => void;
  onRemainingChange?: (remaining: number) => void;
}

// "offer" is not a chip: the post type selector already owns it.
const TOPICS: Array<{ id: PostAiTopic; labelKey: string }> = [
  { id: "event", labelKey: "topic_event" },
  { id: "menu", labelKey: "topic_menu" },
  { id: "update", labelKey: "topic_update" },
];

export function AiWriter({
  locationId,
  summary,
  topicType,
  onApplyText,
  aiWritesRemaining,
  aiWritesLimit,
  onTopicApplied,
  onLanguageChange,
  onRemainingChange,
}: AiWriterProps): React.JSX.Element {
  const t = useTranslations("posts_tab");
  const locale = useLocale();

  const [topic, setTopic] = useState<PostAiTopic>("event");
  const [note, setNote] = useState("");
  const [language, setLanguage] = useState<"en" | "ar">(
    locale === "ar" ? "ar" : "en",
  );
  const [remainingWrites, setRemainingWrites] = useState(aiWritesRemaining);
  const updateRemaining = (value: number): void => {
    setRemainingWrites(value);
    onRemainingChange?.(value);
  };
  const updateLanguage = (value: "en" | "ar"): void => {
    setLanguage(value);
    onLanguageChange?.(value);
  };
  const [isWriting, setIsWriting] = useState(false);
  const [isImproving, setIsImproving] = useState(false);
  const [showReplaceDialog, setShowReplaceDialog] = useState(false);

  const isFiniteLimit = Number.isFinite(aiWritesLimit);
  const isDepleted = isFiniteLimit && remainingWrites <= 0;
  const hasText = summary.trim().length > 0;
  const isBusy = isWriting || isImproving;
  const isOffer = topicType === "OFFER";
  const effectiveTopic: PostAiTopic = isOffer ? "offer" : topic;

  const executeGenerate = async (): Promise<void> => {
    onTopicApplied?.(effectiveTopic);
    setIsWriting(true);
    try {
      const result = await generatePostDraft({
        locationId,
        topic: effectiveTopic,
        note: note.trim().length > 0 ? note.trim() : undefined,
        language,
      });

      if (!result.success || !result.data) {
        if (result.code === "QUOTA_EXCEEDED") {
          toast.error(t("toast_quota_exceeded"));
          updateRemaining(0);
        } else {
          toast.error(result.error || t("toast_generic_error"));
        }
        return;
      }

      onApplyText(result.data.text);
      updateRemaining(result.data.remaining);
      toast.success(t("toast_generated_success"));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t("toast_generic_error");
      toast.error(message);
    } finally {
      setIsWriting(false);
    }
  };

  const handleWriteClick = (): void => {
    onTopicApplied?.(effectiveTopic);
    if (hasText) {
      setShowReplaceDialog(true);
    } else {
      void executeGenerate();
    }
  };

  const handleImprove = async (): Promise<void> => {
    if (!hasText || isBusy) return;

    setIsImproving(true);
    try {
      const result = await improvePostDraft({
        locationId,
        text: summary.trim(),
        language,
      });

      if (!result.success || !result.data) {
        if (result.code === "QUOTA_EXCEEDED") {
          toast.error(t("toast_quota_exceeded"));
          updateRemaining(0);
        } else {
          toast.error(result.error || t("toast_generic_error"));
        }
        return;
      }

      onApplyText(result.data.text);
      updateRemaining(result.data.remaining);
      toast.success(t("toast_improved_success"));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t("toast_generic_error");
      toast.error(message);
    } finally {
      setIsImproving(false);
    }
  };

  return (
    <Card size="compact" className="space-y-3.5">
      {/* Header with Title and Language / Quota */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <IconChip icon={Sparkles} tone="brand" size="sm" />
          <span>{t("write_with_ai_title")}</span>
        </div>

        <div className="flex items-center gap-3">
          {/* Language Toggle */}
          <div className="flex gap-1">
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => updateLanguage("en")}
              disabled={isBusy}
              aria-pressed={language === "en"}
            >
              {t("lang_en")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => updateLanguage("ar")}
              disabled={isBusy}
              aria-pressed={language === "ar"}
            >
              {t("lang_ar")}
            </Button>
          </div>
        </div>
      </div>

      {/* Quota Depleted State */}
      {isDepleted ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning-border/30 bg-warning-bg/10 px-3 py-2.5 text-xs text-warning">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-warning" />
            <span>{t("ai_writes_depleted", { limit: aiWritesLimit })}</span>
          </div>
          <Link
            href="/pricing"
            className="font-semibold text-brand underline underline-offset-4 hover:opacity-80"
          >
            {t("upgrade_to_pro")}
          </Link>
        </div>
      ) : (
        <>
          {/* Topic Chips (an offer post needs none) */}
          {!isOffer && (
            <div className="flex flex-wrap gap-1.5">
              {TOPICS.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => setTopic(item.id)}
                  disabled={isBusy}
                  aria-pressed={topic === item.id}
                >
                  {t(item.labelKey)}
                </Button>
              ))}
            </div>
          )}

          {/* Optional One-Line Note Input */}
          <Input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("note_placeholder")}
            aria-label={t("note_placeholder")}
            maxLength={300}
            disabled={isBusy}
            className="h-8 text-xs"
          />

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <Button
              type="button"
              variant="soft"
              size="sm"
              onClick={handleWriteClick}
              disabled={isBusy}
              className="text-xs"
            >
              {isWriting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>{t("writing_loader")}</span>
                </>
              ) : (
                <>
                  <Wand2 className="h-3.5 w-3.5" />
                  <span>{t("write_button")}</span>
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleImprove}
              disabled={!hasText || isBusy}
              className="text-xs"
            >
              {isImproving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>{t("improving_loader")}</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{t("improve_button")}</span>
                </>
              )}
            </Button>
          </div>
        </>
      )}

      {/* Confirmation Dialog When Overwriting Composer Text */}
      <AlertDialog open={showReplaceDialog} onOpenChange={setShowReplaceDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("replace_confirm_title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("replace_confirm_desc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowReplaceDialog(false);
                void executeGenerate();
              }}
            >
              {t("replace_confirm_action")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
