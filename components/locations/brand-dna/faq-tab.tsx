"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { MessageCircle, RefreshCw, Wand2, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  getKnowledgeBase,
  addKnowledgeEntry,
  updateKnowledgeEntry,
  deleteKnowledgeEntry,
  autoGenerateFAQ,
} from "@/app/actions/knowledge-base";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FaqItem } from "./faq-item";
import { FaqAddForm } from "./faq-add-form";
import { FaqEmptyState } from "./faq-empty-state";
import { FaqDeleteDialog } from "./faq-delete-dialog";
import type { KnowledgeEntry } from "./types";

interface FaqTabProps {
  locationId: string;
  dnaId: string | null;
  onDnaCreated: (newDnaId: string, businessType?: string) => void;
  onFaqCountChange?: (count: number) => void;
}

export function FaqTab({
  locationId,
  dnaId,
  onDnaCreated,
  onFaqCountChange,
}: FaqTabProps): React.JSX.Element {
  const t = useTranslations("brandDna");
  const hasDnaId = Boolean(dnaId && dnaId.trim() !== "");

  const [faqEntries, setFaqEntries] = useState<KnowledgeEntry[]>([]);
  const [isLoadingFaq, setIsLoadingFaq] = useState(false);
  const [isGeneratingFaq, setIsGeneratingFaq] = useState(false);
  const [isAddingEntry, setIsAddingEntry] = useState(false);
  const [deletingEntryId, setDeletingEntryId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadFaqEntries = useCallback(
    async (targetDnaId?: string): Promise<void> => {
      const activeId = targetDnaId ?? dnaId;
      if (!activeId || activeId.trim() === "") return;

      setIsLoadingFaq(true);
      try {
        const result = await getKnowledgeBase({ dnaId: activeId });
        if (result.success && result.data) {
          const entries =
            (result.data as { entries?: KnowledgeEntry[] }).entries ?? [];
          setFaqEntries(entries);
          onFaqCountChange?.(entries.length);
        }
      } catch {
        // Silent fail
      } finally {
        setIsLoadingFaq(false);
      }
    },
    [dnaId, onFaqCountChange],
  );

  useEffect(() => {
    if (hasDnaId) {
      void loadFaqEntries();
    }
  }, [hasDnaId, loadFaqEntries]);

  const handleAutoGenerate = async (): Promise<void> => {
    setIsGeneratingFaq(true);
    try {
      const result = await autoGenerateFAQ({ locationId });
      if (result.success && result.data) {
        const data = result.data as {
          dnaId?: string;
          added: number;
          skipped: number;
          businessType: string;
          message: string;
        };
        toast.success(data.message);
        if (data.dnaId && data.dnaId.trim() !== "") {
          onDnaCreated(data.dnaId, data.businessType);
          await loadFaqEntries(data.dnaId);
        } else {
          await loadFaqEntries();
        }
      } else {
        toast.error(result.error ?? t("toast_faq_generate_failed"));
      }
    } catch {
      toast.error(t("toast_faq_generate_failed"));
    } finally {
      setIsGeneratingFaq(false);
    }
  };

  const handleAddEntry = async (entry: {
    question: string;
    answer: string;
    category: string;
  }): Promise<void> => {
    const question = entry.question.trim();
    const answer = entry.answer.trim();
    const category = entry.category.trim();

    if (!dnaId || question === "" || answer === "") {
      toast.error(t("toast_qa_required"));
      return;
    }

    try {
      const result = await addKnowledgeEntry({
        dnaId,
        question,
        answer,
        category: category !== "" ? category : undefined,
      });

      if (result.success) {
        toast.success(t("toast_faq_added"));
        setIsAddingEntry(false);
        await loadFaqEntries();
      } else {
        toast.error(result.error ?? t("toast_add_failed"));
      }
    } catch {
      toast.error(t("toast_add_failed"));
    }
  };

  const handleUpdateEntry = async (entry: KnowledgeEntry): Promise<void> => {
    const category = entry.category?.trim() ?? "";
    try {
      const result = await updateKnowledgeEntry({
        entryId: entry.id,
        question: entry.question,
        answer: entry.answer,
        category: category !== "" ? category : undefined,
      });

      if (result.success) {
        toast.success(t("toast_faq_updated"));
        await loadFaqEntries();
      } else {
        toast.error(result.error ?? t("toast_update_failed"));
      }
    } catch {
      toast.error(t("toast_update_failed"));
    }
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (!deletingEntryId) return;
    setIsDeleting(true);
    try {
      const result = await deleteKnowledgeEntry({ entryId: deletingEntryId });
      if (result.success) {
        toast.success(t("toast_faq_deleted"));
        await loadFaqEntries();
      } else {
        toast.error(result.error ?? t("toast_delete_failed"));
      }
    } catch {
      toast.error(t("toast_delete_failed"));
    } finally {
      setIsDeleting(false);
      setDeletingEntryId(null);
    }
  };

  const groupedFaq = useMemo(() => {
    return faqEntries.reduce<Record<string, KnowledgeEntry[]>>((acc, entry) => {
      const category =
        entry.category && entry.category.trim() !== ""
          ? entry.category
          : "General";
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(entry);
      return acc;
    }, {});
  }, [faqEntries]);

  return (
    <>
      <Card className="border-border">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="size-5 text-emerald-500" />
                <span>{t("faq_title")}</span>
              </CardTitle>
              <CardDescription>{t("faq_desc")}</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void loadFaqEntries()}
                isLoading={isLoadingFaq}
                loadingText={t("refreshing")}
                disabled={!hasDnaId}
              >
                <RefreshCw className="size-4 me-2" />
                <span>{t("refresh")}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleAutoGenerate()}
                isLoading={isGeneratingFaq}
                loadingText={t("generating")}
              >
                <Wand2 className="size-4 me-2" />
                <span>{t("auto_generate")}</span>
              </Button>
              <Button
                type="button"
                onClick={() => setIsAddingEntry(true)}
                disabled={!hasDnaId}
              >
                <Plus className="size-4 me-2" />
                <span>{t("add_entry")}</span>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isAddingEntry && (
            <FaqAddForm
              onAdd={handleAddEntry}
              onCancel={() => setIsAddingEntry(false)}
            />
          )}

          {!hasDnaId || isLoadingFaq || faqEntries.length === 0 ? (
            <FaqEmptyState
              hasDnaId={hasDnaId}
              isLoading={isLoadingFaq}
              isGenerating={isGeneratingFaq}
              onAutoGenerate={() => void handleAutoGenerate()}
              onAddManual={() => setIsAddingEntry(true)}
            />
          ) : (
            <div className="space-y-6">
              {Object.entries(groupedFaq).map(([category, entries]) => (
                <div key={category}>
                  <div className="flex items-center gap-2 mb-3">
                    <Badge variant="outline" className="font-medium">
                      {category}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {entries.length === 1
                        ? t("entry_count", { count: entries.length })
                        : t("entries_count", { count: entries.length })}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {entries.map((entry) => (
                      <FaqItem
                        key={entry.id}
                        entry={entry}
                        onUpdate={handleUpdateEntry}
                        onRequestDelete={(id) => setDeletingEntryId(id)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <FaqDeleteDialog
        open={Boolean(deletingEntryId)}
        isDeleting={isDeleting}
        onOpenChange={(open) => !open && setDeletingEntryId(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </>
  );
}
