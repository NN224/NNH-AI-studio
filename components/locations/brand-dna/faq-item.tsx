"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Edit2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { KnowledgeEntry } from "./types";

interface FaqItemProps {
  entry: KnowledgeEntry;
  onUpdate: (entry: KnowledgeEntry) => Promise<void>;
  onRequestDelete: (entryId: string) => void;
}

export function FaqItem({
  entry,
  onUpdate,
  onRequestDelete,
}: FaqItemProps): React.JSX.Element {
  const t = useTranslations("brandDna");
  const tCommon = useTranslations("common");
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState({
    question: entry.question,
    answer: entry.answer,
  });

  const handleSave = async (): Promise<void> => {
    if (draft.question.trim() === "" || draft.answer.trim() === "") return;
    await onUpdate({
      ...entry,
      question: draft.question,
      answer: draft.answer,
    });
    setIsEditing(false);
  };

  const handleCancel = (): void => {
    setDraft({ question: entry.question, answer: entry.answer });
    setIsEditing(false);
  };

  return (
    <Card className="hover:bg-muted/30 transition-colors border-border">
      <CardContent className="py-4">
        {isEditing ? (
          <div className="space-y-3">
            <Input
              value={draft.question}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, question: e.target.value }))
              }
              placeholder={t("question")}
            />
            <Textarea
              value={draft.answer}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, answer: e.target.value }))
              }
              placeholder={t("answer")}
              rows={2}
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleCancel}
              >
                {t("cancel")}
              </Button>
              <Button type="button" size="sm" onClick={() => void handleSave()}>
                {t("save")}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 space-y-1">
              <p className="font-medium">Q: {entry.question}</p>
              <p className="text-sm text-muted-foreground">A: {entry.answer}</p>
              <p className="text-xs text-muted-foreground">
                {t("used_times", { count: entry.usageCount })}
              </p>
            </div>
            <div className="flex gap-1">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => setIsEditing(true)}
                aria-label={tCommon("edit_faq")}
              >
                <Edit2 className="size-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => onRequestDelete(entry.id)}
                aria-label={tCommon("delete_faq")}
              >
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
