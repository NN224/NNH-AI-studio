"use client";

import { useTranslations } from "next-intl";
import { MessageCircle, Wand2, Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

interface FaqEmptyStateProps {
  hasDnaId: boolean;
  isLoading: boolean;
  isGenerating: boolean;
  onAutoGenerate: () => void;
  onAddManual: () => void;
}

export function FaqEmptyState({
  hasDnaId,
  isLoading,
  isGenerating,
  onAutoGenerate,
  onAddManual,
}: FaqEmptyStateProps): React.JSX.Element {
  const t = useTranslations("brandDna");

  if (!hasDnaId) {
    return (
      <EmptyState
        icon={MessageCircle}
        title={t("save_dna_first")}
        description={t("save_dna_first_desc")}
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={onAutoGenerate}
            isLoading={isGenerating}
            loadingText={t("generating")}
          >
            <Wand2 className="size-4 me-2" />
            <span>{t("auto_generate_faq")}</span>
          </Button>
        }
      />
    );
  }

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <Loader2 className="size-8 animate-spin mx-auto mb-4" />
        <p className="text-muted-foreground">{t("loading_faq")}</p>
      </div>
    );
  }

  return (
    <EmptyState
      icon={MessageCircle}
      title={t("no_faq_yet")}
      description={t("no_faq_desc")}
      bordered
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={onAutoGenerate}
            isLoading={isGenerating}
            loadingText={t("generating")}
          >
            <Wand2 className="size-4 me-2" />
            <span>{t("auto_generate_faq")}</span>
          </Button>
          <Button type="button" onClick={onAddManual}>
            <Plus className="size-4 me-2" />
            <span>{t("add_manually")}</span>
          </Button>
        </>
      }
    />
  );
}
