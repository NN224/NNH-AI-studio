"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { FileText, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { AIDescriptionGenerator } from "@/components/locations/ai-description-generator";

interface DescriptionEditSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  description: string;
  locationId: string;
  onSave: (description: string) => Promise<void>;
  isSaving?: boolean;
  canUseAI?: boolean;
  onUpgradeClick?: () => void;
}

export function DescriptionEditSheet({
  open,
  onOpenChange,
  description,
  locationId,
  onSave,
  isSaving = false,
  canUseAI = true,
  onUpgradeClick,
}: DescriptionEditSheetProps) {
  const t = useTranslations("businessInfo");
  const [localDescription, setLocalDescription] = useState(description);

  // Reset state when sheet opens
  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setLocalDescription(description);
    }
    onOpenChange(newOpen);
  };

  const handleSave = async () => {
    await onSave(localDescription);
    onOpenChange(false);
  };

  const hasChanges = localDescription !== description;
  const charCount = localDescription.length;

  const getCharCountColor = () => {
    if (charCount === 0) return "text-zinc-500";
    if (charCount < 50) return "text-amber-500";
    if (charCount <= 700) return "text-emerald-500";
    if (charCount <= 740) return "text-yellow-500";
    return "text-red-500";
  };

  const getCharCountMessage = () => {
    if (charCount === 0) return t("desc_add_description");
    if (charCount < 50) return t("desc_too_short");
    if (charCount <= 700) return t("desc_good_length");
    if (charCount <= 740) return t("desc_close_to_limit");
    return t("desc_almost_max");
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent className="bg-zinc-900 border-zinc-800 w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="text-white flex items-center gap-2">
            <FileText className="h-5 w-5 text-zinc-400" />
            {t("desc_title")}
          </SheetTitle>
          <SheetDescription className="text-zinc-400">
            {t("desc_subtitle")}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          {/* AI Generator */}
          <div className="flex justify-end">
            <AIDescriptionGenerator
              locationId={locationId}
              currentDescription={localDescription}
              onApply={(desc) => setLocalDescription(desc)}
              canUseAI={canUseAI}
              onUpgradeClick={onUpgradeClick}
            />
          </div>

          {/* Description Textarea */}
          <div className="space-y-2">
            <Textarea
              placeholder={t("desc_placeholder")}
              value={localDescription}
              onChange={(e) => setLocalDescription(e.target.value)}
              className={cn(
                "min-h-[200px] resize-none bg-zinc-800/50 border-zinc-700 text-white placeholder:text-zinc-600",
                charCount > 700 && "border-yellow-500/50",
                charCount > 740 && "border-red-500/50",
              )}
            />
            <div className="flex items-center justify-between">
              <p className={cn("text-xs", getCharCountColor())}>
                {getCharCountMessage()}
              </p>
              <span className={cn("text-sm tabular-nums", getCharCountColor())}>
                {charCount}/750
              </span>
            </div>
          </div>

          {/* Tips */}
          <div className="rounded-lg bg-zinc-800/30 p-4">
            <h4 className="text-sm font-medium text-zinc-300 mb-2">
              {t("desc_tips_title")}
            </h4>
            <ul className="text-sm text-zinc-500 space-y-1">
              <li>• {t("desc_tip_products")}</li>
              <li>• {t("desc_tip_unique")}</li>
              <li>• {t("desc_tip_location")}</li>
              <li>• {t("desc_tip_cta")}</li>
            </ul>
          </div>
        </div>

        <SheetFooter className="mt-8">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 border-zinc-700 text-zinc-300 hover:bg-zinc-800"
          >
            {t("cancel")}
          </Button>
          <Button
            onClick={handleSave}
            disabled={!hasChanges}
            isLoading={isSaving}
            loadingText={t("saving")}
            className="flex-1 bg-primary text-white hover:bg-primary/90"
          >
            <Save className="h-4 w-4 mr-2" />
            {t("save_changes")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
