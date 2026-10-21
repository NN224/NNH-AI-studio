"use client";

import { useTranslations } from "next-intl";
import { MessageCircle, Wand2, Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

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
      <div className="text-center py-12">
        <MessageCircle className="size-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-medium mb-2">{t("save_dna_first")}</h3>
        <p className="text-muted-foreground mb-4">{t("save_dna_first_desc")}</p>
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
      </div>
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
    <div className="text-center py-12 border-2 border-dashed border-border rounded-lg">
      <MessageCircle className="size-12 text-muted-foreground mx-auto mb-4" />
      <h3 className="text-lg font-medium mb-2">{t("no_faq_yet")}</h3>
      <p className="text-muted-foreground mb-4">{t("no_faq_desc")}</p>
      <div className="flex justify-center gap-2">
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
      </div>
    </div>
  );
}
