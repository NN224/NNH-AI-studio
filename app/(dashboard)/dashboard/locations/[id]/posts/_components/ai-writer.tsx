"use client";

import { useState } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useLocale, useTranslations } from "next-intl";
import { Sparkles, Loader2, Wand2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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

interface AiWriterProps {
  locationId: string;
  summary: string;
  onApplyText: (text: string) => void;
  aiWritesRemaining: number;
  aiWritesLimit: number;
  onTopicApplied?: (topic: PostAiTopic) => void;
}

const TOPICS: Array<{ id: PostAiTopic; labelKey: string }> = [
  { id: "event", labelKey: "topic_event" },
  { id: "offer", labelKey: "topic_offer" },
  { id: "menu", labelKey: "topic_menu" },
  { id: "update", labelKey: "topic_update" },
];

export function AiWriter({
  locationId,
  summary,
  onApplyText,
  aiWritesRemaining,
  aiWritesLimit,
  onTopicApplied,
}: AiWriterProps): React.JSX.Element {
  const t = useTranslations("posts_tab");
  const locale = useLocale();

  const [topic, setTopic] = useState<PostAiTopic>("event");
  const [note, setNote] = useState("");
  const [language, setLanguage] = useState<"en" | "ar">(
    locale === "ar" ? "ar" : "en",
  );
  const [remainingWrites, setRemainingWrites] = useState(aiWritesRemaining);
  const [isWriting, setIsWriting] = useState(false);
  const [isImproving, setIsImproving] = useState(false);
  const [showReplaceDialog, setShowReplaceDialog] = useState(false);

  const isFiniteLimit = Number.isFinite(aiWritesLimit);
  const isDepleted = isFiniteLimit && remainingWrites <= 0;
  const hasText = summary.trim().length > 0;
  const isBusy = isWriting || isImproving;

  const executeGenerate = async (): Promise<void> => {
    onTopicApplied?.(topic);
    setIsWriting(true);
    try {
      const result = await generatePostDraft({
        locationId,
        topic,
        note: note.trim().length > 0 ? note.trim() : undefined,
        language,
      });

      if (!result.success || !result.data) {
        if (result.code === "QUOTA_EXCEEDED") {
          toast.error(t("toast_quota_exceeded"));
          setRemainingWrites(0);
        } else {
          toast.error(result.error || t("toast_generic_error"));
        }
        return;
      }

      onApplyText(result.data.text);
      setRemainingWrites(result.data.remaining);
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
    onTopicApplied?.(topic);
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
          setRemainingWrites(0);
        } else {
          toast.error(result.error || t("toast_generic_error"));
        }
        return;
      }

      onApplyText(result.data.text);
      setRemainingWrites(result.data.remaining);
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
    <div className="space-y-3.5 rounded-lg border border-border bg-primary/5 p-3.5 transition-all">
      {/* Header with Title and Language / Quota */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
          <Sparkles className="h-4 w-4" />
          <span>{t("write_with_ai_title")}</span>
        </div>

        <div className="flex items-center gap-3">
          {isFiniteLimit && !isDepleted && (
            <span className="text-xs font-medium text-muted-foreground">
              {t("ai_writes_left", { remaining: remainingWrites })}
            </span>
          )}

          {/* Language Toggle */}
          <div className="flex rounded-md border border-border/60 bg-background/80 p-0.5">
            <button
              type="button"
              onClick={() => setLanguage("en")}
              disabled={isBusy}
              className={`rounded px-2 py-0.5 text-xs font-medium transition ${
                language === "en"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("lang_en")}
            </button>
            <button
              type="button"
              onClick={() => setLanguage("ar")}
              disabled={isBusy}
              className={`rounded px-2 py-0.5 text-xs font-medium transition ${
                language === "ar"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("lang_ar")}
            </button>
          </div>
        </div>
      </div>

      {/* Quota Depleted State */}
      {isDepleted ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-500" />
            <span>{t("ai_writes_depleted", { limit: aiWritesLimit })}</span>
          </div>
          <Link
            href="/pricing"
            className="font-semibold text-primary underline underline-offset-4 hover:opacity-80"
          >
            {t("upgrade_to_pro")}
          </Link>
        </div>
      ) : (
        <>
          {/* Topic Chips */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap gap-1.5">
              {TOPICS.map((item) => {
                const isSelected = topic === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTopic(item.id)}
                    disabled={isBusy}
                    aria-pressed={isSelected}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : "border-border/60 bg-background/60 text-muted-foreground hover:bg-background hover:text-foreground"
                    }`}
                  >
                    {t(item.labelKey)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional One-Line Note Input */}
          <div className="space-y-1">
            <Input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t("note_placeholder")}
              maxLength={300}
              disabled={isBusy}
              className="h-8 bg-background/80 text-xs placeholder:text-muted-foreground/70"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <Button
              type="button"
              size="sm"
              onClick={handleWriteClick}
              disabled={isBusy}
              className="h-8 gap-1.5 text-xs font-medium"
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
              className="h-8 gap-1.5 text-xs font-medium"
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
    </div>
  );
}
