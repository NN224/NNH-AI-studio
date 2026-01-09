"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  BookOpen,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  addKnowledgeEntry,
  updateKnowledgeEntry,
  deleteKnowledgeEntry,
} from "@/app/actions/knowledge-base";
import { useTranslations } from "next-intl";

interface KnowledgeEntry {
  id: string;
  question: string;
  answer: string;
  category: string | null;
  usageCount: number;
  confidenceScore: number;
  createdAt: Date;
  updatedAt: Date;
}

interface KnowledgeBaseManagerProps {
  dnaId: string;
  entries: KnowledgeEntry[];
}

export function KnowledgeBaseManager({
  dnaId,
  entries,
}: KnowledgeBaseManagerProps) {
  const t = useTranslations("knowledgeBase");
  const router = useRouter();
  const { toast } = useToast();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<KnowledgeEntry | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    question: "",
    answer: "",
    category: "",
  });

  const resetForm = () => {
    setFormData({ question: "", answer: "", category: "" });
    setEditingEntry(null);
  };

  const handleAdd = async () => {
    if (!formData.question.trim() || !formData.answer.trim()) {
      toast({
        title: t("validation_error"),
        description: t("question_answer_required"),
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await addKnowledgeEntry({
        dnaId,
        question: formData.question.trim(),
        answer: formData.answer.trim(),
        category: formData.category.trim() || undefined,
      });

      if (result.success) {
        toast({
          title: t("success"),
          description: result.data?.message || t("entry_added"),
        });
        setIsAddDialogOpen(false);
        resetForm();
        router.refresh();
      } else {
        toast({
          title: t("error"),
          description: result.error || t("failed_to_add"),
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: t("error"),
        description: t("unexpected_error"),
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingEntry || !formData.question.trim() || !formData.answer.trim()) {
      toast({
        title: t("validation_error"),
        description: t("question_answer_required"),
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await updateKnowledgeEntry({
        entryId: editingEntry.id,
        question: formData.question.trim(),
        answer: formData.answer.trim(),
        category: formData.category.trim() || undefined,
      });

      if (result.success) {
        toast({
          title: t("success"),
          description: result.data?.message || t("entry_updated"),
        });
        resetForm();
        router.refresh();
      } else {
        toast({
          title: t("error"),
          description: result.error || t("failed_to_update"),
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: t("error"),
        description: t("unexpected_error"),
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (entryId: string) => {
    if (!confirm(t("confirm_delete"))) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await deleteKnowledgeEntry({ entryId });

      if (result.success) {
        toast({
          title: t("success"),
          description: result.data?.message || t("entry_deleted"),
        });
        router.refresh();
      } else {
        toast({
          title: t("error"),
          description: result.error || t("failed_to_delete"),
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: t("error"),
        description: t("unexpected_error"),
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEdit = (entry: KnowledgeEntry) => {
    setEditingEntry(entry);
    setFormData({
      question: entry.question,
      answer: entry.answer,
      category: entry.category || "",
    });
  };

  const cancelEdit = () => {
    resetForm();
  };

  // Group entries by category
  const groupedEntries = entries.reduce(
    (acc, entry) => {
      const category = entry.category || "General";
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(entry);
      return acc;
    },
    {} as Record<string, KnowledgeEntry[]>,
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/20">
            <BookOpen className="size-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">{t("title")}</h3>
            <p className="text-sm text-muted-foreground">
              {entries.length}{" "}
              {entries.length === 1 ? t("entry") : t("entries")}
            </p>
          </div>
        </div>

        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 size-4" />
              {t("add_entry")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{t("add_knowledge_entry")}</DialogTitle>
              <DialogDescription>
                {t("add_entry_description")}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="add-category">{t("category_optional")}</Label>
                <Input
                  id="add-category"
                  placeholder={t("placeholder_category")}
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value })
                  }
                />
              </div>

              <div>
                <Label htmlFor="add-question">{t("question_required")}</Label>
                <Input
                  id="add-question"
                  placeholder={t("placeholder_question")}
                  value={formData.question}
                  onChange={(e) =>
                    setFormData({ ...formData, question: e.target.value })
                  }
                />
              </div>

              <div>
                <Label htmlFor="add-answer">{t("answer_required")}</Label>
                <Textarea
                  id="add-answer"
                  placeholder={t("placeholder_answer")}
                  rows={4}
                  value={formData.answer}
                  onChange={(e) =>
                    setFormData({ ...formData, answer: e.target.value })
                  }
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsAddDialogOpen(false);
                    resetForm();
                  }}
                  disabled={isSubmitting}
                >
                  {t("cancel")}
                </Button>
                <Button onClick={handleAdd} disabled={isSubmitting}>
                  {isSubmitting ? t("adding") : t("add_entry")}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Empty State */}
      {entries.length === 0 ? (
        <Card className="border-dashed p-12">
          <div className="flex flex-col items-center text-center">
            <div className="flex size-16 items-center justify-center rounded-full bg-muted">
              <MessageCircle className="size-8 text-muted-foreground" />
            </div>
            <h3 className="mt-4 text-lg font-semibold">
              {t("no_entries_yet")}
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("no_entries_description")}
            </p>
            <Button className="mt-4" onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="mr-2 size-4" />
              {t("add_first_entry")}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedEntries).map(([category, categoryEntries]) => (
            <div key={category}>
              <div className="mb-3 flex items-center gap-2">
                <Badge variant="secondary">{category}</Badge>
                <span className="text-sm text-muted-foreground">
                  {categoryEntries.length}{" "}
                  {categoryEntries.length === 1 ? t("entry") : t("entries")}
                </span>
              </div>

              <div className="space-y-3">
                {categoryEntries.map((entry) => (
                  <Card
                    key={entry.id}
                    className="p-4 transition-colors hover:bg-muted/50"
                  >
                    {editingEntry?.id === entry.id ? (
                      <div className="space-y-3">
                        <Input
                          placeholder={t("placeholder_category")}
                          value={formData.category}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              category: e.target.value,
                            })
                          }
                        />
                        <Input
                          placeholder={t("question")}
                          value={formData.question}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              question: e.target.value,
                            })
                          }
                        />
                        <Textarea
                          placeholder={t("answer")}
                          rows={3}
                          value={formData.answer}
                          onChange={(e) =>
                            setFormData({ ...formData, answer: e.target.value })
                          }
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={cancelEdit}
                            disabled={isSubmitting}
                          >
                            <X className="mr-1 size-3" />
                            {t("cancel")}
                          </Button>
                          <Button
                            size="sm"
                            onClick={handleUpdate}
                            disabled={isSubmitting}
                          >
                            <Save className="mr-1 size-3" />
                            {isSubmitting ? t("saving") : t("save")}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-1">
                            <p className="font-medium">Q: {entry.question}</p>
                            <p className="text-sm text-muted-foreground">
                              A: {entry.answer}
                            </p>
                          </div>

                          <div className="flex shrink-0 gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => startEdit(entry)}
                              disabled={isSubmitting}
                            >
                              <Edit2 className="size-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete(entry.id)}
                              disabled={isSubmitting}
                            >
                              <Trash2 className="size-3 text-destructive" />
                            </Button>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span>
                            {t("used_times", { count: entry.usageCount })}
                          </span>
                          <span>•</span>
                          <span>
                            {t("confidence", {
                              score: (entry.confidenceScore * 100).toFixed(0),
                            })}
                          </span>
                        </div>
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
