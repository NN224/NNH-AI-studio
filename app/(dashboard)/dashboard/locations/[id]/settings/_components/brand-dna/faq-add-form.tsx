"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface FaqAddFormProps {
  onAdd: (entry: {
    question: string;
    answer: string;
    category: string;
  }) => Promise<void>;
  onCancel: () => void;
}

export function FaqAddForm({
  onAdd,
  onCancel,
}: FaqAddFormProps): React.JSX.Element {
  const t = useTranslations("brandDna");
  const [entry, setEntry] = useState({
    question: "",
    answer: "",
    category: "",
  });

  const handleAdd = async (): Promise<void> => {
    await onAdd(entry);
    setEntry({ question: "", answer: "", category: "" });
  };

  return (
    <Card className="mb-6 border-dashed border-success-border/50 bg-success-bg/5">
      <CardContent className="pt-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-1 space-y-2">
            <Label>{t("category")}</Label>
            <Input
              placeholder={t("category_placeholder")}
              value={entry.category}
              onChange={(e) =>
                setEntry((prev) => ({ ...prev, category: e.target.value }))
              }
            />
          </div>
          <div className="md:col-span-3 space-y-2">
            <Label>{t("question")} *</Label>
            <Input
              placeholder={t("question_placeholder")}
              value={entry.question}
              onChange={(e) =>
                setEntry((prev) => ({ ...prev, question: e.target.value }))
              }
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label>{t("answer")} *</Label>
          <Textarea
            placeholder={t("answer_placeholder")}
            rows={3}
            value={entry.answer}
            onChange={(e) =>
              setEntry((prev) => ({ ...prev, answer: e.target.value }))
            }
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            {t("cancel")}
          </Button>
          <Button type="button" onClick={() => void handleAdd()}>
            {t("add_entry")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
